const STORAGE_KEY = "kanban_tasks_v2";
const STATUS_ORDER = ["todo", "in-progress", "done"];
const PRIORITIES = ["Low", "Medium", "High"];

const STATUS_MAP = {
"To Do": "todo",
"In Progress": "in-progress",
"Done": "done"
};

// Default sample tasks (used on first visit)
const defaultTasks = [
{ id: 1, title: "Add Projects Section", priority: "Medium", status: "todo", date: "Dec 17, 2026" },
{ id: 2, title: "Choose Website Fonts And Colors", priority: "Low", status: "todo", date: "Dec 17, 2026" },
{ id: 3, title: "Make The Navbar Responsive", priority: "High", status: "in-progress", date: "Dec 13, 2026" },
{ id: 4, title: "Connect Contact Form", priority: "Medium", status: "in-progress", date: "Dec 13, 2026" },
{ id: 5, title: "Set Up Project Structure", priority: "Low", status: "done", date: "Dec 12, 2026" }
];

// Single source of truth
let tasks = loadTasks();

const form = document.querySelector("#task-form");
const taskInput = document.querySelector("#text1");
const prioritySelect = document.querySelector("#select");
const statusSelect = document.querySelector("#status");
const board = document.querySelector("#maincontainer");

const columnMap = {
"todo": {
list: document.querySelector("#container1"),
counter: document.querySelector("#amount_to_do")
},
"in-progress": {
list: document.querySelector("#container2"),
counter: document.querySelector("#amount_in_progress")
},
"done": {
list: document.querySelector("#container3"),
counter: document.querySelector("#amount_done")
}
};

function loadTasks() {
try {
const saved = localStorage.getItem(STORAGE_KEY);
if (saved !== null) {
const parsed = JSON.parse(saved);
if (Array.isArray(parsed)) return parsed;
}
} catch (err) {
console.warn("Could not read saved tasks:", err);
}
return defaultTasks.map((task) => ({ ...task }));
}

function saveTasks() {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
} catch (err) {
console.warn("Could not save tasks:", err);
}
}

function formatToday() {
return new Date().toLocaleDateString("en-US", {
month: "short",
day: "numeric",
year: "numeric"
});
}

function createCardElement(task, animate) {
const card = document.createElement("div");
card.className = animate ? "subcontainer1 card-pop" : "subcontainer1";
card.draggable = true;
card.dataset.id = task.id;
card.dataset.priority = task.priority;

const level = document.createElement("div");
level.className = "task_level";
level.dataset.id = task.id;
level.title = "Click to change priority";
level.textContent = task.priority;

const title = document.createElement("div");
title.className = "task";
title.dataset.id = task.id;
title.title = "Double-click to edit";
title.textContent = task.title;

const hr = document.createElement("hr");
hr.className = "solid-line";

const date = document.createElement("div");
date.className = "date";
date.textContent = task.date || formatToday();

const control = document.createElement("div");
control.className = "control";

const leftBtn = document.createElement("button");
leftBtn.type = "button";
leftBtn.className = "left";
leftBtn.dataset.id = task.id;
leftBtn.title = "Move left";
leftBtn.textContent = "←";

const rightBtn = document.createElement("button");
rightBtn.type = "button";
rightBtn.className = "right";
rightBtn.dataset.id = task.id;
rightBtn.title = "Move right";
rightBtn.textContent = "→";

const deleteBtn = document.createElement("button");
deleteBtn.type = "button";
deleteBtn.className = "delete";
deleteBtn.dataset.id = task.id;
deleteBtn.title = "Delete task";
deleteBtn.textContent = "Delete";

control.append(leftBtn, rightBtn, deleteBtn);
card.append(level, title, hr, date, control);
return card;
}

// Clear all columns, rebuild from `tasks`, and update counts from data
function render(animateId = null, animateCounts = true) {
const counts = { "todo": 0, "in-progress": 0, "done": 0 };

STATUS_ORDER.forEach((status) => {
columnMap[status].list.innerHTML = "";
});

tasks.forEach((task) => {
const column = columnMap[task.status];
if (!column) return;

counts[task.status]++;
const card = createCardElement(task, task.id === animateId);
column.list.append(card);
});

STATUS_ORDER.forEach((status) => {
const counter = columnMap[status].counter;
const nextCount = String(counts[status]);
if (counter.textContent !== nextCount) {
counter.textContent = nextCount;
if (animateCounts) {
counter.classList.remove("bump");
void counter.offsetWidth;
counter.classList.add("bump");
}
}
});
}

// 1. Add task via form submit
form.addEventListener("submit", (event) => {
event.preventDefault();

const title = taskInput.value.trim();
if (!title) {
taskInput.classList.remove("shake");
void taskInput.offsetWidth;
taskInput.classList.add("shake");
taskInput.focus();
return;
}

const newTask = {
id: Date.now(),
title,
priority: prioritySelect.value,
status: STATUS_MAP[statusSelect.value] || "todo",
date: formatToday()
};

tasks.push(newTask);
saveTasks();
render(newTask.id);

taskInput.value = "";
taskInput.focus();
});

// 2. Single delegated click listener on the board using event.target & data-id
board.addEventListener("click", (event) => {
const target = event.target;
const id = Number(target.dataset.id);
if (!id) return;

const task = tasks.find((t) => t.id === id);
if (!task) return;

// Move left
if (target.classList.contains("left")) {
const idx = STATUS_ORDER.indexOf(task.status);
if (idx > 0) {
task.status = STATUS_ORDER[idx - 1];
saveTasks();
render(task.id);
}
return;
}

// Move right
if (target.classList.contains("right")) {
const idx = STATUS_ORDER.indexOf(task.status);
if (idx < STATUS_ORDER.length - 1) {
task.status = STATUS_ORDER[idx + 1];
saveTasks();
render(task.id);
}
return;
}

// Delete with confirm()
if (target.classList.contains("delete")) {
if (confirm(`Delete "${task.title}"?`)) {
tasks = tasks.filter((t) => t.id !== id);
saveTasks();
render();
}
return;
}

// Cycle priority badge on click
if (target.classList.contains("task_level")) {
const nextIdx = (PRIORITIES.indexOf(task.priority) + 1) % PRIORITIES.length;
task.priority = PRIORITIES[nextIdx];
saveTasks();
render();
}
});

// 3. Double-click task title to edit inline
board.addEventListener("dblclick", (event) => {
const target = event.target;
if (!target.classList.contains("task")) return;

const id = Number(target.dataset.id);
const task = tasks.find((t) => t.id === id);
if (!task) return;

const card = target.closest(".subcontainer1");
card.draggable = false;
target.contentEditable = "true";
target.focus();

const finishEdit = (save) => {
target.contentEditable = "false";
card.draggable = true;
const updated = target.textContent.trim();
if (save && updated && updated !== task.title) {
task.title = updated;
saveTasks();
}
render(null, false);
};

const onKeyDown = (ev) => {
if (ev.key === "Enter") {
ev.preventDefault();
target.blur();
} else if (ev.key === "Escape") {
target.removeEventListener("blur", onBlur);
target.removeEventListener("keydown", onKeyDown);
finishEdit(false);
}
};

const onBlur = () => {
target.removeEventListener("keydown", onKeyDown);
finishEdit(true);
};

target.addEventListener("keydown", onKeyDown);
target.addEventListener("blur", onBlur, { once: true });
});

// 4. Drag-and-drop synced back to `tasks` + render()
let draggedCard = null;

board.addEventListener("dragstart", (event) => {
const card = event.target.closest(".subcontainer1");
if (!card) return;
draggedCard = card;
requestAnimationFrame(() => card.classList.add("dragging"));
});

board.addEventListener("dragend", () => {
if (!draggedCard) return;
draggedCard.classList.remove("dragging");
STATUS_ORDER.forEach((status) => columnMap[status].list.classList.remove("drag-over"));
draggedCard = null;
syncTasksFromDOM();
});

STATUS_ORDER.forEach((status) => {
const list = columnMap[status].list;

list.addEventListener("dragover", (event) => {
event.preventDefault();
if (!draggedCard) return;
list.classList.add("drag-over");

const afterElement = getDragAfterElement(list, event.clientY);
if (!afterElement) {
list.append(draggedCard);
} else {
list.insertBefore(draggedCard, afterElement);
}
});

list.addEventListener("dragleave", (event) => {
if (!list.contains(event.relatedTarget)) {
list.classList.remove("drag-over");
}
});

list.addEventListener("drop", (event) => {
event.preventDefault();
list.classList.remove("drag-over");
});
});

function syncTasksFromDOM() {
const reordered = [];

STATUS_ORDER.forEach((status) => {
columnMap[status].list.querySelectorAll(".subcontainer1").forEach((card) => {
const id = Number(card.dataset.id);
const task = tasks.find((t) => t.id === id);
if (task) {
task.status = status;
reordered.push(task);
}
});
});

if (reordered.length === tasks.length) {
tasks = reordered;
saveTasks();
render();
}
}

function getDragAfterElement(container, y) {
const cards = [...container.querySelectorAll(".subcontainer1:not(.dragging)")];
return cards.reduce(
(closest, child) => {
const box = child.getBoundingClientRect();
const offset = y - box.top - box.height / 2;
return offset < 0 && offset > closest.offset
? { offset, element: child }
: closest;
},
{ offset: Number.NEGATIVE_INFINITY, element: null }
).element;
}

// Initial render
render(null, false);