// ===== Notes page: sticky notes you can drag anywhere on the board =====
const noteKey = "taskboard-notes";
const board = document.getElementById("note-board");
const colors = ["yellow", "pink", "blue", "green"];
let notes = loadNotes();
let chosenColor = "yellow";
let topZ = notes.reduce((max, n) => Math.max(max, n.z || 1), 1);   // highest stacking order so far
let drag = null;
let boardWidth = 0;

function loadNotes() {
  try { const saved = JSON.parse(localStorage.getItem(noteKey)); return Array.isArray(saved) ? saved : []; } catch (error) { return []; }
}
function saveNotes() { try { localStorage.setItem(noteKey, JSON.stringify(notes)); } catch (error) { /* storage unavailable */ } }
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function noteSize() { return board.clientWidth < 520 ? 150 : 190; }

// Keep a note inside the board and move it there
function place(noteEl, note) {
  const size = noteSize();
  note.x = clamp(note.x, 0, Math.max(0, board.clientWidth - size));
  note.y = clamp(note.y, 0, Math.max(0, board.clientHeight - size));
  noteEl.style.left = note.x + "px";
  noteEl.style.top = note.y + "px";
}

function createNoteElement(note) {
  const div = el("div", "note " + note.color);
  div.dataset.id = note.id;
  div.style.zIndex = note.z;
  const top = el("div", "note-top");
  const colorBtn = el("button", "note-color"); colorBtn.type = "button"; colorBtn.dataset.action = "color"; colorBtn.setAttribute("aria-label", "Change colour"); colorBtn.innerHTML = "&#9679;";
  const del = el("button", "note-delete"); del.type = "button"; del.dataset.action = "delete"; del.setAttribute("aria-label", "Delete note"); del.innerHTML = "&times;";
  top.append(el("span", "grip", "Drag"), colorBtn, del);
  const text = el("textarea", "note-text");
  text.value = note.text; text.maxLength = 200; text.placeholder = "Write a note..."; text.setAttribute("aria-label", "Note text");
  // Keep taps inside the text area for the mobile keyboard, not note dragging.
  text.addEventListener("pointerdown", event => event.stopPropagation());
  div.append(top, text);
  place(div, note);
  return div;
}

function render() {
  board.style.setProperty("--note", noteSize() + "px");
  board.replaceChildren();
  notes.forEach(note => board.appendChild(createNoteElement(note)));
  document.getElementById("note-count").textContent = notes.length;
  document.getElementById("board-hint").hidden = notes.length > 0;
  boardWidth = board.clientWidth;
}

// ----- Add, colour, delete, clear -----
document.getElementById("add-note").addEventListener("click", () => {
  const offset = (notes.length % 6) * 28;
  const note = { id: String(Date.now() + Math.random()), text: "", color: chosenColor, x: 20 + offset + Math.random() * 20, y: 20 + offset + Math.random() * 20, z: ++topZ };
  notes.push(note); saveNotes(); render();
  board.querySelector('[data-id="' + note.id + '"] textarea').focus();
});
document.querySelectorAll(".swatch").forEach(button => button.addEventListener("click", () => {
  chosenColor = button.dataset.color;
  document.querySelectorAll(".swatch").forEach(b => b.setAttribute("aria-pressed", b === button));
}));
document.getElementById("clear-notes").addEventListener("click", () => {
  if (notes.length && confirm("Delete all sticky notes?")) { notes = []; saveNotes(); render(); }
});
board.addEventListener("click", event => {
  const action = event.target.dataset.action; if (!action) return;
  const noteEl = event.target.closest(".note");
  const note = notes.find(n => n.id === noteEl.dataset.id);
  if (action === "delete") { notes = notes.filter(n => n !== note); saveNotes(); render(); }
  if (action === "color") {
    note.color = colors[(colors.indexOf(note.color) + 1) % colors.length];
    noteEl.className = "note " + note.color; saveNotes();
  }
});
board.addEventListener("input", event => {            // save text while typing
  if (!event.target.classList.contains("note-text")) return;
  const note = notes.find(n => n.id === event.target.closest(".note").dataset.id);
  note.text = event.target.value; saveNotes();
});

// ----- Dragging (pointer events work with mouse, pen and touch) -----
board.addEventListener("pointerdown", event => {
  if (event.target.closest("textarea, input, select, button")) return;
  const noteEl = event.target.closest(".note"); if (!noteEl) return;
  const note = notes.find(n => n.id === noteEl.dataset.id);
  note.z = ++topZ; noteEl.style.zIndex = note.z;      // bring to the front
  const top = event.target.closest(".note-top");
  if (!top || event.target.closest("button")) return;  // only the top bar drags
  const rect = board.getBoundingClientRect();
  drag = { note, noteEl, dx: event.clientX - rect.left - note.x, dy: event.clientY - rect.top - note.y };
  noteEl.classList.add("dragging");
  top.setPointerCapture(event.pointerId);
});
board.addEventListener("pointermove", event => {
  if (!drag) return;
  const rect = board.getBoundingClientRect();
  drag.note.x = event.clientX - rect.left - drag.dx;
  drag.note.y = event.clientY - rect.top - drag.dy;
  place(drag.noteEl, drag.note);
});
function endDrag() {
  if (!drag) return;
  drag.noteEl.classList.remove("dragging"); drag = null; saveNotes();
}
board.addEventListener("pointerup", endDrag);
board.addEventListener("pointercancel", endDrag);
window.addEventListener("resize", () => {
  // Opening a phone keyboard changes viewport height and fires resize.
  // Do not redraw then, because rebuilding the textarea removes its focus.
  if (board.clientWidth === boardWidth) return;
  render(); saveNotes();
});
render();
