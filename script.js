// ============================================
// TaskFlow - Kanban Board
// ============================================

// Get HTML elements
const addTaskButton = document.getElementById("add-task-btn");
const messageElement = document.getElementById("message");

const taskLists = {
    todo: document.getElementById("todo-list"),
    doing: document.getElementById("doing-list"),
    done: document.getElementById("done-list")
};

const taskCounts = {
    todo: document.getElementById("todo-count"),
    doing: document.getElementById("doing-count"),
    done: document.getElementById("done-count")
};

// Local storage key
const STORAGE_KEY = "taskflow-kanban-tasks";

// Store all tasks
let tasks = [];
let draggedTaskId = null;

// ============================================
// Load tasks from localStorage
// ============================================

function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (savedTasks) {
            const parsedTasks = JSON.parse(savedTasks);

            if (!Array.isArray(parsedTasks)) {
                throw new Error("Invalid saved task data.");
            }

            tasks = parsedTasks.filter(task =>
                task &&
                typeof task.id === "string" &&
                typeof task.title === "string" &&
                typeof task.description === "string" &&
                ["todo", "doing", "done"].includes(task.status)
            );
        }
    } catch (error) {
        tasks = [];
        showMessage("Saved tasks could not be loaded.");
    }

    renderTasks();
}

// ============================================
// Save tasks to localStorage
// ============================================

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        return true;
    } catch (error) {
        showMessage("Unable to save tasks in this browser.");
        return false;
    }
}

// ============================================
// Display messages
// ============================================

function showMessage(message) {
    messageElement.textContent = message;

    if (message) {
        setTimeout(() => {
            if (messageElement.textContent === message) {
                messageElement.textContent = "";
            }
        }, 3000);
    }
}

// ============================================
// Add a new task
// ============================================

function addTask() {
    const title = prompt("Enter your task title:");

    if (title === null) {
        return;
    }

    if (title.trim() === "") {
        showMessage("Please enter a task title.");
        return;
    }

    const description = prompt("Enter a short task description:");

    if (description === null) {
        return;
    }

    const newTask = {
        id: crypto.randomUUID(),
        title: title.trim(),
        description: description.trim(),
        status: "todo"
    };

    tasks.push(newTask);

    saveTasks();
    renderTasks();

    showMessage("Task added successfully!");
}

// ============================================
// Create a task card
// ============================================

function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "task-card";
    card.draggable = true;
    card.dataset.taskId = task.id;

    // Task title
    const title = document.createElement("h3");
    title.textContent = task.title;

    // Task description
    const description = document.createElement("p");
    description.textContent =
        task.description || "No description provided.";

    // Task actions
    const actions = document.createElement("div");
    actions.className = "task-actions";

    // Delete button
    const deleteButton = document.createElement("button");

    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.type = "button";
    deleteButton.setAttribute(
        "aria-label",
        `Delete task: ${task.title}`
    );

    deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
    });

    actions.appendChild(deleteButton);

    card.appendChild(title);
    card.appendChild(description);
    card.appendChild(actions);

    // Start dragging
    card.addEventListener("dragstart", event => {
        draggedTaskId = task.id;

        card.classList.add("dragging");

        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
    });

    // Finish dragging
    card.addEventListener("dragend", () => {
        card.classList.remove("dragging");

        document.querySelectorAll(".task-list").forEach(list => {
            list.classList.remove("drag-over");
        });

        draggedTaskId = null;
    });

    return card;
}

// ============================================
// Render tasks in their columns
// ============================================

function renderTasks() {
    // Clear existing cards
    Object.values(taskLists).forEach(list => {
        list.replaceChildren();
    });

    // Display tasks in the correct columns
    tasks.forEach(task => {
        const card = createTaskCard(task);

        taskLists[task.status].appendChild(card);
    });

    // Update task counts
    taskCounts.todo.textContent =
        tasks.filter(task => task.status === "todo").length;

    taskCounts.doing.textContent =
        tasks.filter(task => task.status === "doing").length;

    taskCounts.done.textContent =
        tasks.filter(task => task.status === "done").length;
}

// ============================================
// Delete a task
// ============================================

function deleteTask(taskId) {
    const task = tasks.find(task => task.id === taskId);

    if (!task) {
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) {
        return;
    }

    tasks = tasks.filter(task => task.id !== taskId);

    saveTasks();
    renderTasks();

    showMessage("Task deleted successfully!");
}

// ============================================
// Enable drag and drop
// ============================================

Object.entries(taskLists).forEach(([status, list]) => {

    // Allow cards to be dropped into this column
    list.addEventListener("dragover", event => {
        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

        list.classList.add("drag-over");
    });

    // Remove highlight when leaving the column
    list.addEventListener("dragleave", event => {
        if (!list.contains(event.relatedTarget)) {
            list.classList.remove("drag-over");
        }
    });

    // Handle dropped tasks
    list.addEventListener("drop", event => {
        event.preventDefault();

        list.classList.remove("drag-over");

        const taskId =
            event.dataTransfer.getData("text/plain") ||
            draggedTaskId;

        if (!taskId) {
            return;
        }

        const task = tasks.find(task => task.id === taskId);

        if (!task || task.status === status) {
            return;
        }

        // Change the task's status
        task.status = status;

        saveTasks();
        renderTasks();

        const columnNames = {
            todo: "To-Do",
            doing: "Doing",
            done: "Done"
        };

        showMessage(
            `Task moved to ${columnNames[status]}!`
        );
    });
});

// ============================================
// Add task button
// ============================================

addTaskButton.addEventListener("click", addTask);

// ============================================
// Start the application
// ============================================

loadTasks();