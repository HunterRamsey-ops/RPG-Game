(() => {
  const audioCatalog = window.RIFTBOUND_AUDIO;
  const musicPlayer = document.querySelector("#music-audio");
  const ambiencePlayer = document.querySelector("#ambience-audio");
  const audioToggle = document.querySelector("#audio-toggle");
  const audioStatus = document.querySelector("#audio-status");
  const musicStyle = document.querySelector("#music-style");
  const volumeControl = document.querySelector("#music-volume");
  const volumeValue = document.querySelector("#volume-value");
  if (!audioCatalog || !musicPlayer || !ambiencePlayer || !audioToggle || !audioStatus) return;

  let enabled = false;
  let volume = 0.4;
  let currentBiome = "plains";
  let underwater = false;
  let currentGenre = "lofi";

  function updateToggle() {
    audioToggle.textContent = enabled ? "SOUND ON" : "SOUND OFF";
    audioToggle.dataset.enabled = String(enabled);
    audioToggle.setAttribute("aria-label", enabled ? "Mute music and sound effects" : "Enable music and sound effects");
    audioToggle.setAttribute("aria-pressed", String(enabled));
  }

  function reportPlaybackError(error, label) {
    console.error(`${label} could not be played.`, error);
    audioStatus.textContent = `${label} could not play. Check browser audio permissions and try again.`;
  }

  function updateVolumes() {
    musicPlayer.volume = volume;
    ambiencePlayer.volume = Math.min(1, volume * 0.72);
    if (volumeControl) volumeControl.value = String(volume);
    if (volumeValue) volumeValue.textContent = `${Math.round(volume * 100)}%`;
  }

  function updateSources() {
    const biome = window.RIFTBOUND_BIOMES.find((entry) => entry.id === currentBiome);
    if (!biome) {
      audioStatus.textContent = "Audio area unavailable. Choose a mapped biome.";
      return;
    }

    currentGenre = musicStyle && musicStyle.value !== "auto" ? musicStyle.value : biome.music;
    if (underwater && (!musicStyle || musicStyle.value === "auto")) currentGenre = "trance";
    const musicSource = audioCatalog.music[currentGenre];
    const ambienceSource = audioCatalog.ambience[biome.ambience];
    if (!musicSource || !ambienceSource) {
      audioStatus.textContent = "Audio for this area is unavailable.";
      return;
    }

    if (musicPlayer.getAttribute("src") !== musicSource) {
      musicPlayer.src = musicSource;
      musicPlayer.load();
    }
    if (ambiencePlayer.getAttribute("src") !== ambienceSource) {
      ambiencePlayer.src = ambienceSource;
      ambiencePlayer.load();
    }
    updateVolumes();
    if (enabled) startPlayback();
    else audioStatus.textContent = `Audio is off · ${currentGenre} score and ${biome.name.toLocaleLowerCase()} ambience are ready.`;
  }

  async function startPlayback() {
    try {
      await Promise.all([musicPlayer.play(), ambiencePlayer.play()]);
      audioStatus.textContent = `Playing ${currentGenre} score with ${currentBiome} ambience${underwater ? " · deepwater" : ""}.`;
    } catch (error) {
      enabled = false;
      musicPlayer.pause();
      ambiencePlayer.pause();
      updateToggle();
      reportPlaybackError(error, "Area audio");
    }
  }

  function setTheme(biomeId, isUnderwater = false) {
    currentBiome = biomeId;
    underwater = isUnderwater;
    updateSources();
  }

  function playEffect(effectName) {
    if (!enabled) return;
    const source = audioCatalog.effects[effectName];
    if (!source) {
      console.error(`Unknown sound effect: ${effectName}`);
      return;
    }
    const effect = new Audio(source);
    effect.volume = Math.min(1, volume * 1.5);
    effect.play().catch((error) => reportPlaybackError(error, "Sound effect"));
  }

  audioToggle.addEventListener("click", () => {
    enabled = !enabled;
    updateToggle();
    if (enabled) startPlayback();
    else {
      musicPlayer.pause();
      ambiencePlayer.pause();
      audioStatus.textContent = "Music and sound effects are muted.";
    }
  });

  if (musicStyle) musicStyle.addEventListener("change", updateSources);
  if (volumeControl) volumeControl.addEventListener("input", () => {
    volume = Number(volumeControl.value);
    updateVolumes();
  });
  musicPlayer.addEventListener("error", () => {
    reportPlaybackError(musicPlayer.error || new Error("Audio file unavailable"), "Music");
  });
  ambiencePlayer.addEventListener("error", () => {
    reportPlaybackError(ambiencePlayer.error || new Error("Audio file unavailable"), "Biome ambience");
  });

  updateToggle();
  updateSources();
  window.RiftboundAudio = { playEffect, setTheme };
})();
