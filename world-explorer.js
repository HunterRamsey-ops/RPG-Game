(() => {
  const realms = window.RIFTBOUND_REALMS || [];
  const biomes = window.RIFTBOUND_BIOMES || [];
  const mounts = window.RIFTBOUND_MOUNTS || [];
  const atlas = document.querySelector("#world-atlas");
  if (!atlas) return;

  const openButton = document.querySelector("#open-world-atlas");
  const closeButton = document.querySelector("#close-world-atlas");
  const biomeFilters = document.querySelector("#biome-filters");
  const realmSearch = document.querySelector("#realm-search");
  const realmCount = document.querySelector("#realm-count");
  const realmList = document.querySelector("#realm-list");
  const realmEmpty = document.querySelector("#realm-empty");
  const realmMap = document.querySelector("#realm-map");
  const realmTitle = document.querySelector("#realm-title");
  const realmDescription = document.querySelector("#realm-description");
  const realmBiome = document.querySelector("#realm-biome");
  const realmCoordinate = document.querySelector("#realm-coordinate");
  const terrainCanvas = document.querySelector("#terrain-map");
  const terrainContext = terrainCanvas?.getContext("2d");
  const mountChoice = document.querySelector("#mount-choice");
  const mountNote = document.querySelector("#mount-note");
  const fastTravelChoice = document.querySelector("#fast-travel-choice");
  const fastTravelButton = document.querySelector("#fast-travel");
  const travelButton = document.querySelector("#travel-realm");
  const diveButton = document.querySelector("#dive-realm");
  const surfaceButton = document.querySelector("#surface-realm");
  const treasureButton = document.querySelector("#search-treasure");
  const feedback = document.querySelector("#atlas-feedback");
  const currentLocation = document.querySelector("#current-location");
  const world = document.querySelector(".world");
  const mapRegionName = document.querySelector("#map-region-name");
  const chatLog = document.querySelector(".chat-log");
  const expeditionKey = "riftbound-expedition-v1";
  const hiddenRealmIds = new Set(realms.filter((realm) => realm.isUnderwater).map((realm) => realm.id));
  const foundTreasureIds = new Set();
  const unlockedDepthIds = new Set();
  let currentRealmId = realms[0]?.id || "";
  const unlockedWaypointIds = new Set(currentRealmId ? [currentRealmId] : []);
  let selectedRealmId = currentRealmId;
  let activeBiomeId = realms[0]?.biome || "all";
  let renderedTerrainId = "";
  let renderedTerrainTreasure = false;

  function setFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.classList.toggle("feedback-error", isError);
  }

  function loadExpedition() {
    try {
      const saved = localStorage.getItem(expeditionKey);
      if (!saved) return;
      const state = JSON.parse(saved);
      if (!state || state.version !== 1) return;
      if (Array.isArray(state.unlockedDepthIds)) {
        state.unlockedDepthIds.filter((id) => hiddenRealmIds.has(id)).forEach((id) => unlockedDepthIds.add(id));
      }
      if (Array.isArray(state.unlockedWaypointIds)) {
        state.unlockedWaypointIds.filter((id) => {
          const realm = realms.find((entry) => entry.id === id);
          return realm && isAvailable(realm);
        }).forEach((id) => unlockedWaypointIds.add(id));
      }
      if (realms.some((realm) => realm.id === state.currentRealmId && isAvailable(realm))) {
        currentRealmId = state.currentRealmId;
      }
      if (currentRealmId) unlockedWaypointIds.add(currentRealmId);
      if (Array.isArray(state.foundTreasureIds)) {
        state.foundTreasureIds.filter((id) => realms.some((realm) => realm.id === id)).forEach((id) => foundTreasureIds.add(id));
      }
      if (mounts.some((mount) => mount.id === state.mountId)) mountChoice.value = state.mountId;
      selectedRealmId = currentRealmId;
      activeBiomeId = realms.find((realm) => realm.id === currentRealmId)?.biome || "all";
    } catch (error) {
      console.error("Could not restore the saved expedition.", error);
      setFeedback("Expedition progress could not be restored. Your map is still available.", true);
    }
  }

  function saveExpedition() {
    try {
      localStorage.setItem(expeditionKey, JSON.stringify({
        version: 1,
        currentRealmId,
        unlockedDepthIds: [...unlockedDepthIds],
        unlockedWaypointIds: [...unlockedWaypointIds],
        foundTreasureIds: [...foundTreasureIds],
        mountId: mountChoice.value
      }));
      return true;
    } catch (error) {
      console.error("Could not save expedition progress.", error);
      return false;
    }
  }

  function reportSaveFailure(saved) {
    if (!saved) setFeedback("Expedition progress could not be saved. Check browser storage and try again.", true);
  }

  function getCurrentRealm() {
    return realms.find((realm) => realm.id === currentRealmId) || realms[0] || null;
  }

  function getSelectedRealm() {
    return realms.find((realm) => realm.id === selectedRealmId) || getCurrentRealm();
  }

  function isAvailable(realm) {
    return realm && (!realm.isUnderwater || unlockedDepthIds.has(realm.id));
  }

  function appendWorldMessage(message) {
    const entry = document.createElement("p");
    entry.textContent = `[Atlas] ${message}`;
    chatLog.append(entry);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function updateCurrentLocation() {
    const realm = getCurrentRealm();
    if (!realm) return;
    const biome = biomes.find((entry) => entry.id === realm.biome);
    currentLocation.textContent = `${realm.name} · ${biome?.name || "Uncharted"}`;
    currentLocation.title = `${realm.name} · ${biome?.name || "Uncharted"}`;
    mapRegionName.textContent = realm.name.slice(0, 13).toLocaleUpperCase();
    world.dataset.biome = realm.biome;
    world.dataset.underwater = String(realm.isUnderwater);
    world.setAttribute("aria-label", `${realm.name}, ${biome?.name || "uncharted"} world viewport`);
    window.RiftboundAudio?.setTheme(realm.biome, realm.isUnderwater);
    window.dispatchEvent(new CustomEvent("riftbound:realm-changed", {
      detail: {
        realmId: realm.id,
        biomeId: realm.biome,
        realmName: realm.name,
        isUnderwater: realm.isUnderwater
      }
    }));
  }

  function buildMountChoices() {
    const groups = new Map();
    for (const mount of mounts) {
      if (!groups.has(mount.type)) {
        const group = document.createElement("optgroup");
        group.label = mount.type;
        groups.set(mount.type, group);
        mountChoice.append(group);
      }
      const option = document.createElement("option");
      option.value = mount.id;
      option.textContent = mount.name;
      groups.get(mount.type).append(option);
    }
    if (mounts.length > 0) mountChoice.value = mounts[0].id;
    updateMountNote();
  }

  function updateMountNote() {
    const mount = mounts.find((entry) => entry.id === mountChoice.value);
    mountNote.textContent = mount?.note || "Choose a mount or vessel for your route.";
  }

  function renderFastTravelChoices() {
    const previousDestination = fastTravelChoice.value;
    const destinations = realms.filter((realm) => unlockedWaypointIds.has(realm.id) && isAvailable(realm));
    fastTravelChoice.replaceChildren();
    for (const realm of destinations) {
      const option = document.createElement("option");
      option.value = realm.id;
      option.textContent = `${realm.name}${realm.id === currentRealmId ? " · Current" : ""}`;
      fastTravelChoice.append(option);
    }
    fastTravelChoice.value = destinations.some((realm) => realm.id === previousDestination)
      ? previousDestination
      : currentRealmId;
    fastTravelButton.disabled = fastTravelChoice.value === currentRealmId || destinations.length < 2;
  }

  function buildBiomeFilters() {
    biomeFilters.replaceChildren();
    const availableRealms = realms.filter(isAvailable);
    const filters = [
      { id: "all", name: "All biomes", count: availableRealms.length },
      ...biomes.map((biome) => ({
        id: biome.id,
        name: biome.name,
        count: availableRealms.filter((realm) => realm.biome === biome.id).length
      }))
    ];

    for (const filter of filters) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "biome-filter";
      button.dataset.biomeId = filter.id;
      button.setAttribute("aria-pressed", String(activeBiomeId === filter.id));
      const name = document.createElement("span");
      name.textContent = filter.name;
      const count = document.createElement("small");
      count.textContent = String(filter.count);
      button.append(name, count);
      button.addEventListener("click", () => selectBiome(filter.id));
      biomeFilters.append(button);
    }
  }

  function renderRealmList() {
    const search = realmSearch.value.trim().toLocaleLowerCase();
    const visibleRealms = realms.filter((realm) =>
      isAvailable(realm) &&
      (activeBiomeId === "all" || realm.biome === activeBiomeId) &&
      `${realm.name} ${realm.biome} ${realm.description}`.toLocaleLowerCase().includes(search)
    );
    realmList.replaceChildren();
    realmCount.textContent =
      `${visibleRealms.length} shown of ${realms.length} realms · ${unlockedDepthIds.size} / ${hiddenRealmIds.size} depths charted`;
    realmEmpty.hidden = visibleRealms.length > 0;

    for (const realm of visibleRealms) {
      const biome = biomes.find((entry) => entry.id === realm.biome);
      const option = document.createElement("button");
      option.type = "button";
      option.className = "realm-option";
      option.dataset.realmId = realm.id;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(realm.id === selectedRealmId));
      const name = document.createElement("strong");
      name.textContent = realm.name;
      const detail = document.createElement("small");
      detail.textContent = `${biome?.name || realm.biome}${realm.isUnderwater ? " · Deepwater" : ""}`;
      option.append(name, detail);
      option.addEventListener("click", () => selectRealm(realm, "list"));
      realmList.append(option);
    }
  }

  function renderRealmMap() {
    realmMap.replaceChildren();
    realms.forEach((realm, index) => {
      const available = isAvailable(realm);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "atlas-tile";
      button.dataset.realmId = realm.id;
      button.dataset.biome = realm.biome;
      button.setAttribute("aria-pressed", String(realm.id === selectedRealmId));
      button.setAttribute("aria-label", available
        ? `${realm.name}, ${biomes.find((entry) => entry.id === realm.biome)?.name || realm.biome}${realm.isUnderwater ? ", underwater realm" : ""}`
        : `Uncharted underwater realm ${index + 1}; dive from a surface ocean route to reveal it`);
      button.title = available ? realm.name : "Uncharted ocean depth";
      button.textContent = available ? String(index + 1).padStart(3, "0") : "—";
      button.disabled = !available;
      button.classList.toggle("is-muted", activeBiomeId !== "all" && realm.biome !== activeBiomeId);
      if (realm.isUnderwater) button.classList.add("is-underwater");
      if (realm.id === currentRealmId) button.classList.add("is-current");
      if (unlockedWaypointIds.has(realm.id)) button.classList.add("is-waypoint");
      button.addEventListener("click", () => selectRealm(realm, "map"));
      realmMap.append(button);
    });
  }

  function terrainHash(x, y, seed) {
    let value = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 69069);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    value ^= value >>> 16;
    return (value >>> 0) / 4294967295;
  }

  function terrainNoise(x, y, seed) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = x - x0;
    const ty = y - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = terrainHash(x0, y0, seed);
    const b = terrainHash(x0 + 1, y0, seed);
    const c = terrainHash(x0, y0 + 1, seed);
    const d = terrainHash(x0 + 1, y0 + 1, seed);
    const top = a + (b - a) * sx;
    const bottom = c + (d - c) * sx;
    return top + (bottom - top) * sy;
  }

  function terrainPalette(biomeId, underwater) {
    if (underwater) return [[5,34,54],[10,56,75],[18,82,91],[40,119,120],[104,165,148],[174,191,156]];
    const palettes = {
      plains: [[31,61,67],[43,86,75],[74,115,74],[116,139,79],[162,154,96],[205,187,134]],
      jungle: [[22,54,49],[33,80,54],[47,110,56],[81,137,62],[135,151,78],[183,174,115]],
      mountains: [[35,62,66],[64,91,85],[92,113,102],[126,133,122],[166,164,151],[224,225,214]],
      arctic: [[39,79,91],[70,116,126],[111,151,153],[160,188,183],[207,221,211],[238,242,231]],
      desert: [[75,72,61],[115,94,63],[157,119,67],[196,151,85],[222,184,121],[239,220,168]],
      wetlands: [[25,61,61],[35,87,73],[57,113,77],[96,132,81],[142,149,96],[186,178,129]],
      ocean: [[12,40,59],[16,57,76],[19,82,98],[40,117,129],[105,153,131],[190,179,128]]
    };
    return palettes[biomeId] || palettes.plains;
  }

  function terrainColor(palette, elevation) {
    const scaled = Math.max(0, Math.min(palette.length - 1, elevation * (palette.length - 1)));
    const lower = Math.floor(scaled);
    const upper = Math.min(palette.length - 1, lower + 1);
    const blend = scaled - lower;
    return [
      palette[lower][0] + (palette[upper][0] - palette[lower][0]) * blend,
      palette[lower][1] + (palette[upper][1] - palette[lower][1]) * blend,
      palette[lower][2] + (palette[upper][2] - palette[lower][2]) * blend
    ];
  }

  function drawTerrainMap(realm) {
    const hasTreasure = foundTreasureIds.has(realm.id);
    if (renderedTerrainId === realm.id && renderedTerrainTreasure === hasTreasure) return;
    if (!terrainContext) {
      console.error("The realm relief map could not acquire a 2D canvas context.");
      return;
    }

    const width = terrainCanvas.width;
    const height = terrainCanvas.height;
    const heights = new Float32Array(width * height);
    const pixels = terrainContext.createImageData(width, height);
    const seed = Number(realm.id.slice("realm-".length)) * 1093 + 17;
    const palette = terrainPalette(realm.biome, realm.isUnderwater);
    const oceanSurface = realm.biome === "ocean" && !realm.isUnderwater;

    for (let y = 0; y < height; y++) {
      const ny = y / height;
      for (let x = 0; x < width; x++) {
        const nx = x / width;
        const broad = terrainNoise(nx * 3.2, ny * 3.2, seed);
        const middle = terrainNoise(nx * 8.5, ny * 8.5, seed + 37);
        const fine = terrainNoise(nx * 21, ny * 21, seed + 113);
        const detail = terrainNoise(nx * 48, ny * 48, seed + 251);
        let elevation = broad * 0.48 + middle * 0.29 + fine * 0.16 + detail * 0.07;

        if (realm.biome === "mountains") {
          const ridge = 1 - Math.abs(terrainNoise(nx * 4.2, ny * 3.3, seed + 503) * 2 - 1);
          elevation = Math.min(1, Math.pow(elevation, 0.72) * 0.72 + ridge * 0.28);
        } else if (realm.biome === "arctic") {
          elevation = 0.12 + elevation * 0.84;
        } else if (realm.biome === "wetlands") {
          elevation = 0.03 + elevation * 0.68;
        } else if (realm.isUnderwater) {
          elevation *= 0.54;
        } else if (oceanSurface) {
          elevation = elevation < 0.61 ? elevation * 0.72 : 0.52 + (elevation - 0.61) * 1.24;
        } else if (realm.biome === "desert") {
          elevation = 0.08 + elevation * 0.82;
        }
        heights[y * width + x] = elevation;
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        const elevation = heights[index];
        const left = heights[y * width + Math.max(0, x - 1)];
        const right = heights[y * width + Math.min(width - 1, x + 1)];
        const above = heights[Math.max(0, y - 1) * width + x];
        const below = heights[Math.min(height - 1, y + 1) * width + x];
        const light = Math.max(0.7, Math.min(1.16, 0.92 + (left - right) * 0.52 + (above - below) * 0.42));
        const contour = Math.floor(elevation * 24);
        const isContour = contour !== Math.floor(right * 24) || contour !== Math.floor(below * 24);
        const color = terrainColor(palette, elevation);
        const contourShade = isContour ? 1.12 : 1;
        const pixelIndex = index * 4;
        pixels.data[pixelIndex] = Math.min(255, color[0] * light * contourShade);
        pixels.data[pixelIndex + 1] = Math.min(255, color[1] * light * contourShade);
        pixels.data[pixelIndex + 2] = Math.min(255, color[2] * light * contourShade);
        pixels.data[pixelIndex + 3] = 255;
      }
    }

    terrainContext.putImageData(pixels, 0, 0);
    terrainContext.save();
    terrainContext.strokeStyle = "rgba(222,232,218,.12)";
    terrainContext.lineWidth = 1;
    terrainContext.setLineDash([3, 8]);
    for (let division = 1; division < 4; division++) {
      const x = width * division / 4;
      const y = height * division / 4;
      terrainContext.beginPath();
      terrainContext.moveTo(x, 0);
      terrainContext.lineTo(x, height);
      terrainContext.moveTo(0, y);
      terrainContext.lineTo(width, y);
      terrainContext.stroke();
    }
    terrainContext.setLineDash([]);

    if (!realm.isUnderwater && realm.biome !== "ocean") {
      let randomState = seed >>> 0;
      const random = () => {
        randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
        return randomState / 4294967295;
      };
      terrainContext.strokeStyle = "rgba(82,174,181,.72)";
      terrainContext.lineWidth = 2;
      terrainContext.lineJoin = "round";
      for (let river = 0; river < 5; river++) {
        let x = Math.floor(width * (0.12 + random() * 0.76));
        let y = 0;
        terrainContext.beginPath();
        terrainContext.moveTo(x, y);
        for (let step = 0; step < 150 && y < height - 2; step++) {
          const nextY = Math.min(height - 1, y + 3);
          let nextX = x;
          let lowest = Infinity;
          for (let offset = -2; offset <= 2; offset++) {
            const candidateX = Math.max(0, Math.min(width - 1, x + offset));
            const candidateHeight = heights[nextY * width + candidateX] + Math.abs(offset) * 0.004;
            if (candidateHeight < lowest) {
              lowest = candidateHeight;
              nextX = candidateX;
            }
          }
          x = Math.max(0, Math.min(width - 1, nextX + Math.round((random() - 0.5) * 2)));
          y = nextY;
          terrainContext.lineTo(x, y);
          if (y > height * 0.22 && heights[y * width + x] < 0.16) break;
        }
        terrainContext.stroke();
      }
    }

    terrainContext.setLineDash([7, 5]);
    terrainContext.strokeStyle = "rgba(232,205,151,.36)";
    terrainContext.lineWidth = 1.2;
    terrainContext.beginPath();
    terrainContext.moveTo(width * 0.11, height * 0.79);
    terrainContext.bezierCurveTo(width * 0.3, height * 0.58, width * 0.62, height * 0.93, width * 0.88, height * 0.37);
    terrainContext.stroke();
    terrainContext.setLineDash([]);

    const markerX = width * (0.15 + (realm.x % 12) * 0.058);
    const markerY = height * (0.22 + (realm.y % 8) * 0.065);
    terrainContext.beginPath();
    terrainContext.arc(markerX, markerY, 8, 0, Math.PI * 2);
    terrainContext.fillStyle = "rgba(221,168,93,.92)";
    terrainContext.fill();
    terrainContext.strokeStyle = "rgba(255,240,204,.9)";
    terrainContext.lineWidth = 2;
    terrainContext.stroke();

    if (hasTreasure) {
      terrainContext.save();
      terrainContext.translate(width * 0.79, height * 0.7);
      terrainContext.rotate(Math.PI / 4);
      terrainContext.fillStyle = "#f1d28d";
      terrainContext.fillRect(-6, -6, 12, 12);
      terrainContext.restore();
    }

    terrainContext.fillStyle = "rgba(10,18,19,.78)";
    terrainContext.fillRect(12, 12, Math.min(290, width * 0.48), 48);
    terrainContext.fillStyle = "#f0e2bf";
    terrainContext.font = "600 16px Georgia";
    terrainContext.fillText(realm.name, 22, 33);
    terrainContext.fillStyle = "rgba(225,234,222,.86)";
    terrainContext.font = "10px Segoe UI, sans-serif";
    terrainContext.fillText(`${realm.biome.toLocaleUpperCase()} · GRID ${String(realm.x + 1).padStart(2, "0")}, ${String(realm.y + 1).padStart(2, "0")}`, 22, 49);
    terrainContext.fillStyle = "rgba(10,18,19,.76)";
    terrainContext.fillRect(width - 44, 13, 30, 42);
    terrainContext.fillStyle = "#f0e2bf";
    terrainContext.font = "bold 12px Georgia";
    terrainContext.fillText("N", width - 34, 28);
    terrainContext.beginPath();
    terrainContext.moveTo(width - 29, 34);
    terrainContext.lineTo(width - 36, 48);
    terrainContext.lineTo(width - 22, 48);
    terrainContext.closePath();
    terrainContext.fill();
    terrainContext.restore();

    terrainCanvas.setAttribute("aria-label", `Procedural shaded-relief ${realm.biome} map of ${realm.name}`);
    renderedTerrainId = realm.id;
    renderedTerrainTreasure = hasTreasure;
  }

  function renderRealmDetails() {
    const realm = getSelectedRealm();
    if (!realm) return;
    const biome = biomes.find((entry) => entry.id === realm.biome);
    const current = getCurrentRealm();
    const isHere = current?.id === realm.id;
    const hasTreasure = foundTreasureIds.has(realm.id);
    const number = Number(realm.id.slice("realm-".length));
    realmTitle.textContent = realm.name;
    realmDescription.textContent = realm.description;
    realmBiome.textContent = (biome?.name || realm.biome).toLocaleUpperCase();
    realmCoordinate.textContent =
      `${realm.isUnderwater ? `DEEPWATER ${String(number).padStart(3, "0")}` : `REALM ${String(number).padStart(3, "0")}`} / 150 · GRID ${String(realm.x + 1).padStart(2, "0")}, ${String(realm.y + 1).padStart(2, "0")}`;
    realmMap.dataset.biome = realm.biome;
    travelButton.disabled = isHere;
    travelButton.textContent = isHere ? "You are here" : "Travel to realm";
    diveButton.hidden = !(isHere && realm.biome === "ocean" && !realm.isUnderwater);
    surfaceButton.hidden = !(isHere && realm.isUnderwater);
    treasureButton.disabled = !isHere || hasTreasure;
    treasureButton.textContent = hasTreasure ? "Cache recovered" : "Search for a hidden cache";
    drawTerrainMap(realm);

    if (hasTreasure) setFeedback(`Recovered ${realm.treasure}.`);
    else if (!isHere) setFeedback(`Selected ${realm.name}. Travel there to search for its hidden cache.`);
    else if (realm.isUnderwater) setFeedback("You are below the surface. Search the ruins or return to open water.");
    else if (realm.biome === "ocean") setFeedback("Choose a vessel, chart the coast, or dive into an uncharted depth.");
    else setFeedback("Choose a mount and search this realm for a hidden cache.");
  }

  function renderAtlas() {
    buildBiomeFilters();
    renderFastTravelChoices();
    renderRealmList();
    renderRealmMap();
    renderRealmDetails();
  }

  function selectRealm(realm, source) {
    if (!isAvailable(realm)) {
      setFeedback("This deepwater realm is still uncharted. Dive from an ocean surface to reveal it.", true);
      return;
    }
    selectedRealmId = realm.id;
    renderAtlas();
    window.RiftboundAudio?.playEffect("realmSelect");
    const selector = source === "map"
      ? `#realm-map [data-realm-id="${realm.id}"]`
      : `#realm-list [data-realm-id="${realm.id}"]`;
    requestAnimationFrame(() => document.querySelector(selector)?.focus());
  }

  function selectBiome(biomeId) {
    activeBiomeId = biomeId;
    const currentSelection = getSelectedRealm();
    if (biomeId !== "all" && currentSelection?.biome !== biomeId) {
      const nextRealm = realms.find((realm) => realm.biome === biomeId && isAvailable(realm));
      if (nextRealm) selectedRealmId = nextRealm.id;
    }
    renderAtlas();
    requestAnimationFrame(() => biomeFilters.querySelector(`[data-biome-id="${biomeId}"]`)?.focus());
  }

  function travelTo(realm) {
    if (!isAvailable(realm)) {
      setFeedback("Chart this underwater realm by diving from its surface route first.", true);
      return;
    }
    currentRealmId = realm.id;
    unlockedWaypointIds.add(realm.id);
    selectedRealmId = realm.id;
    activeBiomeId = realm.biome;
    updateCurrentLocation();
    const saved = saveExpedition();
    renderAtlas();
    reportSaveFailure(saved);
    window.RiftboundAudio?.playEffect("travel");
    appendWorldMessage(`You reached ${realm.name} by ${mounts.find((mount) => mount.id === mountChoice.value)?.name || "foot"}.`);
  }

  function diveFromCurrentRealm() {
    const surface = getCurrentRealm();
    const depth = realms.find((realm) => realm.surfaceRealmId === surface?.id && realm.isUnderwater);
    if (!surface || surface.biome !== "ocean" || surface.isUnderwater || !depth) {
      setFeedback("Choose an ocean surface route before diving.", true);
      return;
    }
    unlockedDepthIds.add(depth.id);
    unlockedWaypointIds.add(depth.id);
    currentRealmId = depth.id;
    selectedRealmId = depth.id;
    activeBiomeId = "ocean";
    updateCurrentLocation();
    const saved = saveExpedition();
    renderAtlas();
    reportSaveFailure(saved);
    window.RiftboundAudio?.playEffect("dive");
    appendWorldMessage(`You descended from ${surface.name} into ${depth.name}.`);
  }

  function returnToSurface(feedbackMessage = "") {
    const depth = getCurrentRealm();
    const surface = realms.find((realm) => realm.id === depth?.surfaceRealmId);
    if (!depth?.isUnderwater || !surface) {
      setFeedback("You are not in a mapped underwater realm.", true);
      return false;
    }
    currentRealmId = surface.id;
    unlockedWaypointIds.add(surface.id);
    selectedRealmId = surface.id;
    activeBiomeId = "ocean";
    updateCurrentLocation();
    const saved = saveExpedition();
    renderAtlas();
    if (feedbackMessage) setFeedback(feedbackMessage);
    reportSaveFailure(saved);
    window.RiftboundAudio?.playEffect("travel");
    appendWorldMessage(`You returned to the surface above ${surface.name}.`);
    return true;
  }

  function fastTravelToSelected() {
    const destination = realms.find((realm) => realm.id === fastTravelChoice.value);
    if (!destination || !unlockedWaypointIds.has(destination.id) || !isAvailable(destination)) {
      setFeedback("Choose a discovered waypoint before fast traveling.", true);
      renderFastTravelChoices();
      return;
    }
    if (destination.id === currentRealmId) {
      setFeedback("You are already at this waypoint.");
      return;
    }
    const mount = mounts.find((entry) => entry.id === mountChoice.value)?.name || "foot";
    currentRealmId = destination.id;
    selectedRealmId = destination.id;
    activeBiomeId = destination.biome;
    updateCurrentLocation();
    const saved = saveExpedition();
    renderAtlas();
    reportSaveFailure(saved);
    window.RiftboundAudio?.playEffect("travel");
    appendWorldMessage(`You fast-traveled to ${destination.name} from a discovered waypoint by ${mount}.`);
  }

  function searchForTreasure() {
    const realm = getCurrentRealm();
    if (!realm || realm.id !== selectedRealmId) {
      setFeedback("Travel to the selected realm before searching its hidden cache.", true);
      return;
    }
    if (foundTreasureIds.has(realm.id)) {
      setFeedback(`This cache has already been recovered: ${realm.treasure}.`);
      return;
    }
    foundTreasureIds.add(realm.id);
    const saved = saveExpedition();
    renderAtlas();
    reportSaveFailure(saved);
    window.RiftboundAudio?.playEffect("treasure");
    appendWorldMessage(`Hidden treasure found in ${realm.name}: ${realm.treasure}.`);
    window.dispatchEvent(new CustomEvent("riftbound:treasure-recovered", {
      detail: { realmId: realm.id, isUnderwater: realm.isUnderwater }
    }));
  }

  function openAtlas() {
    atlas.hidden = false;
    document.body.classList.add("atlas-open");
    renderAtlas();
    window.RiftboundAudio?.playEffect("atlasOpen");
    closeButton.focus();
  }

  function closeAtlas() {
    atlas.hidden = true;
    document.body.classList.remove("atlas-open");
    openButton.focus();
  }

  window.RiftboundWorldAtlas = {
    getCurrentRealmId() {
      return currentRealmId;
    },
    openRealm(realmId) {
      const realm = realms.find((entry) => entry.id === realmId);
      if (!realm || !isAvailable(realm)) return false;
      openAtlas();
      activeBiomeId = realm.biome;
      selectRealm(realm, "map");
      return true;
    },
    returnToSurface(feedbackMessage) {
      return returnToSurface(feedbackMessage);
    }
  };

  buildMountChoices();
  loadExpedition();
  updateCurrentLocation();
  renderAtlas();

  openButton.addEventListener("click", openAtlas);
  closeButton.addEventListener("click", closeAtlas);
  realmSearch.addEventListener("input", renderRealmList);
  mountChoice.addEventListener("change", () => {
    updateMountNote();
    reportSaveFailure(saveExpedition());
    window.RiftboundAudio?.playEffect("mount");
  });
  travelButton.addEventListener("click", () => travelTo(getSelectedRealm()));
  fastTravelChoice.addEventListener("change", () => {
    fastTravelButton.disabled = fastTravelChoice.value === currentRealmId;
  });
  fastTravelButton.addEventListener("click", fastTravelToSelected);
  diveButton.addEventListener("click", diveFromCurrentRealm);
  surfaceButton.addEventListener("click", returnToSurface);
  treasureButton.addEventListener("click", searchForTreasure);
  document.addEventListener("keydown", (event) => {
    if (atlas.hidden || event.key !== "Escape") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeAtlas();
  });

  if (realms.length !== 150 || biomes.length !== 7) {
    console.error(`World atlas expected 150 realms across seven biomes; found ${realms.length} and ${biomes.length}.`);
    setFeedback(`Atlas data incomplete: expected 150 realms and seven biomes, found ${realms.length} and ${biomes.length}.`, true);
  }
})();
