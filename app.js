const chat = document.querySelector("#chat");
const form = document.querySelector("#chat-form");
const input = document.querySelector("#question");
const send = document.querySelector("#send");
const statusLine = document.querySelector("#status");
const clearButton = document.querySelector("#clear");
const sessionId = localStorage.getItem("study-session") || crypto.randomUUID();
localStorage.setItem("study-session", sessionId);
let history = [];

function addBubble(text, role) {
  const div = document.createElement("div");
  div.className = `bubble ${role}`;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}
async function checkServices() {
  try {
    const r = await fetch("/api/health");
    const d = await r.json();
    statusLine.textContent = `Server online · AI ${d.aiConfigured ? "ready" : "needs setup"} · Database ${d.databaseConfigured ? "connected" : "needs setup"}`;
  } catch { statusLine.textContent = "Server connection unavailable"; }
}
async function loadHistory() {
  try {
    const r = await fetch(`/api/history?sessionId=${encodeURIComponent(sessionId)}`);
    const d = await r.json();
    if (d.messages?.length) {
      chat.innerHTML = "";
      d.messages.forEach(m => addBubble(m.content, m.role === "user" ? "user" : "assistant"));
      history = d.messages.map(m => ({ role:m.role, content:m.content }));
    }
  } catch {}
}
form.addEventListener("submit", async e => {
  e.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  addBubble(message, "user");
  input.value = "";
  send.disabled = true;
  addBubble("Thinking…", "assistant");
  const thinking = chat.lastElementChild;
  try {
    const response = await fetch("/api/chat", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message, sessionId, history})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    thinking.textContent = data.reply;
    history.push({role:"user",content:message},{role:"assistant",content:data.reply});
    statusLine.textContent = data.saved ? "AI ready · Chat saved to database" : "AI ready · Database not connected";
  } catch (err) { thinking.textContent = `Notice: ${err.message}`; }
  finally { send.disabled = false; input.focus(); chat.scrollTop = chat.scrollHeight; }
});
clearButton.addEventListener("click", () => {
  history = [];
  chat.innerHTML = "";
  addBubble("New chat started. What would you like to study?", "assistant");
});
checkServices();
loadHistory();
