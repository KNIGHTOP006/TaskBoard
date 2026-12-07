// ===== Grab elements from the page =====
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const categorySelect = document.getElementById("category-select");
const dueInput = document.getElementById("due-input");
const list = document.getElementById("task-list");
const emptyMsg = document.getElementById("empty-msg");
const filterButtons = document.querySelectorAll(".filter");

let currentFilter = "all";

// ===== Date helpers (dates are stored as "YYYY-MM-DD") =====
function todayString() {
  return new Date().toLocaleDateString("en-CA"); // gives YYYY-MM-DD
}
function offsetDate(days) {                       // today + N days
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}
function prettyDate(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN",
    { day: "numeric", month: "short", year: "numeric" });
}

// ===== Build one task row and add it to the list =====
function createTask(text, priority, category, dueDate, isDone) {
  const label = priority.charAt(0).toUpperCase() + priority.slice(1);

  const li = document.createElement("li");
  li.className = "task";
  li.dataset.priority = priority;
  li.dataset.due = dueDate || "";

  // textContent is used so typed HTML is never executed
  const checkLabel = document.createElement("label");
  checkLabel.className = "check";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = !!isDone;

  const main = document.createElement("div");
  main.className = "task-main";
  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = text;

  const meta = document.createElement("span");
  meta.className = "task-meta";
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = category;
  meta.appendChild(tag);
  if (dueDate) {
    const due = document.createElement("span");
    due.className = "due";
    due.textContent = "Due " + prettyDate(dueDate);
    meta.appendChild(due);
  }
  main.append(span, meta);
  checkLabel.append(checkbox, main);

  const badge = document.createElement("span");
  badge.className = "badge " + priority;
  badge.textContent = label;

  li.append(checkLabel, badge);

  const del = document.createElement("button");
  del.className = "delete";
  del.setAttribute("aria-label", "Delete task");
  del.innerHTML = "&times;";
  li.appendChild(del);

  list.appendChild(li);
}

// ===== Add a new task when the form is submitted =====
form.addEventListener("submit", function (event) {
  event.preventDefault();                 // stop page reload
  const text = input.value.trim();
  if (text === "") return;

  createTask(text, prioritySelect.value, categorySelect.value, dueInput.value, false);

  form.reset();
  prioritySelect.value = "medium";
  refresh();
});

// ===== Tick or delete (event delegation: one listener for all tasks) =====
list.addEventListener("change", function (event) {
  if (event.target.type === "checkbox") refresh();
});

list.addEventListener("click", function (event) {
  if (event.target.classList.contains("delete")) {
    event.target.closest(".task").remove();
    refresh();
  }
});

// ===== Filter buttons =====
filterButtons.forEach(function (btn) {
  btn.addEventListener("click", function () {
    filterButtons.forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    refresh();
  });
});

// ===== Update strike-through, overdue colour, filter visibility and counters =====
function refresh() {
  const tasks = list.querySelectorAll(".task");
  const today = todayString();
  let done = 0;
  let visible = 0;

  tasks.forEach(function (task) {
    const isDone = task.querySelector("input").checked;
    task.classList.toggle("completed", isDone);
    // Overdue = has a deadline before today and is not finished
    task.classList.toggle("overdue", !isDone && task.dataset.due !== "" && task.dataset.due < today);
    if (isDone) done++;

    const show =
      currentFilter === "all" ||
      (currentFilter === "done" && isDone) ||
      (currentFilter === "pending" && !isDone);
    task.hidden = !show;
    if (show) visible++;
  });

  document.getElementById("count-total").textContent = tasks.length;
  document.getElementById("count-done").textContent = done;
  document.getElementById("count-left").textContent = tasks.length - done;
  emptyMsg.hidden = visible > 0;

  // Progress bar
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  document.getElementById("progress-bar").style.width = percent + "%";
  document.getElementById("progress").setAttribute("aria-valuenow", percent);
  document.getElementById("progress-text").textContent = percent + "% complete";
}

// ===== Clear completed button =====
document.getElementById("clear-btn").addEventListener("click", function () {
  list.querySelectorAll(".task.completed").forEach(function (task) { task.remove(); });
  refresh();
});

// ===== Motivation line: a random one every time the page opens =====
const quotes = [
  "Start with one small task.",
  "Done is better than perfect.",
  "Small steps every day add up.",
  "Focus on the next tick, not the whole list.",
  "Plan today, relax tomorrow.",
  "Finish the hard task first.",
  "Progress counts, even if it is slow.",
  "A short list you finish beats a long list you ignore.",
  "Do it now, thank yourself later.",
  "One task at a time is still moving forward.",
  "Break big tasks into small ones.",
  "You do not need to feel ready to begin."
];
let pick = Math.floor(Math.random() * quotes.length);
try {
  // remember the last one shown so the same line is not repeated back-to-back
  const last = Number(localStorage.getItem("lastQuote"));
  if (pick === last) pick = (pick + 1) % quotes.length;
  localStorage.setItem("lastQuote", pick);
} catch (e) { /* storage blocked: random pick is still fine */ }
document.getElementById("daily-quote").textContent = quotes[pick];


refresh(); // run once on page load