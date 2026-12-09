// ===== Focus page: Pomodoro-style timer linked to a task =====
const minutes = { focus: 25, short: 5, long: 15 };
const display = document.getElementById("timer-display");
const message = document.getElementById("timer-message");
const startBtn = document.getElementById("start-btn");
const taskSelect = document.getElementById("focus-task");
const sessionCount = document.getElementById("session-count");
let mode = "focus";
let remaining = minutes[mode] * 60;
let timerId = null;

function formatTime(seconds) { return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"); }
function showTime() { display.textContent = formatTime(remaining); document.title = (timerId ? formatTime(remaining) + " – " : "") + "Focus – TaskBoard"; }

// Sessions completed today are stored with today's date
function getSessions() {
  try { const saved = JSON.parse(localStorage.getItem("taskboard-focus")); return saved && saved.date === todayString() ? saved.count : 0; } catch (error) { return 0; }
}
function addSession() {
  try { localStorage.setItem("taskboard-focus", JSON.stringify({ date: todayString(), count: getSessions() + 1 })); } catch (error) { /* ignore */ }
  sessionCount.textContent = getSessions();
}
function beep() {
  try {
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    const tone = audio.createOscillator(); tone.frequency.value = 880; tone.connect(audio.destination); tone.start();
    setTimeout(() => { tone.stop(); audio.close(); }, 500);
  } catch (error) { /* sound not available */ }
}

function stopTimer() { clearInterval(timerId); timerId = null; startBtn.textContent = "Start"; }
function setMode(newMode) {
  mode = newMode; stopTimer(); remaining = minutes[mode] * 60;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  message.textContent = mode === "focus" ? "Pick a task and press Start." : "Take a break and rest your eyes.";
  showTime();
}
function tick() {
  remaining--;
  showTime();
  if (remaining <= 0) {
    stopTimer(); beep();
    if (mode === "focus") { addSession(); message.textContent = "Great work! Time for a break."; } else { message.textContent = "Break over. Ready for the next session?"; }
    remaining = minutes[mode] * 60; showTime();
  }
}

startBtn.addEventListener("click", () => {
  if (timerId) { stopTimer(); message.textContent = "Paused."; showTime(); return; }
  timerId = setInterval(tick, 1000); startBtn.textContent = "Pause";
  message.textContent = mode === "focus" ? "Stay focused on one task." : "Relax for a moment.";
});
document.getElementById("reset-btn").addEventListener("click", () => setMode(mode));
document.querySelectorAll(".mode-btn").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));

// Task picker (only unfinished tasks)
function fillTasks() {
  taskSelect.replaceChildren();
  const pending = tasks.filter(t => !t.done);
  if (!pending.length) { const o = el("option", "", "No pending tasks"); o.value = ""; taskSelect.appendChild(o); return; }
  pending.forEach(t => { const o = el("option", "", t.text); o.value = t.id; taskSelect.appendChild(o); });
}
document.getElementById("done-btn").addEventListener("click", () => {
  const task = tasks.find(t => t.id === taskSelect.value);
  if (!task) return;
  task.done = true; saveTasks(); fillTasks(); message.textContent = "Task completed: " + task.text;
});
fillTasks(); sessionCount.textContent = getSessions(); showTime();
