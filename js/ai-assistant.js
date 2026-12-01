document.addEventListener("DOMContentLoaded", () => {
  const toggleBtn = document.getElementById("aiToggleBtn");
  const closeBtn = document.getElementById("aiCloseBtn");
  const chatBox = document.getElementById("aiChatBox");
  const aiForm = document.getElementById("aiForm");
  const aiInput = document.getElementById("aiInput");
  const aiMessages = document.getElementById("aiMessages");

  if (!toggleBtn || !chatBox) return;

  toggleBtn.addEventListener("click", () => {
    chatBox.classList.add("open");
    toggleBtn.style.display = "none";
  });

  closeBtn?.addEventListener("click", () => {
    chatBox.classList.remove("open");
    toggleBtn.style.display = "inline-block";
  });

  aiForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = aiInput.value.trim();
    if (!text) return;

    appendMessage(text, "user");
    aiInput.value = "";

    const typingEl = appendMessage("Thinking...", "bot");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      typingEl.textContent = data.reply;
    } catch {
      typingEl.textContent = "Unable to reach AI Advisor right now. Please try again shortly.";
    }
  });

  function appendMessage(text, sender) {
    const div = document.createElement("div");
    div.className = `ai-msg ${sender}`;
    div.textContent = text;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return div;
  }
});
