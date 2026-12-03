(() => {
  const world = document.querySelector(".world");
  const atlas = document.querySelector("#world-atlas");
  const frontier = document.querySelector("#frontier-panel");
  const characterCreator = document.querySelector("#character-creator");
  const meter = document.querySelector("#deepwater-meter");
  const oxygenTime = document.querySelector("#oxygen-time");
  const oxygenTrack = document.querySelector("#oxygen-track");
  const oxygenFill = document.querySelector("#oxygen-fill");
  const rankLabel = document.querySelector("#deepwater-rank");
  const feedback = document.querySelector("#deepwater-feedback");
  if (!world || !meter || !oxygenTime || !oxygenTrack || !oxygenFill || !rankLabel || !feedback) return;

  let diving = false;
  let oxygenMax = 0;
  let oxygenRemaining = 0;
  let oxygenTimer;
  let feedbackTimer;

  function currentRank() {
    return window.RiftboundMastery?.getRank("deepwater") || 1;
  }

  function formattedTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${remainder}`;
  }

  function renderOxygen() {
    const percentage = oxygenMax > 0 ? Math.round(oxygenRemaining / oxygenMax * 100) : 0;
    oxygenTime.textContent = formattedTime(oxygenRemaining);
    oxygenTrack.setAttribute("aria-valuenow", String(percentage));
    oxygenFill.style.width = `${percentage}%`;
    meter.classList.toggle("is-low", percentage <= 25);
    rankLabel.textContent = `Depthcraft · Rank ${currentRank()}`;
  }

  function showFeedback(message) {
    clearTimeout(feedbackTimer);
    feedback.textContent = message;
    feedback.hidden = false;
    feedbackTimer = window.setTimeout(() => {
      feedback.hidden = true;
    }, 7000);
  }

  function stopTimer() {
    diving = false;
    window.clearInterval(oxygenTimer);
    oxygenTimer = undefined;
    meter.hidden = true;
  }

  function drainOxygen() {
    const interfaceOpen = !atlas?.hidden || !frontier?.hidden || !characterCreator?.hidden ||
      document.body.classList.contains("quests-open");
    if (!diving || document.visibilityState !== "visible" || interfaceOpen) return;
    oxygenRemaining = Math.max(0, oxygenRemaining - 1);
    renderOxygen();
    if (oxygenRemaining > 0) return;

    stopTimer();
    const returned = window.RiftboundWorldAtlas?.returnToSurface(
      "Your oxygen reserve ran out. You were carried back to the surface."
    );
    if (returned) {
      showFeedback("Oxygen depleted. You were returned to open water.");
    } else {
      showFeedback("Oxygen depleted. Open the atlas and use Return to surface.");
    }
  }

  function syncDiveState() {
    if (world.dataset.underwater !== "true") {
      stopTimer();
      return;
    }
    if (diving) return;

    diving = true;
    oxygenMax = 120 + (currentRank() - 1) * 30;
    oxygenRemaining = oxygenMax;
    meter.hidden = false;
    feedback.hidden = true;
    renderOxygen();
    oxygenTimer = window.setInterval(drainOxygen, 1000);
  }

  window.addEventListener("riftbound:realm-changed", syncDiveState);
  window.addEventListener("riftbound:treasure-recovered", renderOxygen);
  syncDiveState();
})();
