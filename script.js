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
