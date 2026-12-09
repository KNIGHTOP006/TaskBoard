// ===== Calendar page: month view and a list of tasks for the selected day =====
const grid = document.getElementById("calendar-grid");
const monthLabel = document.getElementById("calendar-month");
const dayTitle = document.getElementById("day-title");
const dayList = document.getElementById("day-list");
const dayEmpty = document.getElementById("day-empty");
let viewDate = new Date();
viewDate.setDate(1);
let selected = todayString();

function renderCalendar() {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const prefix = year + "-" + String(month + 1).padStart(2, "0");
  monthLabel.textContent = viewDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  grid.replaceChildren();
  for (let i = 0; i < new Date(year, month, 1).getDay(); i++) grid.appendChild(el("span"));   // blank cells before day 1
  for (let day = 1; day <= new Date(year, month + 1, 0).getDate(); day++) {
    const date = prefix + "-" + String(day).padStart(2, "0");
    const cell = el("button", "calendar-day" + (date === todayString() ? " today" : "") + (date === selected ? " selected" : ""));
    cell.type = "button"; cell.dataset.date = date;
    cell.appendChild(el("strong", "", day));
    const dayTasks = tasks.filter(t => t.dueDate === date);
    dayTasks.slice(0, 2).forEach(t => cell.appendChild(el("span", "calendar-task " + t.priority, t.text)));
    if (dayTasks.length > 2) cell.appendChild(el("span", "more", "+" + (dayTasks.length - 2) + " more"));
    grid.appendChild(cell);
  }
}

function renderDay() {
  dayTitle.textContent = prettyDate(selected);
  dayList.replaceChildren();
  const dayTasks = tasks.filter(t => t.dueDate === selected);
  dayEmpty.hidden = dayTasks.length > 0;
  dayTasks.forEach(task => {
    const li = el("li", "mini-item task" + (task.done ? " completed" : "")); li.dataset.priority = task.priority; li.dataset.id = task.id;
    const label = el("label", "check");
    const box = el("input"); box.type = "checkbox"; box.checked = task.done;
    const main = el("div", "task-main"); main.append(el("span", "task-text", task.text), taskMeta(task));
    label.append(box, main);
    li.append(label, badge(task.priority));
    dayList.appendChild(li);
  });
}

function refresh() { renderCalendar(); renderDay(); }
grid.addEventListener("click", event => {
  const cell = event.target.closest(".calendar-day");
  if (cell) { selected = cell.dataset.date; refresh(); }
});
dayList.addEventListener("change", event => {
  const task = tasks.find(t => t.id === event.target.closest(".mini-item").dataset.id);
  if (task) { task.done = event.target.checked; saveTasks(); refresh(); }
});
document.getElementById("previous-month").addEventListener("click", () => { viewDate.setMonth(viewDate.getMonth() - 1); renderCalendar(); });
document.getElementById("next-month").addEventListener("click", () => { viewDate.setMonth(viewDate.getMonth() + 1); renderCalendar(); });
document.getElementById("today-btn").addEventListener("click", () => { viewDate = new Date(); viewDate.setDate(1); selected = todayString(); refresh(); });
refresh();
