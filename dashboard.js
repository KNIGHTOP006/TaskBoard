// ===== Dashboard page: summary, statistics and due-soon list =====
const quotes = ["Start with one small task.", "Done is better than perfect.", "Small steps every day add up.", "Focus on the next tick, not the whole list.", "Plan today, relax tomorrow.", "Finish the hard task first."];
document.getElementById("daily-quote").textContent = quotes[Math.floor(Math.random() * quotes.length)];

// One horizontal bar: label, filled track and count
function barRow(label, count, total, fillClass) {
  const row = el("div", "bar-row");
  const track = el("div", "bar-track");
  const fill = el("div", "bar-fill " + (fillClass || ""));
  fill.style.width = (total ? Math.round((count / total) * 100) : 0) + "%";
  track.appendChild(fill);
  row.append(el("span", "", label), track, el("span", "", count));
  return row;
}

function renderDashboard() {
  const done = tasks.filter(t => t.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  document.getElementById("count-total").textContent = tasks.length;
  document.getElementById("count-done").textContent = done;
  document.getElementById("count-left").textContent = tasks.length - done;
  document.getElementById("count-overdue").textContent = tasks.filter(isOverdue).length;
  document.getElementById("progress-bar").style.width = percent + "%";
  document.getElementById("progress").setAttribute("aria-valuenow", percent);
  document.getElementById("progress-text").textContent = percent + "% complete";

  const priorityBars = document.getElementById("priority-bars");
  priorityBars.replaceChildren();
  ["high", "medium", "low"].forEach(p => priorityBars.appendChild(barRow(p[0].toUpperCase() + p.slice(1), tasks.filter(t => t.priority === p).length, tasks.length, p)));

  const categoryBars = document.getElementById("category-bars");
  categoryBars.replaceChildren();
  ["Study", "Personal", "Assignment"].forEach(c => categoryBars.appendChild(barRow(c, tasks.filter(t => t.category === c).length, tasks.length)));

  // Next five unfinished tasks that have a deadline
  const upcoming = tasks.filter(t => !t.done && t.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const dueList = document.getElementById("due-list");
  dueList.replaceChildren();
  upcoming.forEach(task => {
    const li = el("li", "mini-item" + (isOverdue(task) ? " task overdue" : ""));
    li.dataset.priority = task.priority;
    const main = el("div", "task-main");
    main.append(el("span", "task-text", task.text), taskMeta(task));
    li.append(main, badge(task.priority));
    dueList.appendChild(li);
  });
  document.getElementById("due-empty").hidden = upcoming.length > 0;
  document.getElementById("sample-btn").hidden = tasks.length > 0;

  let sessions = 0;
  try { const saved = JSON.parse(localStorage.getItem("taskboard-focus")); if (saved && saved.date === todayString()) sessions = saved.count; } catch (error) { /* none */ }
  document.getElementById("focus-count").textContent = sessions;
}

document.getElementById("sample-btn").addEventListener("click", function () { addSampleTasks(); renderDashboard(); });
renderDashboard();
