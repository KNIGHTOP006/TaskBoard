// ===== Shared code loaded on every page =====
const storageKey = "taskboard-tasks-v2";   // same key on all pages, so tasks are shared
const themeKey = "taskboard-theme";

function loadTasks() {
  try { const saved = JSON.parse(localStorage.getItem(storageKey)); return Array.isArray(saved) ? saved : []; } catch (error) { return []; }
}
let tasks = loadTasks();
function saveTasks() { try { localStorage.setItem(storageKey, JSON.stringify(tasks)); } catch (error) { /* storage unavailable */ } }

// Small helper to create an element with a class and text
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ----- Dates -----
function todayString() { return new Date().toLocaleDateString("en-CA"); }   // YYYY-MM-DD
function offsetDate(days) { const d = new Date(); d.setDate(d.getDate() + days); return d.toLocaleDateString("en-CA"); }
function prettyDate(dateStr) { return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
function relativeDeadline(dateStr) {
  if (!dateStr) return "";
  const days = Math.round((new Date(dateStr + "T00:00:00") - new Date(todayString() + "T00:00:00")) / 86400000);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 0) return "Overdue";
  return "Due in " + days + " days";
}
function isOverdue(task) { return !task.done && task.dueDate && task.dueDate < todayString(); }

// ----- Pieces of a task row (used on several pages) -----
function badge(priority) { return el("span", "badge " + priority, priority[0].toUpperCase() + priority.slice(1)); }
function taskMeta(task) {
  const meta = el("span", "task-meta");
  meta.appendChild(el("span", "tag", task.category));
  if (task.dueDate) {
    meta.appendChild(el("span", "due", "Due " + prettyDate(task.dueDate)));
    meta.appendChild(el("span", "reminder", relativeDeadline(task.dueDate)));
  }
  return meta;
}
function googleCalendarUrl(task) {
  const start = task.dueDate.replaceAll("-", "");
  const endDate = new Date(task.dueDate + "T00:00:00");
  endDate.setDate(endDate.getDate() + 1);
  const end = endDate.toLocaleDateString("en-CA").replaceAll("-", "");
  const details = [task.notes, "Category: " + task.category, "Priority: " + task.priority].filter(Boolean).join("\n");
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(task.text) + "&dates=" + start + "/" + end + "&details=" + encodeURIComponent(details);
}
function newTask(text, priority, category, dueDate, notes, done) {
  return { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()), text, priority, category, dueDate, notes: notes || "", done: !!done, createdAt: Date.now() };
}
function addSampleTasks() {
  tasks.push(
    newTask("Submit EIT AAT-2 report", "high", "Assignment", offsetDate(2), "Include code screenshots", false),
    newTask("Revise Mathematics unit 2 notes", "medium", "Study", offsetDate(5), "", false),
    newTask("Complete HTML and CSS practice", "high", "Study", offsetDate(1), "", false),
    newTask("Return library book", "low", "Personal", "", "", true)
  );
  saveTasks();
}

// ----- Light / dark theme (remembered between pages) -----
let theme = "light";
try { theme = localStorage.getItem(themeKey) || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); } catch (error) { /* keep light */ }
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const button = document.getElementById("theme-toggle");
  if (button) button.textContent = theme === "dark" ? "Light" : "Dark";
}
applyTheme();
document.getElementById("theme-toggle").addEventListener("click", function () {
  theme = theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(themeKey, theme); } catch (error) { /* ignore */ }
  applyTheme();
});
