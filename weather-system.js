(() => {
  const world = document.querySelector(".world");
  const effects = document.querySelector("#weather-effects");
  if (!world || !effects) return;

  const conditions = {
    clear: { name: "Clear skies", description: "Light winds, open visibility, and a calm horizon." },
    "partly-cloudy": { name: "Broken cloud", description: "Cloud banks drift through the region with bright intervals." },
    overcast: { name: "Overcast", description: "A low cloud ceiling dims the land; rain may follow." },
    humid: { name: "Humid calm", description: "Warm, heavy air hangs beneath the canopy." },
    drizzle: { name: "Light rain", description: "Fine showers darken the paths without slowing travel." },
    rain: { name: "Steady rain", description: "Rain crosses the region and softens distant detail." },
    "heavy-rain": { name: "Heavy rain", description: "Downpours fill gullies and wash across exposed roads.", severe: true },
    thunderstorm: { name: "Thunderstorm", description: "A storm front brings hard rain, gusts, and distant thunder.", severe: true, unsafe: true },
    hail: { name: "Hail squall", description: "Ice pellets strike exposed ground. Seek cover until the squall passes.", severe: true, unsafe: true },
    snow: { name: "Snowfall", description: "Steady snow settles across the high ground." },
    "heavy-snow": { name: "Heavy snow", description: "Snow is accumulating quickly and obscuring narrow trails.", severe: true },
    blizzard: { name: "Blizzard", description: "Driving snow and dangerous winds erase visibility. Take shelter.", severe: true, unsafe: true },
    fog: { name: "Ground fog", description: "Low fog pools in hollows and hides the far side of the road." },
    "heat-haze": { name: "Heat shimmer", description: "Hot air ripples above stone and sand; conserve water." },
    duststorm: { name: "Dust storm", description: "A wall of grit crosses the flats. Shelter from the wind.", severe: true, unsafe: true },
    "high-winds": { name: "High winds", description: "Strong gusts funnel through exposed passes." },
    tornado: { name: "Tornado", description: "A rotating funnel is crossing the plains. Take sturdy shelter.", severe: true, unsafe: true, impact: true },
    hurricane: { name: "Hurricane", description: "Cyclonic winds and storm surge threaten the coast. Evacuate low ground.", severe: true, unsafe: true, impact: true },
    tsunami: { name: "Tsunami", description: "A fast-moving surge is reaching the shore. Move inland immediately.", severe: true, unsafe: true, impact: true },
    earthquake: { name: "Earthquake", description: "Strong shaking and aftershocks are destabilizing the ground.", severe: true, unsafe: true, impact: true },
    "volcanic-eruption": { name: "Volcanic eruption", description: "Ironspine is erupting. Ashfall and heat make the slopes unsafe.", severe: true, unsafe: true, impact: true },
    "ashfall": { name: "Ashfall", description: "Fine volcanic ash is drifting down from the Ironspine range.", severe: true },
    sinkhole: { name: "Sinkhole collapse", description: "Ground failure has opened a chasm. Keep clear of cracked terrain.", severe: true, unsafe: true, impact: true },
    "underwater-current": { name: "Deepwater current", description: "A strong current sweeps the submerged shelves." }
  };
  const patterns = {
    plains: ["clear","clear","partly-cloudy","overcast","drizzle","rain","heavy-rain","thunderstorm","clear","hail","clear","clear","high-winds","tornado","clear","clear","rain","clear"],
    jungle: ["humid","clear","overcast","drizzle","rain","heavy-rain","thunderstorm","heavy-rain","clear","fog","rain","thunderstorm","clear","drizzle","rain"],
    mountains: ["clear","partly-cloudy","overcast","rain","snow","heavy-snow","blizzard","clear","hail","thunderstorm","earthquake","clear","volcanic-eruption","ashfall","clear","high-winds"],
    arctic: ["clear","clear","overcast","snow","heavy-snow","blizzard","snow","clear","hail","blizzard","clear","snow"],
    desert: ["clear","clear","heat-haze","clear","duststorm","clear","heat-haze","earthquake","clear","sinkhole","clear","overcast"],
    wetlands: ["fog","overcast","drizzle","rain","heavy-rain","fog","clear","rain","sinkhole","fog","heavy-rain","overcast"],
    ocean: ["clear","partly-cloudy","rain","thunderstorm","heavy-rain","clear","hurricane","rain","clear","tsunami","clear","overcast","rain"]
  };
  const storageKey = "riftbound-world-clock-v1";
  const clockLabel = document.querySelector("#world-clock");
  const nameLabel = document.querySelector("#weather-name");
  const descriptionLabel = document.querySelector("#weather-description");
  const nextLabel = document.querySelector("#weather-next");
  const advisoryLabel = document.querySelector("#weather-advisory");
  const feedbackLabel = document.querySelector("#weather-feedback");
  const hud = document.querySelector("#weather-hud");
  const advanceButton = document.querySelector("#advance-weather");
  let day = 1;
  let hour = 8;
  let currentCondition = conditions.clear;
  let lastConditionId = "";
  let impactTimer;

  function setFeedback(message, isError = false) {
    feedbackLabel.textContent = message;
    feedbackLabel.classList.toggle("feedback-error", isError);
  }

  function loadClock() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const state = JSON.parse(saved);
      if (
        state &&
        Number.isInteger(state.day) && state.day >= 1 && state.day <= 28 &&
        Number.isInteger(state.hour) && state.hour >= 0 && state.hour <= 23
      ) {
        day = state.day;
        hour = state.hour;
        return;
      }
      console.error("Saved world clock has an invalid day or hour.");
      setFeedback("The saved world clock was invalid, so a new forecast day has started.", true);
    } catch (error) {
      console.error("Could not restore the world clock.", error);
      setFeedback("The saved world clock could not be restored. Weather will still advance for this session.", true);
    }
  }

  function saveClock() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, day, hour }));
      return true;
    } catch (error) {
      console.error("Could not save the world clock.", error);
      setFeedback("Weather advanced, but the world clock could not be saved. Check browser storage.", true);
      return false;
    }
  }

  function currentRealmId() {
    return window.RiftboundWorldAtlas?.getCurrentRealmId?.() || "realm-001";
  }

  function regionNumber(realmId) {
    const number = Number(realmId.replace("realm-", ""));
    return Number.isInteger(number) && number > 0 ? Math.floor((number - 1) / 10) : 0;
  }

  function totalHours() {
    return (day - 1) * 24 + hour;
  }

  function conditionAt(offsetHours = 0) {
    const realmId = currentRealmId();
    const biomeId = world.dataset.biome || "plains";
    const underwater = world.dataset.underwater === "true";
    const total = totalHours() + offsetHours;
    const futureDay = Math.floor(total / 24) + 1;
    const slot = Math.floor(total / 3);
    const pattern = patterns[biomeId] || patterns.plains;
    const regionOffset = regionNumber(realmId) * 4;
    const dayOffset = (futureDay - 1) * 2;
    let conditionId = pattern[(slot + regionOffset + dayOffset) % pattern.length];

    if (underwater && conditionId === "tsunami") conditionId = "underwater-current";
    if (conditionId === "volcanic-eruption" && regionNumber(realmId) !== 5) conditionId = "thunderstorm";
    if (conditionId === "ashfall" && regionNumber(realmId) !== 5) conditionId = "overcast";
    return { id: conditionId, ...conditions[conditionId] };
  }

  function nextWeatherShift() {
    const currentId = conditionAt().id;
    const limit = (patterns[world.dataset.biome] || patterns.plains).length * 3;
    for (let hours = 1; hours <= limit; hours++) {
      const next = conditionAt(hours);
      if (next.id !== currentId) return { hours, condition: next };
    }
    return { hours: 3, condition: conditionAt(3) };
  }

  function renderWeather(animateImpact = false) {
    currentCondition = conditionAt();
    const conditionChanged = currentCondition.id !== lastConditionId;
    world.dataset.weather = currentCondition.id;
    world.dataset.light = hour >= 21 || hour < 5 ? "night" : hour < 8 || hour >= 18 ? "dusk" : "day";
    effects.dataset.weather = currentCondition.id;
    nameLabel.textContent = currentCondition.name;
    descriptionLabel.textContent = currentCondition.description;
    hud.classList.toggle("is-severe", currentCondition.severe === true);
    advisoryLabel.hidden = !currentCondition.severe;
    advisoryLabel.textContent = currentCondition.severe
      ? currentCondition.unsafe
        ? "Severe conditions: gathering and bounties pause until it is safe."
        : "Severe conditions: travel carefully and wait for visibility to improve."
      : "";
    clockLabel.textContent = `DAY ${String(day).padStart(2, "0")} · ${String(hour).padStart(2, "0")}:00`;

    const shift = nextWeatherShift();
    nextLabel.textContent = `Next shift in ${shift.hours}h · ${shift.condition.name}`;

    if (animateImpact && conditionChanged && currentCondition.impact) {
      clearTimeout(impactTimer);
      world.classList.remove("weather-impact");
      void world.offsetWidth;
      world.classList.add("weather-impact");
      impactTimer = setTimeout(() => world.classList.remove("weather-impact"), 1200);
    }
    lastConditionId = currentCondition.id;
    window.dispatchEvent(new CustomEvent("riftbound:weather-changed", {
      detail: { ...currentCondition, biomeId: world.dataset.biome, realmId: currentRealmId() }
    }));
  }

  function advanceHour(automatic = false) {
    hour += 1;
    if (hour >= 24) {
      hour = 0;
      day = day >= 28 ? 1 : day + 1;
    }
    renderWeather(true);
    if (automatic) saveClock();
    else {
      saveClock();
      setFeedback("The world clock advances one hour. Regional weather shifts on its own cycle.");
    }
  }

  loadClock();
  renderWeather();
  window.RiftboundWeather = {
    getCurrentCondition() {
      return { ...currentCondition };
    },
    advanceHour() {
      advanceHour();
    }
  };
  advanceButton.addEventListener("click", () => advanceHour());
  window.addEventListener("riftbound:realm-changed", () => renderWeather());
  window.setInterval(() => {
    if (document.visibilityState === "visible") advanceHour(true);
  }, 120000);
})();
