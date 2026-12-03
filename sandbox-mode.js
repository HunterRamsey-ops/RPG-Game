(() => {
  const storyTargets = [
    { realmId: "realm-031", name: "Jade Canopy Reach" },
    { realmId: "realm-051", name: "Ironspine Reach" }
  ];
  const resourceNames = {
    timber: "timber",
    fiber: "fiber",
    ore: "ore",
    stone: "stone",
    herbs: "herbs",
    shell: "shell",
    hides: "hides",
    fish: "fish"
  };
  const biomeYields = {
    plains: [["timber", 2], ["fiber", 1]],
    jungle: [["timber", 1], ["herbs", 2]],
    mountains: [["ore", 2], ["stone", 1]],
    arctic: [["hides", 2], ["stone", 1]],
    desert: [["stone", 2], ["herbs", 1]],
    wetlands: [["herbs", 2], ["timber", 1]],
    ocean: [["shell", 2], ["fish", 1]]
  };
  const recipes = {
    "field-kit": {
      name: "Wayfarer's field kit",
      cost: { timber: 3, fiber: 2 }
    },
    riftblade: {
      name: "Rift-forged blade",
      cost: { ore: 3, timber: 2 }
    },
    "tide-charm": {
      name: "Tideglass charm",
      cost: { shell: 2, herbs: 2 }
    }
  };
  const masteryTracks = {
    wayfinding: ["Trailhand", "Pathfinder", "Cartographer", "Worldwalker"],
    fieldcraft: ["Gatherer", "Forager", "Outfitter", "Wildkeeper"],
    artisan: ["Tinker", "Smith", "Artisan", "Master Artisan"],
    deepwater: ["Diver", "Tidewalker", "Abyssal Scout", "Abyssal Veteran"]
  };
  const storageKey = "riftbound-campaign-v1";
  const questPanel = document.querySelector("#quest-panel");
  if (!questPanel) return;

  const world = document.querySelector(".world");
  const storyFragmentCount = document.querySelector("#story-fragment-count");
  const storyFeedback = document.querySelector("#story-feedback");
  const completeStoryButton = document.querySelector("#complete-main-story");
  const campaignQuests = document.querySelector("#campaign-quests");
  const epilogueEntry = document.querySelector("#epilogue-entry");
  const questPanelTitle = document.querySelector("#quest-panel-title");
  const frontierButton = document.querySelector("#open-frontier");
  const frontierPanel = document.querySelector("#frontier-panel");
  const frontierBackdrop = document.querySelector("#frontier-backdrop");
  const questBackdrop = document.querySelector("#quest-backdrop");
  const frontierStatus = document.querySelector("#frontier-status");
  const inventoryText = document.querySelector("#frontier-resources");
  const craftedText = document.querySelector("#frontier-crafted");
  const questCollapseButton = document.querySelector("#toggle-quest-content");
  const craftChoice = document.querySelector("#sandbox-recipe");
  const craftButton = document.querySelector("#sandbox-craft");
  const craftCost = document.querySelector("#sandbox-craft-cost");
  const gatherButton = document.querySelector("#sandbox-gather");
  const buildButton = document.querySelector("#sandbox-build");
  const buildCost = document.querySelector("#sandbox-build-cost");
  const exploredText = document.querySelector("#frontier-explored");
  const renownText = document.querySelector("#frontier-renown");
  const homesteadText = document.querySelector("#frontier-homestead");
  const narrative = document.querySelector("#frontier-narrative");
  let state = createInitialState();
  let questsCollapsed = false;

  function createInitialState() {
    return {
      version: 2,
      storyComplete: false,
      visitedStoryRoutes: [],
      resources: Object.fromEntries(Object.keys(resourceNames).map((name) => [name, 0])),
      crafted: Object.fromEntries(Object.keys(recipes).map((name) => [name, 0])),
      homesteadLevel: 0,
      renown: 0,
      completedBounties: 0,
      exploredRealmIds: [],
      mastery: {
        xp: { wayfinding: 0, fieldcraft: 0, artisan: 0, deepwater: 0 },
        visitedRealmIds: [],
        deepwaterRealmIds: []
      }
    };
  }

  function setStatus(message, isError = false, target = frontierStatus) {
    target.textContent = message;
    target.classList.toggle("feedback-error", isError);
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!parsed || ![1, 2].includes(parsed.version)) return;

      const realmIds = new Set((window.RIFTBOUND_REALMS || []).map((realm) => realm.id));
      const nextState = createInitialState();
      nextState.storyComplete = parsed.storyComplete === true;
      nextState.visitedStoryRoutes = Array.isArray(parsed.visitedStoryRoutes)
        ? [...new Set(parsed.visitedStoryRoutes.filter((id) => storyTargets.some((target) => target.realmId === id)))]
        : [];
      nextState.resources = Object.fromEntries(Object.keys(resourceNames).map((name) => {
        const amount = Number(parsed.resources?.[name]);
        return [name, Number.isSafeInteger(amount) && amount >= 0 ? Math.min(amount, 1000000) : 0];
      }));
      nextState.crafted = Object.fromEntries(Object.keys(recipes).map((name) => {
        const amount = Number(parsed.crafted?.[name]);
        return [name, Number.isSafeInteger(amount) && amount >= 0 ? Math.min(amount, 1000000) : 0];
      }));
      const homesteadLevel = Number(parsed.homesteadLevel);
      const renown = Number(parsed.renown);
      const completedBounties = Number(parsed.completedBounties);
      nextState.homesteadLevel = Number.isSafeInteger(homesteadLevel) && homesteadLevel >= 0 ? Math.min(homesteadLevel, 100000) : 0;
      nextState.renown = Number.isSafeInteger(renown) && renown >= 0 ? Math.min(renown, 100000000) : 0;
      nextState.completedBounties = Number.isSafeInteger(completedBounties) && completedBounties >= 0 ? Math.min(completedBounties, 1000000) : 0;
      nextState.exploredRealmIds = Array.isArray(parsed.exploredRealmIds)
        ? [...new Set(parsed.exploredRealmIds.filter((id) => realmIds.has(id)))]
        : [];
      const savedMastery = parsed.mastery || {};
      for (const track of Object.keys(nextState.mastery.xp)) {
        const xp = Number(savedMastery.xp?.[track]);
        nextState.mastery.xp[track] = Number.isSafeInteger(xp) && xp >= 0 ? Math.min(xp, 1000000) : 0;
      }
      nextState.mastery.visitedRealmIds = Array.isArray(savedMastery.visitedRealmIds)
        ? [...new Set(savedMastery.visitedRealmIds.filter((id) => realmIds.has(id)))]
        : [];
      nextState.mastery.deepwaterRealmIds = Array.isArray(savedMastery.deepwaterRealmIds)
        ? [...new Set(savedMastery.deepwaterRealmIds.filter((id) => realmIds.has(id)))]
        : [];
      state = nextState;
    } catch (error) {
      console.error("Could not restore campaign and frontier progress.", error);
      setStatus("Saved frontier progress could not be restored. Your current session is still playable.", true);
      setStatus("Saved story progress could not be restored. You can still continue the campaign.", true, storyFeedback);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Could not save campaign and frontier progress.", error);
      setStatus("Progress could not be saved. Check browser storage before continuing.", true);
      setStatus("Story progress could not be saved. Check browser storage before continuing.", true, storyFeedback);
      return false;
    }
  }

  function masteryProfile(track) {
    let remaining = state.mastery.xp[track];
    let level = 1;
    let nextRank = 100;
    while (remaining >= nextRank) {
      remaining -= nextRank;
      level += 1;
      nextRank += 50;
    }
    const titles = masteryTracks[track];
    return {
      level,
      title: titles[Math.min(level - 1, titles.length - 1)],
      progress: remaining,
      nextRank
    };
  }

  function renderMastery() {
    for (const track of Object.keys(masteryTracks)) {
      const profile = masteryProfile(track);
      document.querySelector(`#mastery-${track}-rank`).textContent = `Rank ${profile.level} · ${profile.title}`;
      const progress = document.querySelector(`#mastery-${track}-progress`);
      progress.max = profile.nextRank;
      progress.value = profile.progress;
      document.querySelector(`#mastery-${track}-insight`).textContent =
        `${profile.progress} / ${profile.nextRank} insight`;
    }
  }

  function awardMastery(track, amount, realmId) {
    if (!masteryTracks[track] || !Number.isSafeInteger(amount) || amount <= 0) return "";
    if (realmId) {
      const awardedRealms = track === "wayfinding"
        ? state.mastery.visitedRealmIds
        : state.mastery.deepwaterRealmIds;
      if (awardedRealms.includes(realmId)) return "";
      awardedRealms.push(realmId);
    }

    const previousLevel = masteryProfile(track).level;
    state.mastery.xp[track] = Math.min(1000000, state.mastery.xp[track] + amount);
    const profile = masteryProfile(track);
    renderMastery();
    saveState();
    return profile.level > previousLevel
      ? ` ${track[0].toLocaleUpperCase()}${track.slice(1)} mastery reached Rank ${profile.level} (${profile.title}).`
      : "";
  }

  function fragmentCount() {
    return 3 + state.visitedStoryRoutes.length;
  }

  function renderCampaign() {
    storyFragmentCount.textContent = `${fragmentCount()} / 5`;
    completeStoryButton.disabled = fragmentCount() < 5 || state.storyComplete;
    for (const target of storyTargets) {
      const route = document.querySelector(`[data-story-route="${target.realmId}"]`);
      const status = document.querySelector(`#story-route-${target.realmId}`);
      const found = state.visitedStoryRoutes.includes(target.realmId);
      route.classList.toggle("is-found", found);
      status.textContent = found ? "Rift fragment recovered" : "Rift trace · uncharted";
    }
    campaignQuests.hidden = state.storyComplete || questsCollapsed;
    epilogueEntry.hidden = !state.storyComplete || questsCollapsed;
    questPanelTitle.textContent = state.storyComplete ? "EPILOGUE" : "QUESTS";
    questCollapseButton.textContent = questsCollapsed ? "+" : "−";
    questCollapseButton.setAttribute("aria-expanded", String(!questsCollapsed));
    questCollapseButton.setAttribute("aria-label", questsCollapsed ? "Expand quest panel" : "Collapse quest panel");
    frontierButton.hidden = !state.storyComplete;
    if (state.storyComplete) {
      world.dataset.storyComplete = "true";
    }
  }

  function openFrontier() {
    if (!state.storyComplete) return;
    if (document.body.classList.contains("quests-open")) closeQuests();
    frontierPanel.hidden = false;
    frontierBackdrop.hidden = false;
    frontierPanel.setAttribute("aria-modal", "true");
    frontierButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("frontier-open");
    renderFrontier();
    document.querySelector("#close-frontier").focus();
  }

  function closeFrontier() {
    frontierPanel.hidden = true;
    frontierBackdrop.hidden = true;
    frontierPanel.setAttribute("aria-modal", "false");
    frontierButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("frontier-open");
    frontierButton.focus();
  }

  function openQuests() {
    closeFrontier();
    questsCollapsed = false;
    renderCampaign();
    document.body.classList.add("quests-open");
    questBackdrop.hidden = false;
    document.querySelector("#open-quests").setAttribute("aria-expanded", "true");
    questPanel.setAttribute("role", "dialog");
    questPanel.setAttribute("aria-modal", "true");
    document.querySelector("#close-quests").focus();
  }

  function closeQuests() {
    document.body.classList.remove("quests-open");
    questBackdrop.hidden = true;
    document.querySelector("#open-quests").setAttribute("aria-expanded", "false");
    questPanel.removeAttribute("role");
    questPanel.removeAttribute("aria-modal");
    document.querySelector("#open-quests").focus();
  }

  function renderFrontier() {
    const materialSummary = Object.entries(state.resources)
      .filter(([, amount]) => amount > 0)
      .map(([name, amount]) => `${name} ${amount}`)
      .join(" · ");
    const craftedSummary = Object.entries(state.crafted)
      .filter(([, amount]) => amount > 0)
      .map(([id, amount]) => `${recipes[id].name} ×${amount}`)
      .join(" · ");
    inventoryText.textContent = materialSummary ? `Materials: ${materialSummary}.` : "Materials: none gathered.";
    craftedText.textContent = craftedSummary ? `Made: ${craftedSummary}.` : "Made: nothing yet.";
    exploredText.textContent = String(state.exploredRealmIds.length);
    renownText.textContent = String(state.renown);
    homesteadText.textContent = state.homesteadLevel === 0 ? "No land claimed" : `Tier ${state.homesteadLevel}`;
    world.dataset.homesteadLevel = String(state.homesteadLevel);
    const homestead = document.querySelector("#homestead-build");
    homestead.hidden = !state.storyComplete || state.homesteadLevel === 0;
    homestead.querySelector(".homestead-name").textContent = `YOUR HOMESTEAD · TIER ${state.homesteadLevel}`;

    const recipe = recipes[craftChoice.value];
    if (recipe) {
      const displayedCost = { ...recipe.cost };
      if (masteryProfile("artisan").level >= 2) {
        const discountedMaterial = Object.keys(displayedCost).find((name) => displayedCost[name] > 1);
        if (discountedMaterial) displayedCost[discountedMaterial] -= 1;
      }
      craftCost.textContent = `Requires ${formatCost(displayedCost)}${masteryProfile("artisan").level >= 2 ? " · Artifice discount" : ""}.`;
      craftButton.disabled = !hasResources(displayedCost);
    }
    const timberCost = 4 + state.homesteadLevel * 3;
    const stoneCost = 2 + state.homesteadLevel * 2;
    const nextBuildCost = { timber: timberCost, stone: stoneCost };
    buildCost.textContent = state.homesteadLevel === 0
      ? `First hearth · ${formatCost(nextBuildCost)}`
      : `Tier ${state.homesteadLevel + 1} expansion · ${formatCost(nextBuildCost)}`;
    buildButton.disabled = !hasResources(nextBuildCost);
    const unsafeWeather = window.RiftboundWeather?.getCurrentCondition?.().unsafe === true;
    gatherButton.disabled = unsafeWeather;
    document.querySelector("#sandbox-bounty").disabled = unsafeWeather;
    renderMastery();
  }

  function formatCost(cost) {
    return Object.entries(cost).map(([name, amount]) => `${amount} ${name}`).join(", ");
  }

  function hasResources(cost) {
    return Object.entries(cost).every(([name, amount]) => state.resources[name] >= amount);
  }

  function spendResources(cost) {
    for (const [name, amount] of Object.entries(cost)) state.resources[name] -= amount;
  }

  function recordRealmChange(event) {
    const { realmId, biomeId, realmName, isUnderwater } = event.detail || {};
    if (!realmId) return;
    awardMastery("wayfinding", 25, realmId);
    if (isUnderwater === true) awardMastery("deepwater", 80, realmId);
    if (state.storyComplete) {
      if (state.exploredRealmIds.includes(realmId)) return;
      state.exploredRealmIds.push(realmId);
      narrative.textContent = `${realmName} is yours to chart. The old crisis has no claim on this road.`;
      renderFrontier();
      saveState();
      return;
    }

    const target = storyTargets.find((entry) => entry.realmId === realmId);
    if (!target || state.visitedStoryRoutes.includes(realmId)) return;
    state.visitedStoryRoutes.push(realmId);
    renderCampaign();
    setStatus(`A rift fragment surfaced in ${target.name}. ${fragmentCount()} of 5 fragments recovered.`, false, storyFeedback);
    saveState();
  }

  function finishMainStory() {
    if (fragmentCount() < 5 || state.storyComplete) return;
    state.storyComplete = true;
    const currentRealmId = window.RiftboundWorldAtlas?.getCurrentRealmId?.();
    state.exploredRealmIds = [...new Set([...state.visitedStoryRoutes, currentRealmId].filter(Boolean))];
    renderCampaign();
    saveState();
    document.querySelector("#world-state").hidden = false;
    document.querySelector(".objective-marker").hidden = true;
    document.querySelector(".enemy").hidden = true;
    narrative.textContent = "The Hollow Gate is sealed. The border roads open into a world with no chosen path.";
    setStatus("The Riftwarden is defeated. Your epilogue is open: roam, gather, craft, build, hunt, or return to any realm.", false, storyFeedback);
    openFrontier();
  }

  function gatherResources() {
    if (window.RiftboundWeather?.getCurrentCondition?.().unsafe === true) {
      setStatus("The weather is too dangerous to gather. Take shelter and wait for the front to pass.", true);
      return;
    }
    const biomeId = world.dataset.biome;
    const yields = biomeYields[biomeId] || biomeYields.plains;
    const bonus = Math.floor(masteryProfile("fieldcraft").level / 2);
    const collected = yields.map(([name, amount]) => [name, amount + bonus]);
    for (const [name, amount] of collected) state.resources[name] += amount;
    const masteryNote = awardMastery("fieldcraft", 20);
    renderFrontier();
    saveState();
    setStatus(`Gathered ${formatCost(Object.fromEntries(collected))} in ${biomeId}. Choose another realm to find different materials.${masteryNote}`);
  }

  function craftSelectedRecipe() {
    const recipe = recipes[craftChoice.value];
    const cost = recipe ? { ...recipe.cost } : {};
    if (recipe && masteryProfile("artisan").level >= 2) {
      const discountedMaterial = Object.keys(cost).find((name) => cost[name] > 1);
      if (discountedMaterial) cost[discountedMaterial] -= 1;
    }
    if (!recipe || !hasResources(cost)) {
      setStatus("You do not have the materials for that recipe yet. Gather here or travel to a resource-rich biome.", true);
      return;
    }
    spendResources(cost);
    state.crafted[craftChoice.value] += 1;
    const masteryNote = awardMastery("artisan", 35);
    renderFrontier();
    saveState();
    setStatus(`Crafted ${recipe.name}. Your materials and workshop record have been saved.${masteryNote}`);
  }

  function expandHomestead() {
    const cost = { timber: 4 + state.homesteadLevel * 3, stone: 2 + state.homesteadLevel * 2 };
    if (!hasResources(cost)) {
      setStatus(`You need ${formatCost(cost)} to expand. Gather in plains for timber and mountains or desert for stone.`, true);
      return;
    }
    spendResources(cost);
    state.homesteadLevel += 1;
    const masteryNote = awardMastery("artisan", 50);
    renderFrontier();
    saveState();
    setStatus(`Your homestead reaches tier ${state.homesteadLevel}. The next expansion will need more materials.${masteryNote}`);
  }

  function completeBounty() {
    if (window.RiftboundWeather?.getCurrentCondition?.().unsafe === true) {
      setStatus("The local bounty is suspended until the severe weather passes.", true);
      return;
    }
    const biomeId = world.dataset.biome;
    const reward = (biomeYields[biomeId] || biomeYields.plains)[0][0];
    const renownReward = 25 + Math.max(0, masteryProfile("wayfinding").level - 1) * 5;
    state.renown += renownReward;
    state.completedBounties += 1;
    state.resources[reward] += 1;
    const masteryNote = awardMastery("fieldcraft", 30);
    renderFrontier();
    saveState();
    setStatus(`Bounty complete: earned ${renownReward} renown and 1 ${reward}. The local contract board will have another lead.${masteryNote}`);
  }

  function openStoryRoute(event) {
    const realmId = event.currentTarget.dataset.storyRoute;
    const opened = window.RiftboundWorldAtlas?.openRealm(realmId);
    if (!opened) setStatus("That rift route is unavailable. Open the world atlas and choose a discovered surface realm.", true, storyFeedback);
  }

  loadState();
  renderCampaign();
  renderFrontier();
  renderMastery();
  if (state.storyComplete) {
    document.querySelector("#world-state").hidden = false;
    document.querySelector(".objective-marker").hidden = true;
    document.querySelector(".enemy").hidden = true;
  }

  document.querySelectorAll("[data-story-route]").forEach((button) => button.addEventListener("click", openStoryRoute));
  completeStoryButton.addEventListener("click", finishMainStory);
  frontierButton.addEventListener("click", openFrontier);
  questCollapseButton.addEventListener("click", () => {
    questsCollapsed = !questsCollapsed;
    renderCampaign();
  });
  document.querySelector("#open-frontier-from-quest").addEventListener("click", openFrontier);
  document.querySelector("#close-frontier").addEventListener("click", closeFrontier);
  frontierBackdrop.addEventListener("click", closeFrontier);
  document.querySelector("#open-quests").addEventListener("click", () => {
    if (document.body.classList.contains("quests-open")) closeQuests();
    else openQuests();
  });
  document.querySelector("#close-quests").addEventListener("click", closeQuests);
  questBackdrop.addEventListener("click", closeQuests);
  document.querySelector("#sandbox-explore").addEventListener("click", () => {
    closeFrontier();
    document.querySelector("#open-world-atlas").click();
  });
  document.querySelector("#sandbox-gather").addEventListener("click", gatherResources);
  craftChoice.addEventListener("change", renderFrontier);
  craftButton.addEventListener("click", craftSelectedRecipe);
  buildButton.addEventListener("click", expandHomestead);
  document.querySelector("#sandbox-bounty").addEventListener("click", completeBounty);
  window.addEventListener("riftbound:realm-changed", recordRealmChange);
  window.addEventListener("riftbound:treasure-recovered", (event) => {
    const { isUnderwater } = event.detail || {};
    if (isUnderwater === true) awardMastery("deepwater", 25);
  });
  window.addEventListener("riftbound:weather-changed", (event) => {
    renderFrontier();
    if (event.detail?.unsafe && state.storyComplete) {
      setStatus(`${event.detail.name} makes gathering and local bounties unsafe. Wait for the weather to ease.`);
    }
  });
  document.querySelector(".touch-interact").addEventListener("click", () => {
    if (!state.storyComplete) return;
    if (frontierPanel.hidden) openFrontier();
    gatherResources();
  });
  window.RiftboundMastery = {
    getRank(track) {
      return masteryTracks[track] ? masteryProfile(track).level : 1;
    }
  };
  document.addEventListener("keydown", (event) => {
    const isEditingText = event.target instanceof HTMLElement &&
      (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
    if (
      state.storyComplete &&
      event.key.toLocaleLowerCase() === "e" &&
      !isEditingText &&
      frontierPanel.hidden &&
      !document.body.classList.contains("quests-open") &&
      document.querySelector("#world-atlas").hidden &&
      document.querySelector("#character-creator").hidden
    ) {
      openFrontier();
      gatherResources();
      return;
    }
    const activePanel = !frontierPanel.hidden
      ? frontierPanel
      : document.body.classList.contains("quests-open")
        ? questPanel
        : null;
    if (!activePanel) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (!frontierPanel.hidden) closeFrontier();
      else closeQuests();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...activePanel.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled)")]
      .filter((control) => control.getClientRects().length > 0);
    if (controls.length === 0) {
      event.preventDefault();
      activePanel.focus();
      return;
    }
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
