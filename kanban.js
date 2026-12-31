const STORAGE_KEY = "kanban_tasks"; 
const SAMPLE_API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";
const STATUS_ORDER = ["todo", "in-progress", "done"];
const PRIORITIES = ["Low", "Medium", "High"];

const ENGLISH_TITLES = [
    "Design landing page hero section",
    "Build responsive navigation bar",
    "Add dark mode toggle",
    "Set up project repository",
    "Test layout on mobile devices"
];

const STATUS_MAP = {
    "To Do": "todo",
    "In Progress": "in-progress",
    "Done": "done"
};

let tasks = loadTasks();
let searchQuery = "";

const form = document.querySelector("#task-form");
const taskInput = document.querySelector("#text1");
const prioritySelect = document.querySelector("#select");
const statusSelect = document.querySelector("#status");
const board = document.querySelector("#maincontainer");
const searchInput = document.querySelector("#search-input");
const importBtn = document.querySelector("#import-btn");
const importMessage = document.querySelector("#import-message");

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
        if (!saved) return [];
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        console.warn("Could not load saved tasks:", err);
        return [];
    }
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

function showMessage(text, type) {
    importMessage.textContent = text;
    importMessage.className = type || "";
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

function render(animateId = null, animateCounts = true) {
    const counts = { "todo": 0, "in-progress": 0, "done": 0 };

    STATUS_ORDER.forEach((status) => {
        columnMap[status].list.innerHTML = "";
    });

    const visibleTasks = searchQuery
        ? tasks.filter((task) => task.title.toLowerCase().includes(searchQuery))
        : tasks;

    visibleTasks.forEach((task) => {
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

async function importSampleTasks() {
    importBtn.disabled = true;
    importBtn.textContent = "Importing...";
    showMessage("", "");

    try {
        const response = await fetch(SAMPLE_API_URL);
        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }

        const data = await response.json();
        const baseId = Date.now();
        const today = formatToday();

        const importedTasks = data.map((item, index) => ({
            id: baseId + index,
            title: ENGLISH_TITLES[index] || item.title,
            priority: item.completed ? "Low" : "Medium",
            status: item.completed ? "done" : "todo",
            date: today
        }));

        tasks.push(...importedTasks);
        saveTasks();
        render();
        showMessage(`Imported ${importedTasks.length} sample tasks.`, "success");
    } catch (err) {
        console.error("Failed to import sample tasks:", err);
        showMessage("Could not import sample tasks. Please check your internet connection and try again.", "error");
    } finally {
        importBtn.disabled = false;
        importBtn.textContent = "Import sample tasks";
    }
}

importBtn.addEventListener("click", importSampleTasks);

searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    render(null, false);
});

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

board.addEventListener("click", (event) => {
    const target = event.target;
    const id = Number(target.dataset.id);
    if (!id) return;

    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    if (target.classList.contains("left")) {
        const idx = STATUS_ORDER.indexOf(task.status);
        if (idx > 0) {
            task.status = STATUS_ORDER[idx - 1];
            saveTasks();
            render(task.id);
        }
        return;
    }

    if (target.classList.contains("right")) {
        const idx = STATUS_ORDER.indexOf(task.status);
        if (idx < STATUS_ORDER.length - 1) {
            task.status = STATUS_ORDER[idx + 1];
            saveTasks();
            render(task.id);
        }
        return;
    }

    if (target.classList.contains("delete")) {
        if (confirm(`Delete "${task.title}"?`)) {
            tasks = tasks.filter((t) => t.id !== id);
            saveTasks();
            render();
        }
        return;
    }

    if (target.classList.contains("task_level")) {
        const nextIdx = (PRIORITIES.indexOf(task.priority) + 1) % PRIORITIES.length;
        task.priority = PRIORITIES[nextIdx];
        saveTasks();
        render();
    }
});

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

let draggedCard = null;
let draggedId = null;

board.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".subcontainer1");
    if (!card) return;
    draggedCard = card;
    draggedId = Number(card.dataset.id);
    requestAnimationFrame(() => card.classList.add("dragging"));
});

board.addEventListener("dragend", () => {
    if (!draggedCard) return;
    const droppedColumn = draggedCard.parentElement?.dataset.status;
    draggedCard.classList.remove("dragging");
    STATUS_ORDER.forEach((status) => columnMap[status].list.classList.remove("drag-over"));
    syncTasksFromDOM(draggedId, droppedColumn);
    draggedCard = null;
    draggedId = null;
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

function syncTasksFromDOM(movedId, newStatus) {
    if (searchQuery) {
        const task = tasks.find((t) => t.id === movedId);
        if (task && newStatus && STATUS_ORDER.includes(newStatus)) {
            task.status = newStatus;
            saveTasks();
            render(null, false);
        }
        return;
    }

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

render(null, false);
