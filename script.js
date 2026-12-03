const tabs = document.querySelectorAll(".chat-tabs button");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
  });
});

const abilities = document.querySelectorAll(".ability");
abilities.forEach((ability) => {
  ability.addEventListener("click", () => {
    ability.classList.remove("ability-ready");
    ability.animate(
      [
        { filter: "brightness(1)" },
        { filter: "brightness(1.8)" },
        { filter: "brightness(1)" }
      ],
      { duration: 220, easing: "ease-out" }
    );
  });
});

const chatForm = document.querySelector(".chat-input");
const chatInput = chatForm.querySelector("input");
const chatLog = document.querySelector(".chat-log");
chatForm.querySelector("button").addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") sendMessage();
});

document.addEventListener("keydown", (event) => {
  const creator = document.querySelector("#character-creator");
  const isEditingText = event.target instanceof HTMLElement &&
    (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
  if (!creator.hidden && event.key === "Escape") {
    document.querySelector("#close-character-creator").click();
    return;
  }
  if (creator.hidden && !isEditingText && /^[1-5rR]$/.test(event.key)) {
    const action = event.key.toLowerCase() === "r" ? "5" : event.key;
    activateAbility(action);
  }
  if (creator.hidden && event.key === "Escape") {
    document.querySelector(".menu-button")?.focus();
  }
});

function activateAbility(action) {
  const ability = document.querySelector(`[data-action="${action}"]`);
  if (ability) ability.click();
}

const movePad = document.querySelector(".move-pad");
const moveKnob = document.querySelector(".move-knob");
if (movePad) {
  const resetPad = () => {
    moveKnob.style.transform = "translate(0, 0)";
  };
  movePad.addEventListener("pointerdown", (event) => movePad.setPointerCapture(event.pointerId));
  movePad.addEventListener("pointermove", (event) => {
    if (!movePad.hasPointerCapture(event.pointerId)) return;
    const rect = movePad.getBoundingClientRect();
    const dx = Math.max(-36, Math.min(36, event.clientX - (rect.left + rect.width / 2)));
    const dy = Math.max(-36, Math.min(36, event.clientY - (rect.top + rect.height / 2)));
    moveKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  movePad.addEventListener("pointerup", resetPad);
  movePad.addEventListener("pointercancel", resetPad);
}

const gamepadPressed = new Set();

window.addEventListener("gamepadconnected", (event) => {
  console.info(`Gamepad connected: ${event.gamepad.id}`);
});

function moveCreatorFocus(direction) {
  const creator = document.querySelector("#character-creator");
  const controls = [...creator.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled)")]
    .filter((control) => control.getClientRects().length > 0);
  if (controls.length === 0) return;
  const current = controls.indexOf(document.activeElement);
  const next = (current + direction + controls.length) % controls.length;
  controls[next].focus();
}

function handleCreatorGamepadButton(index) {
  const creator = document.querySelector("#character-creator");
  if (creator.hidden) return false;
  if (index === 0) {
    document.activeElement?.click?.();
  } else if (index === 1) {
    document.querySelector("#close-character-creator").click();
  } else if (index === 12) {
    moveCreatorFocus(-1);
  } else if (index === 13) {
    moveCreatorFocus(1);
  } else if (index === 4 || index === 5) {
    const tabs = [...creator.querySelectorAll("[data-custom-tab]")];
    tabs[index === 4 ? 0 : 1].click();
  } else if (index === 9) {
    document.querySelector("#save-character").click();
  }
  return true;
}

function readGamepad() {
  const pad = navigator.getGamepads?.()[0];
  if (!pad) return;
  pad.buttons.forEach((button, index) => {
    const key = `button-${index}`;
    if (button.pressed && !gamepadPressed.has(key)) {
      gamepadPressed.add(key);
      if (!handleCreatorGamepadButton(index)) activateAbility(String(index + 1));
    } else if (!button.pressed) {
      gamepadPressed.delete(key);
    }
  });
  requestAnimationFrame(readGamepad);
}
if ("getGamepads" in navigator) requestAnimationFrame(readGamepad);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Offline support could not be enabled.", error);
    });
  });
}

function sendMessage() {
  const message = chatInput.value.trim();
  if (!message) return;
  const entry = document.createElement("p");
  entry.innerHTML = `<b>Veyra:</b> ${message.replace(/[<>&]/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;"
  })[char])}`;
  chatLog.appendChild(entry);
  chatLog.scrollTop = chatLog.scrollHeight;
  chatInput.value = "";
}
