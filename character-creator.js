(() => {
  const catalog = window.RACE_CATALOG || [];
  const backgrounds = window.BACKGROUND_CATALOG || [];
  const classes = window.CLASS_CATALOG || [];
  const creator = document.querySelector("#character-creator");
  if (!creator) return;

  const raceList = document.querySelector("#race-list");
  const raceSearch = document.querySelector("#race-search");
  const raceCount = document.querySelector("#race-count");
  const raceEmpty = document.querySelector("#race-empty");
  const raceTitle = document.querySelector("#race-title");
  const raceFamily = document.querySelector("#race-family");
  const raceLore = document.querySelector("#race-lore");
  const backgroundInput = document.querySelector("#character-background");
  const backgroundStoryTitle = document.querySelector("#background-story-title");
  const backgroundStoryText = document.querySelector("#background-story-text");
  const pathsPanel = document.querySelector("#origin-paths");
  const questHook = document.querySelector("#quest-hook");
  const nameInput = document.querySelector("#character-name");
  const classSearch = document.querySelector("#class-search");
  const classList = document.querySelector("#class-list");
  const classCount = document.querySelector("#class-count");
  const preview = document.querySelector("#character-preview");
  const feedback = document.querySelector("#creator-feedback");
  const lookInputs = [...creator.querySelectorAll("[data-look]")];
  const gearInputs = [...creator.querySelectorAll("[data-gear]")];
  const selectedTabs = [...creator.querySelectorAll("[data-custom-tab]")];
  let selectedRace = catalog[0] || null;
  let selectedPath = null;
  let selectedClassIds = ["ranger-wildpath"];

  function setFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.classList.toggle("feedback-error", isError);
  }

  function buildRaceList(query = "") {
    const search = query.trim().toLocaleLowerCase();
    const matches = catalog.filter((race) =>
      `${race.name} ${race.family} ${race.people}`.toLocaleLowerCase().includes(search)
    );
    raceList.replaceChildren();
    raceCount.textContent = String(matches.length);
    raceEmpty.hidden = matches.length > 0;

    for (const race of matches) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "race-option";
      option.role = "option";
      option.setAttribute("aria-selected", String(race.id === selectedRace?.id));

      const crest = document.createElement("span");
      crest.className = "race-option-crest";
      crest.textContent = race.name.slice(0, 1);
      const copy = document.createElement("span");
      copy.className = "race-option-copy";
      const name = document.createElement("strong");
      name.textContent = race.name;
      const family = document.createElement("small");
      family.textContent = race.family;
      copy.append(name, family);
      option.append(crest, copy);
      option.addEventListener("click", () => selectRace(race));
      raceList.append(option);
    }
  }

  function selectRace(race) {
    selectedRace = race;
    selectedPath = null;
    raceTitle.textContent = race.name;
    raceFamily.textContent = race.family;
    raceLore.textContent = `${race.lore} ${race.spark}`;
    document.querySelector("#preview-crest").textContent = race.name.slice(0, 1);
    document.querySelector("#preview-ancestry").textContent = `${race.name} · ${race.people}`;
    preview.dataset.lineage = String(window.RACE_FAMILIES.findIndex((family) => family.family === race.family) + 1);
    buildRaceList(raceSearch.value);
    buildPaths(race);
    renderBackgroundStory();
    setFeedback("Choose a first chapter. Each path gives you a different opening, contact, and keepsake.");
  }

  function populateBackgrounds() {
    backgroundInput.replaceChildren();
    for (const background of backgrounds) {
      const option = document.createElement("option");
      option.value = background.id;
      option.textContent = background.name;
      backgroundInput.append(option);
    }
    backgroundInput.value = backgrounds.some((entry) => entry.id === "peasant") ? "peasant" : backgrounds[0]?.id || "";
  }

  function renderBackgroundStory() {
    const background = backgrounds.find((entry) => entry.id === backgroundInput.value);
    if (!selectedRace || !background) {
      backgroundStoryTitle.textContent = "";
      backgroundStoryText.textContent = "";
      return;
    }
    backgroundStoryTitle.textContent = `${selectedRace.name} · ${background.name}`;
    backgroundStoryText.textContent =
      `${selectedRace.spark} ${background.origin} ${background.turningPoint} ` +
      `Now, ${background.contact} has sent you toward ${background.lead}. You carry ${background.keepsake}.`;
  }

  function updateClassSummary() {
    const primary = classes.find((entry) => entry.id === selectedClassIds[0]);
    if (!primary) return;
    const additional = selectedClassIds.length > 1 ? ` +${selectedClassIds.length - 1}` : "";
    document.querySelector(".preview-class").textContent =
      `${primary.name.toUpperCase()}${additional} · LEVEL 1`;
  }

  function buildClassList(query = "") {
    const search = query.trim().toLocaleLowerCase();
    const matches = classes.filter((entry) =>
      `${entry.name} ${entry.archetype} ${entry.discipline}`.toLocaleLowerCase().includes(search)
    );
    const scrollTop = classList.scrollTop;
    classList.replaceChildren();
    classCount.textContent = `${matches.length} shown · ${selectedClassIds.length} selected`;

    for (const calling of matches) {
      const selectedIndex = selectedClassIds.indexOf(calling.id);
      const option = document.createElement("button");
      option.type = "button";
      option.className = "class-option";
      option.dataset.classId = calling.id;
      option.setAttribute("aria-pressed", String(selectedIndex >= 0));
      const name = document.createElement("span");
      name.className = "class-option-name";
      name.textContent = calling.name;
      const marker = document.createElement("small");
      marker.textContent = selectedIndex === 0 ? "PRIMARY" : selectedIndex > 0 ? "ADDED" : calling.archetype.toUpperCase();
      option.append(name, marker);
      option.addEventListener("click", () => toggleClass(calling));
      classList.append(option);
    }
    classList.scrollTop = scrollTop;
  }

  function toggleClass(calling) {
    const selectedIndex = selectedClassIds.indexOf(calling.id);
    if (selectedIndex >= 0) {
      if (selectedClassIds.length === 1) {
        setFeedback("Keep at least one calling selected. Choose another before replacing your primary.", true);
        return;
      }
      selectedClassIds.splice(selectedIndex, 1);
    } else {
      selectedClassIds.push(calling.id);
    }
    buildClassList(classSearch.value);
    classList.querySelector(`[data-class-id="${calling.id}"]`)?.focus();
    updateClassSummary();
    setFeedback(`${calling.name} ${selectedIndex >= 0 ? "removed" : "added"}${selectedClassIds[0] === calling.id ? " as your primary calling" : ""}.`);
  }

  function buildPaths(race) {
    pathsPanel.replaceChildren();
    questHook.replaceChildren();

    race.paths.forEach((path, index) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "origin-path";
      card.setAttribute("aria-pressed", "false");
      const title = document.createElement("strong");
      title.textContent = path.title;
      const detail = document.createElement("span");
      detail.textContent = path.detail;
      const gift = document.createElement("small");
      gift.textContent = `Keepsake · ${path.gift}`;
      card.append(title, detail, gift);
      card.addEventListener("click", () => selectPath(path, index));
      pathsPanel.append(card);
    });
  }

  function selectPath(path, index) {
    selectedPath = path;
    [...pathsPanel.children].forEach((card, cardIndex) =>
      card.setAttribute("aria-pressed", String(cardIndex === index))
    );
    questHook.replaceChildren();
    const label = document.createElement("span");
    label.className = "section-label";
    label.textContent = "YOUR OPENING QUEST";
    const title = document.createElement("strong");
    title.textContent = path.scene;
    const description = document.createElement("p");
    description.textContent = `Find ${path.contact}. Your ${path.gift.toLocaleLowerCase()} gives you ${path.edge.toLocaleLowerCase()} on the road ahead.`;
    questHook.append(label, title, description);
    setFeedback(`Origin selected: ${path.title}. Your opening contact is ${path.contact}.`);
  }

  function showOpeningQuest(path) {
    const activeQuest = document.querySelector(".quest.active");
    activeQuest.querySelector(".quest-title strong").textContent = path.title;
    activeQuest.querySelector("p").textContent = path.scene;
    activeQuest.querySelector("small").textContent = `Meet ${path.contact} · ${path.gift}`;
  }

  function updatePreviewName() {
    document.querySelector("#preview-name").textContent = nameInput.value.trim() || "New adventurer";
  }

  function updateRangeReadouts() {
    const build = Number(creator.querySelector('[data-look="build"]').value);
    const stature = Number(creator.querySelector('[data-look="stature"]').value);
    const buildLabel = build < 34 ? "Lean" : build > 66 ? "Broad" : "Balanced";
    const statureLabel = stature < 34 ? "Compact" : stature > 66 ? "Tall" : "Average";
    creator.querySelector('[data-range-value="build"]').textContent = buildLabel;
    creator.querySelector('[data-range-value="stature"]').textContent = statureLabel;
    preview.style.setProperty("--hero-width", `${42 + build * 0.12}px`);
    preview.style.setProperty("--hero-scale", String(0.84 + stature * 0.0032));
  }

  function updateAppearance() {
    for (const input of lookInputs) {
      const value = input.value;
      const key = input.dataset.look;
      if (input.type === "color" || key === "skin" || key === "eyeColor") {
        if (/^#[0-9a-f]{6}$/i.test(value)) preview.style.setProperty(`--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value);
      } else {
        preview.dataset[key] = value;
      }
    }
    updateRangeReadouts();
  }

  function updateGear() {
    for (const input of gearInputs) {
      if (input.dataset.gear === "dye" && /^#[0-9a-f]{6}$/i.test(input.value)) {
        preview.style.setProperty("--gear-color", input.value);
      } else {
        preview.dataset[`gear${input.dataset.gear[0].toUpperCase()}${input.dataset.gear.slice(1)}`] = input.value;
      }
    }
  }

  function selectTab(tab) {
    const showLoadout = tab.dataset.customTab === "loadout";
    selectedTabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    document.querySelector("#appearance-fields").hidden = showLoadout;
    document.querySelector("#loadout-fields").hidden = !showLoadout;
  }

  function openCreator() {
    creator.hidden = false;
    document.body.classList.add("creator-open");
    buildRaceList(raceSearch.value);
    nameInput.focus();
  }

  function closeCreator() {
    creator.hidden = true;
    document.body.classList.remove("creator-open");
    document.querySelector("#open-character-creator").focus();
  }

  function restoreProfile() {
    try {
      const saved = localStorage.getItem("riftbound-character-v1");
      if (!saved) return;
      const profile = JSON.parse(saved);
      if (![1, 2].includes(profile.version) || typeof profile.raceId !== "string") return;
      const race = catalog.find((entry) => entry.id === profile.raceId);
      if (race) selectRace(race);
      if (typeof profile.backgroundId === "string" &&
        backgrounds.some((entry) => entry.id === profile.backgroundId)) {
        backgroundInput.value = profile.backgroundId;
        renderBackgroundStory();
      }
      if (race && typeof profile.path === "string") {
        const pathIndex = race.paths.findIndex((entry) => entry.title === profile.path);
        if (pathIndex >= 0) {
          selectPath(race.paths[pathIndex], pathIndex);
          showOpeningQuest(race.paths[pathIndex]);
        }
      }
      if (typeof profile.name === "string") nameInput.value = profile.name.slice(0, 24);
      if (profile.appearance && typeof profile.appearance === "object") {
        for (const input of lookInputs) {
          const value = profile.appearance[input.dataset.look];
          const valid = isValidInputValue(input, value);
          if (valid) input.value = value;
        }
      }
      if (profile.loadout && typeof profile.loadout === "object") {
        for (const input of gearInputs) {
          const value = profile.loadout[input.dataset.gear];
          const valid = isValidInputValue(input, value);
          if (valid) input.value = value;
        }
      }
      if (Array.isArray(profile.classIds)) {
        const validIds = profile.classIds.filter((id) => classes.some((entry) => entry.id === id));
        if (typeof profile.primaryClassId === "string" && validIds.includes(profile.primaryClassId)) {
          validIds.splice(validIds.indexOf(profile.primaryClassId), 1);
          validIds.unshift(profile.primaryClassId);
        }
        if (validIds.length > 0) selectedClassIds = [...new Set(validIds)];
      } else if (typeof profile.className === "string") {
        const legacyClass = classes.find((entry) =>
          entry.archetype.toLocaleLowerCase() === profile.className.toLocaleLowerCase()
        );
        if (legacyClass) selectedClassIds = [legacyClass.id];
      }
      updatePreviewName();
      updateAppearance();
      updateGear();
      buildClassList(classSearch.value);
      updateClassSummary();
      if (selectedRace && selectedPath && typeof profile.name === "string" && profile.name.trim()) {
        applyCharacterToWorld(profile, true);
      }
    } catch (error) {
      console.error("Could not restore the saved character.", error);
      setFeedback("Your previous character could not be loaded. You can still create a new one.", true);
    }
  }

  function isValidInputValue(input, value) {
    if (input.type === "color") return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
    if (input.type === "range") {
      const number = Number(value);
      return Number.isFinite(number) && number >= Number(input.min) && number <= Number(input.max);
    }
    return [...input.options].some((option) => option.value === value);
  }

  function applyCharacterToWorld(profile, announce) {
    const characterName = profile.name.trim();
    const primaryClass = classes.find((entry) => entry.id === selectedClassIds[0]);
    const className = primaryClass?.name || "Adventurer";
    document.querySelectorAll(".player-name").forEach((label) => { label.textContent = characterName; });
    document.querySelectorAll(".party-member.active .member-copy strong").forEach((label) => { label.textContent = characterName; });
    document.querySelector(".portrait span").textContent = characterName.slice(0, 1).toUpperCase();
    document.querySelector(".party-member.active .member-copy small").textContent = `${primaryClass?.archetype || "Adventurer"} · 1`;
    document.querySelector(".level").textContent = "LV 1";
    document.querySelector(".player").setAttribute("aria-label", `Player ${characterName}`);
    updateClassSummary();
    showOpeningQuest(selectedPath);

    if (announce) {
      const arrival = document.createElement("p");
      const arrivalLabel = document.createElement("span");
      arrivalLabel.textContent = "[Origin]";
      arrival.append(arrivalLabel, document.createTextNode(` ${characterName} begins "${selectedPath.title}" — ${selectedPath.scene}`));
      document.querySelector(".chat-log").append(arrival);
    }
  }

  function saveCharacter() {
    const characterName = nameInput.value.trim();
    if (!characterName) {
      setFeedback("Enter a character name before entering the world.", true);
      nameInput.focus();
      return;
    }
    if (!selectedRace || !selectedPath) {
      setFeedback("Choose an ancestry and a first chapter to continue.", true);
      return;
    }
    if (selectedClassIds.length === 0) {
      setFeedback("Choose at least one calling before entering the world.", true);
      return;
    }

    const profile = {
      version: 2,
      name: characterName,
      raceId: selectedRace.id,
      race: selectedRace.name,
      backgroundId: backgroundInput.value,
      path: selectedPath.title,
      classIds: [...selectedClassIds],
      primaryClassId: selectedClassIds[0],
      expression: creator.querySelector('[data-look="expression"]').value,
      appearance: Object.fromEntries(lookInputs.map((input) => [input.dataset.look, input.value])),
      loadout: Object.fromEntries(gearInputs.map((input) => [input.dataset.gear, input.value]))
    };

    try {
      localStorage.setItem("riftbound-character-v1", JSON.stringify(profile));
    } catch (error) {
      console.error("Could not save the character locally.", error);
      setFeedback("Character save failed. Check browser storage permissions and try again.", true);
      return;
    }

    applyCharacterToWorld(profile, true);
    setFeedback(`${characterName} of the ${selectedRace.name}, ${selectedPath.title}. Your story is saved on this device.`);
    closeCreator();
  }

  raceSearch.addEventListener("input", () => buildRaceList(raceSearch.value));
  backgroundInput.addEventListener("change", renderBackgroundStory);
  classSearch.addEventListener("input", () => buildClassList(classSearch.value));
  nameInput.addEventListener("input", updatePreviewName);
  lookInputs.forEach((input) => input.addEventListener("input", updateAppearance));
  gearInputs.forEach((input) => input.addEventListener("input", updateGear));
  selectedTabs.forEach((tab) => tab.addEventListener("click", () => selectTab(tab)));
  document.querySelector("#open-character-creator").addEventListener("click", openCreator);
  document.querySelector(".menu-button").addEventListener("click", openCreator);
  document.querySelector("#close-character-creator").addEventListener("click", closeCreator);
  document.querySelector("#cancel-character").addEventListener("click", closeCreator);
  document.querySelector("#save-character").addEventListener("click", saveCharacter);
  document.querySelector("#randomize-character").addEventListener("click", () => {
    for (const input of [...lookInputs, ...gearInputs]) {
      if (input.type === "color") {
        const color = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
        input.value = `#${color}`;
      } else if (input.type === "range") {
        input.value = String(Math.floor(Math.random() * 101));
      } else {
        input.selectedIndex = Math.floor(Math.random() * input.options.length);
      }
    }
    updateAppearance();
    updateGear();
    setFeedback("A new look is ready. Keep adjusting anything you like.");
  });

  document.addEventListener("keydown", (event) => {
    if (creator.hidden) return;
    if (event.key === "Escape") closeCreator();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const options = [...raceList.querySelectorAll(".race-option")];
      const currentIndex = options.indexOf(document.activeElement);
      if (currentIndex < 0 || options.length === 0) return;
      event.preventDefault();
      options[(currentIndex + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length].focus();
    }
  });

  if (catalog.length !== 100) {
    console.error(`Character creator expected 100 ancestries but loaded ${catalog.length}.`);
    setFeedback(`Character catalog error: expected 100 ancestries, found ${catalog.length}.`, true);
  }
  if (classes.length !== 200) {
    console.error(`Character creator expected 200 callings but loaded ${classes.length}.`);
    setFeedback(`Calling catalog error: expected 200, found ${classes.length}.`, true);
  }
  populateBackgrounds();
  buildClassList();
  updateClassSummary();
  buildRaceList();
  if (selectedRace) selectRace(selectedRace);
  updateAppearance();
  updateGear();
  restoreProfile();
})();
