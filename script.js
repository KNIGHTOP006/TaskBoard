// ===== TaskBoard: saved tasks, filters, editing and calendar =====
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const categorySelect = document.getElementById("category-select");
const dueInput = document.getElementById("due-input");
const notesInput = document.getElementById("notes-input");
const list = document.getElementById("task-list");
const emptyMsg = document.getElementById("empty-msg");
const filterButtons = document.querySelectorAll(".filter");
const searchInput = document.getElementById("task-search");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const calendarGrid = document.getElementById("calendar-grid");
const calendarMonth = document.getElementById("calendar-month");
const calendarEmpty = document.getElementById("calendar-empty");

const storageKey = "taskboard-tasks-v2";
let currentFilter = "all";
let calendarDate = new Date();
calendarDate.setDate(1);
let tasks = loadTasks();

function loadTasks() {
  try { const saved = JSON.parse(localStorage.getItem(storageKey)); return Array.isArray(saved) ? saved : []; } catch (error) { return []; }
}
function saveTasks() { try { localStorage.setItem(storageKey, JSON.stringify(tasks)); } catch (error) { /* storage unavailable */ } }
function todayString() { return new Date().toLocaleDateString("en-CA"); }
function prettyDate(dateStr) { return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
function relativeDeadline(dateStr) {
  if (!dateStr) return "";
  const days = Math.round((new Date(dateStr + "T00:00:00") - new Date(todayString() + "T00:00:00")) / 86400000);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 0) return "Overdue";
  return "Due in " + days + " days";
}
function googleCalendarUrl(task) {
  const start = task.dueDate.replaceAll("-", "");
  const endDate = new Date(task.dueDate + "T00:00:00");
  endDate.setDate(endDate.getDate() + 1);
  const end = endDate.toLocaleDateString("en-CA").replaceAll("-", "");
  const details = [task.notes, "Category: " + task.category, "Priority: " + task.priority].filter(Boolean).join("\n");
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(task.text) + "&dates=" + start + "/" + end + "&details=" + encodeURIComponent(details);
}
function taskMatches(task) {
  const term = searchInput.value.trim().toLowerCase();
  const content = (task.text + " " + (task.notes || "") + " " + task.category).toLowerCase();
  const statusMatch = currentFilter === "all" || (currentFilter === "done" && task.done) || (currentFilter === "pending" && !task.done);
  return statusMatch && (categoryFilter.value === "all" || task.category === categoryFilter.value) && (!term || content.includes(term));
}
function sortedTasks() {
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((a, b) => {
    if (sortSelect.value === "due") return (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
    if (sortSelect.value === "priority") return priorityOrder[a.priority] - priorityOrder[b.priority];
    if (sortSelect.value === "alphabetical") return a.text.localeCompare(b.text);
    return b.createdAt - a.createdAt;
  });
}
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = "task";
  li.dataset.id = task.id;
  li.dataset.priority = task.priority;
  li.classList.toggle("completed", task.done);
  li.classList.toggle("overdue", !task.done && task.dueDate && task.dueDate < todayString());
  const checkLabel = document.createElement("label"); checkLabel.className = "check";
  const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = task.done; checkbox.setAttribute("aria-label", "Mark " + task.text + " as complete");
  const main = document.createElement("div"); main.className = "task-main";
  const title = document.createElement("span"); title.className = "task-text"; title.textContent = task.text;
  const meta = document.createElement("span"); meta.className = "task-meta";
  const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = task.category; meta.appendChild(tag);
  if (task.dueDate) {
    const due = document.createElement("span"); due.className = "due"; due.textContent = "Due " + prettyDate(task.dueDate); meta.appendChild(due);
    const reminder = document.createElement("span"); reminder.className = "reminder"; reminder.textContent = relativeDeadline(task.dueDate); meta.appendChild(reminder);
  }
  main.append(title, meta);
  if (task.notes) { const notes = document.createElement("small"); notes.className = "task-notes"; notes.textContent = task.notes; main.appendChild(notes); }
  checkLabel.append(checkbox, main);
  const badge = document.createElement("span"); badge.className = "badge " + task.priority; badge.textContent = task.priority[0].toUpperCase() + task.priority.slice(1);
  const edit = document.createElement("button"); edit.type = "button"; edit.className = "edit"; edit.dataset.action = "edit"; edit.textContent = "Edit"; edit.setAttribute("aria-label", "Edit " + task.text);
  const calendar = document.createElement("button"); calendar.type = "button"; calendar.className = "calendar-add"; calendar.dataset.action = "calendar"; calendar.textContent = "Add to Calendar"; calendar.setAttribute("aria-label", "Add " + task.text + " to Google Calendar");
  const del = document.createElement("button"); del.type = "button"; del.className = "delete"; del.dataset.action = "delete"; del.innerHTML = "&times;"; del.setAttribute("aria-label", "Delete " + task.text);
  li.append(checkLabel, badge, edit);
  if (task.dueDate) li.appendChild(calendar);
  li.appendChild(del);
  return li;
}
function render() {
  list.replaceChildren();
  const visibleTasks = sortedTasks().filter(taskMatches);
  visibleTasks.forEach(task => list.appendChild(createTaskElement(task)));
  emptyMsg.hidden = visibleTasks.length > 0;
  const done = tasks.filter(task => task.done).length;
  document.getElementById("count-total").textContent = tasks.length;
  document.getElementById("count-done").textContent = done;
  document.getElementById("count-left").textContent = tasks.length - done;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  document.getElementById("progress-bar").style.width = percent + "%";
  document.getElementById("progress").setAttribute("aria-valuenow", percent);
  document.getElementById("progress-text").textContent = percent + "% complete";
  renderCalendar();
}
function makeSelect(options, value) {
  const select = document.createElement("select");
  options.forEach(option => {
    const element = document.createElement("option");
    element.value = option.value; element.textContent = option.label; element.selected = option.value === value;
    select.appendChild(element);
  });
  return select;
}
function editorField(labelText, control) {
  const label = document.createElement("label");
  label.textContent = labelText;
  label.appendChild(control);
  return label;
}
function showInlineEditor(task, taskRow) {
  const editor = document.createElement("form");
  editor.className = "task-editor";
  const text = document.createElement("input"); text.type = "text"; text.value = task.text; text.maxLength = 80; text.required = true;
  const priority = makeSelect([{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }], task.priority);
  const category = makeSelect([{ value: "Study", label: "Study" }, { value: "Personal", label: "Personal" }, { value: "Assignment", label: "Assignment" }], task.category);
  const dueDate = document.createElement("input"); dueDate.type = "date"; dueDate.value = task.dueDate;
  const notes = document.createElement("textarea"); notes.rows = 2; notes.maxLength = 240; notes.value = task.notes || "";
  const actions = document.createElement("div"); actions.className = "editor-actions";
  const save = document.createElement("button"); save.type = "submit"; save.className = "btn"; save.textContent = "Save";
  const cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "clear-btn"; cancel.textContent = "Cancel";
  actions.append(save, cancel);
  editor.append(editorField("Task", text), editorField("Priority", priority), editorField("Category", category), editorField("Deadline", dueDate), editorField("Notes", notes), actions);
  taskRow.replaceChildren(editor);
  text.focus();
  editor.addEventListener("submit", event => {
    event.preventDefault();
    task.text = text.value.trim();
    if (!task.text) return;
    task.priority = priority.value; task.category = category.value; task.dueDate = dueDate.value; task.notes = notes.value.trim();
    saveTasks(); render();
  });
  cancel.addEventListener("click", render);
}
function renderCalendar() {
  const year = calendarDate.getFullYear(); const month = calendarDate.getMonth();
  calendarMonth.textContent = calendarDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  calendarGrid.replaceChildren();
  const prefix = year + "-" + String(month + 1).padStart(2, "0");
  calendarEmpty.hidden = tasks.some(task => task.dueDate && task.dueDate.startsWith(prefix));
  for (let i = 0; i < new Date(year, month, 1).getDay(); i++) calendarGrid.appendChild(document.createElement("span"));
  for (let day = 1; day <= new Date(year, month + 1, 0).getDate(); day++) {
    const date = prefix + "-" + String(day).padStart(2, "0");
    const cell = document.createElement("div"); cell.className = "calendar-day";
    const number = document.createElement("strong"); number.textContent = day; cell.appendChild(number);
    tasks.filter(task => task.dueDate === date).forEach(task => { const item = document.createElement("span"); item.className = "calendar-task " + task.priority; item.textContent = task.text; cell.appendChild(item); });
    calendarGrid.appendChild(cell);
  }
}
form.addEventListener("submit", event => {
  event.preventDefault(); const text = input.value.trim(); if (!text) return;
  tasks.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), text, priority: prioritySelect.value, category: categorySelect.value, dueDate: dueInput.value, notes: notesInput.value.trim(), done: false, createdAt: Date.now() });
  saveTasks(); form.reset(); prioritySelect.value = "medium"; render(); input.focus();
});
list.addEventListener("change", event => {
  if (event.target.type !== "checkbox") return;
  const task = tasks.find(item => item.id === event.target.closest(".task").dataset.id);
  if (task) { task.done = event.target.checked; saveTasks(); render(); }
});
list.addEventListener("click", event => {
  const action = event.target.dataset.action; if (!action) return;
  const id = event.target.closest(".task").dataset.id; const task = tasks.find(item => item.id === id);
  if (action === "edit" && task) showInlineEditor(task, event.target.closest(".task"));
  if (action === "calendar" && task && task.dueDate) window.open(googleCalendarUrl(task), "_blank", "noopener");
  if (action === "delete") { tasks = tasks.filter(item => item.id !== id); saveTasks(); render(); }
});
filterButtons.forEach(btn => btn.addEventListener("click", () => { filterButtons.forEach(button => button.classList.remove("active")); btn.classList.add("active"); currentFilter = btn.dataset.filter; render(); }));
searchInput.addEventListener("input", render); categoryFilter.addEventListener("change", render); sortSelect.addEventListener("change", render);
document.getElementById("clear-btn").addEventListener("click", () => { tasks = tasks.filter(task => !task.done); saveTasks(); render(); });
document.getElementById("previous-month").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); });
document.getElementById("next-month").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); });
const quotes = ["Start with one small task.", "Done is better than perfect.", "Small steps every day add up.", "Focus on the next tick, not the whole list.", "Plan today, relax tomorrow.", "Finish the hard task first."];
document.getElementById("daily-quote").textContent = quotes[Math.floor(Math.random() * quotes.length)];
render();
