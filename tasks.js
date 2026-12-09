// ===== Tasks page: add, edit, complete, delete, search, filter and sort =====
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
let currentFilter = "all";

// Does this task pass the status filter, category filter and search box?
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

// Build one task row
function createTaskElement(task) {
  const li = el("li", "task" + (task.done ? " completed" : "") + (isOverdue(task) ? " overdue" : ""));
  li.dataset.id = task.id;
  li.dataset.priority = task.priority;
  const checkLabel = el("label", "check");
  const checkbox = el("input"); checkbox.type = "checkbox"; checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", "Mark " + task.text + " as complete");
  const main = el("div", "task-main");
  main.append(el("span", "task-text", task.text), taskMeta(task));
  if (task.notes) main.appendChild(el("small", "task-notes", task.notes));
  checkLabel.append(checkbox, main);

  const edit = el("button", "edit", "Edit"); edit.type = "button"; edit.dataset.action = "edit";
  const del = el("button", "delete"); del.type = "button"; del.dataset.action = "delete"; del.innerHTML = "&times;"; del.setAttribute("aria-label", "Delete " + task.text);
  li.append(checkLabel, badge(task.priority), edit);
  if (task.dueDate) {
    const cal = el("button", "calendar-add", "Add to Calendar"); cal.type = "button"; cal.dataset.action = "calendar";
    li.appendChild(cal);
  }
  li.appendChild(del);
  return li;
}

function render() {
  list.replaceChildren();
  const visible = sortedTasks().filter(taskMatches);
  visible.forEach(task => list.appendChild(createTaskElement(task)));
  emptyMsg.hidden = visible.length > 0;
}

// Inline editor that replaces a task row
function makeSelect(options, value) {
  const select = el("select");
  options.forEach(o => { const option = el("option", "", o[1]); option.value = o[0]; option.selected = o[0] === value; select.appendChild(option); });
  return select;
}
function field(labelText, control) { const label = el("label", "", labelText); label.appendChild(control); return label; }
function showInlineEditor(task, row) {
  const editor = el("form", "task-editor");
  const text = el("input"); text.type = "text"; text.value = task.text; text.maxLength = 80; text.required = true;
  const priority = makeSelect([["high", "High"], ["medium", "Medium"], ["low", "Low"]], task.priority);
  const category = makeSelect([["Study", "Study"], ["Personal", "Personal"], ["Assignment", "Assignment"]], task.category);
  const due = el("input"); due.type = "date"; due.value = task.dueDate;
  const notes = el("textarea"); notes.rows = 2; notes.maxLength = 240; notes.value = task.notes || "";
  const actions = el("div", "editor-actions");
  const save = el("button", "btn", "Save"); save.type = "submit";
  const cancel = el("button", "clear-btn", "Cancel"); cancel.type = "button";
  actions.append(save, cancel);
  editor.append(field("Task", text), field("Priority", priority), field("Category", category), field("Deadline", due), field("Notes", notes), actions);
  row.replaceChildren(editor);
  text.focus();
  editor.addEventListener("submit", event => {
    event.preventDefault();
    task.text = text.value.trim(); if (!task.text) return;
    task.priority = priority.value; task.category = category.value; task.dueDate = due.value; task.notes = notes.value.trim();
    saveTasks(); render();
  });
  cancel.addEventListener("click", render);
}

// ----- Events -----
form.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim(); if (!text) return;
  tasks.push(newTask(text, prioritySelect.value, categorySelect.value, dueInput.value, notesInput.value.trim(), false));
  saveTasks(); form.reset(); prioritySelect.value = "medium"; render(); input.focus();
});
list.addEventListener("change", event => {
  if (event.target.type !== "checkbox") return;
  const task = tasks.find(t => t.id === event.target.closest(".task").dataset.id);
  if (task) { task.done = event.target.checked; saveTasks(); render(); }
});
list.addEventListener("click", event => {
  const action = event.target.dataset.action; if (!action) return;
  const row = event.target.closest(".task");
  const task = tasks.find(t => t.id === row.dataset.id);
  if (action === "edit" && task) showInlineEditor(task, row);
  if (action === "calendar" && task && task.dueDate) window.open(googleCalendarUrl(task), "_blank", "noopener");
  if (action === "delete") { tasks = tasks.filter(t => t.id !== row.dataset.id); saveTasks(); render(); }
});
filterButtons.forEach(btn => btn.addEventListener("click", () => {
  filterButtons.forEach(b => b.classList.remove("active"));
  btn.classList.add("active"); currentFilter = btn.dataset.filter; render();
}));
searchInput.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
sortSelect.addEventListener("change", render);
document.getElementById("clear-btn").addEventListener("click", () => { tasks = tasks.filter(t => !t.done); saveTasks(); render(); });
render();
