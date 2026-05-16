const STORAGE_KEY = "mobileTodoTasks";
const THEME_KEY = "mobileTodoTheme";

const taskDialog = document.querySelector("#taskDialog");
const taskForm = document.querySelector("#taskForm");
const formTitle = document.querySelector("#formTitle");
const taskTitle = document.querySelector("#taskTitle");
const taskDetails = document.querySelector("#taskDetails");
const taskStartDate = document.querySelector("#taskStartDate");
const taskDueDate = document.querySelector("#taskDueDate");
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const listTitle = document.querySelector("#listTitle");
const taskTotal = document.querySelector("#taskTotal");
const filterButtons = document.querySelectorAll("[data-filter]");
const pendingCount = document.querySelector("#pendingCount");
const currentCount = document.querySelector("#currentCount");
const delayCount = document.querySelector("#delayCount");
const completedCount = document.querySelector("#completedCount");
const appViews = document.querySelectorAll("[data-view-panel]");
const navButtons = document.querySelectorAll("[data-view]");
const navAddTask = document.querySelector("#navAddTask");
const calendarGrid = document.querySelector("#calendarGrid");
const calendarList = document.querySelector("#calendarList");
const calendarEmpty = document.querySelector("#calendarEmpty");
const calendarTotal = document.querySelector("#calendarTotal");
const calendarMonthLabel = document.querySelector("#calendarMonthLabel");
const prevMonthButton = document.querySelector("#prevMonthButton");
const nextMonthButton = document.querySelector("#nextMonthButton");
const selectedDateLabel = document.querySelector("#selectedDateLabel");
const selectedDateTotal = document.querySelector("#selectedDateTotal");
const darkModeButton = document.querySelector("#darkModeButton");
const darkModeStatus = document.querySelector("#darkModeStatus");
const clearCompletedButton = document.querySelector("#clearCompletedButton");
const clearAllButton = document.querySelector("#clearAllButton");

let tasks = loadTasks();
let activeFilter = "all";
let editingTaskId = null;
let visibleCalendarDate = getDateOnly(new Date());
let selectedCalendarDate = getDateOnly(new Date());

applySavedTheme();
renderTasks();

navAddTask.addEventListener("click", () => openForm());

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showView(button.dataset.view);
  });
});

prevMonthButton.addEventListener("click", () => {
  visibleCalendarDate = new Date(visibleCalendarDate.getFullYear(), visibleCalendarDate.getMonth() - 1, 1);
  selectedCalendarDate = new Date(visibleCalendarDate);
  renderCalendar();
});

nextMonthButton.addEventListener("click", () => {
  visibleCalendarDate = new Date(visibleCalendarDate.getFullYear(), visibleCalendarDate.getMonth() + 1, 1);
  selectedCalendarDate = new Date(visibleCalendarDate);
  renderCalendar();
});

calendarGrid.addEventListener("click", (event) => {
  const dayButton = event.target.closest("[data-calendar-date]");
  if (!dayButton) {
    return;
  }

  selectedCalendarDate = parseDateValue(dayButton.dataset.calendarDate);
  visibleCalendarDate = new Date(selectedCalendarDate.getFullYear(), selectedCalendarDate.getMonth(), 1);
  renderCalendar();
});

document.querySelector("#closeTaskForm").addEventListener("click", () => {
  closeForm();
});

taskDialog.addEventListener("click", (event) => {
  if (event.target === taskDialog) {
    closeForm();
  }
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskTitle.value.trim();
  if (!title) {
    taskTitle.focus();
    return;
  }

  if (editingTaskId) {
    tasks = tasks.map((task) => {
      if (task.id !== editingTaskId) {
        return task;
      }

      return {
        ...task,
        title,
        details: taskDetails.value.trim(),
        startDate: taskStartDate.value,
        dueDate: taskDueDate.value,
        updatedAt: new Date().toISOString(),
      };
    });
  } else {
    tasks.unshift({
      id: createTaskId(),
      title,
      details: taskDetails.value.trim(),
      startDate: taskStartDate.value,
      dueDate: taskDueDate.value,
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  saveTasks();
  renderTasks();
  closeForm();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle("active", item === button));
    renderTasks();
  });
});

clearCompletedButton.addEventListener("click", () => {
  const completedTasks = countCompletedTasks();
  if (!completedTasks) {
    return;
  }

  const shouldClear = confirm(`Clear ${completedTasks} completed task${completedTasks === 1 ? "" : "s"}?`);
  if (!shouldClear) {
    return;
  }

  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

darkModeButton.addEventListener("click", () => {
  const isDarkMode = document.body.classList.toggle("dark-mode");
  localStorage.setItem(THEME_KEY, isDarkMode ? "dark" : "light");
  updateDarkModeButton();
});

clearAllButton.addEventListener("click", () => {
  if (!tasks.length) {
    return;
  }

  const shouldClear = confirm("Clear all saved tasks?");
  if (!shouldClear) {
    return;
  }

  tasks = [];
  saveTasks();
  renderTasks();
});

taskList.addEventListener("click", (event) => {
  const checkbox = event.target.closest(".task-check");
  if (checkbox) {
    toggleCompleted(checkbox.closest(".task-card").dataset.id, checkbox.checked);
    return;
  }

  const button = event.target.closest("button");
  if (!button) {
    return;
  }

  const taskId = button.closest(".task-card").dataset.id;

  if (button.dataset.action === "edit") {
    const task = tasks.find((item) => item.id === taskId);
    openForm(task);
    return;
  }

  if (button.dataset.action === "delete") {
    deleteTask(taskId);
  }
});

function openForm(task = null) {
  editingTaskId = task?.id || null;
  formTitle.textContent = task ? "Edit task" : "Add task";
  taskTitle.value = task?.title || "";
  taskDetails.value = task?.details || "";
  taskStartDate.value = task?.startDate || todayDateValue();
  taskDueDate.value = task?.dueDate || "";
  taskDialog.showModal();
  taskTitle.focus();
}

function closeForm() {
  taskDialog.close();
  taskForm.reset();
  editingTaskId = null;
}

function deleteTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  const shouldDelete = confirm(`Delete "${task.title}"?`);
  if (!shouldDelete) {
    return;
  }

  tasks = tasks.filter((item) => item.id !== taskId);
  saveTasks();
  renderTasks();
}

function toggleCompleted(taskId, isCompleted) {
  tasks = tasks.map((task) => {
    if (task.id !== taskId) {
      return task;
    }

    return {
      ...task,
      completed: isCompleted,
      updatedAt: new Date().toISOString(),
    };
  });

  saveTasks();
  renderTasks();
}

function renderTasks() {
  tasks = tasks.map((task) => ({
    ...task,
    status: calculateTaskStatus(task),
    completed: Boolean(task.completed),
  }));
  saveTasks();

  const visibleTasks = getVisibleTasks();

  taskList.innerHTML = "";
  visibleTasks.forEach((task) => {
    taskList.appendChild(createTaskCard(task));
  });

  emptyState.style.display = visibleTasks.length ? "none" : "block";
  listTitle.textContent = getFilterTitle();
  taskTotal.textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;
  updateCounts();
  renderCalendar();
  renderSettings();
}

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = `task-card ${task.status}${task.completed ? " completed" : ""}`;
  card.dataset.id = task.id;

  const dueDate = task.dueDate ? formatDate(task.dueDate) : "No due date";
  const startDate = task.startDate ? formatDate(task.startDate) : "No start date";

  card.innerHTML = `
    <div class="task-top">
      <input class="task-check" type="checkbox" aria-label="Mark task completed" ${task.completed ? "checked" : ""}>
      <div>
        <h3 class="task-title"></h3>
        <p class="task-details"></p>
      </div>
      <span class="status-pill ${getTaskBadgeClass(task)}">${getTaskBadgeText(task)}</span>
    </div>
    <p class="task-meta">Start: ${startDate} | Due: ${dueDate}</p>
    <div class="task-controls">
      <button class="task-action" type="button" data-action="edit">Edit</button>
      <button class="task-action delete" type="button" data-action="delete" aria-label="Delete task">x</button>
    </div>
  `;

  card.querySelector(".task-title").textContent = task.title;
  card.querySelector(".task-details").textContent = task.details || "No extra details";

  return card;
}

function getFilterTitle() {
  const titles = {
    all: "All tasks",
    pending: "Pending tasks",
    current: "Current tasks",
    delay: "Delayed tasks",
    completed: "Completed tasks",
  };

  return titles[activeFilter];
}

function updateCounts() {
  pendingCount.textContent = countByStatus("pending");
  currentCount.textContent = countByStatus("current");
  delayCount.textContent = countByStatus("delay");
  completedCount.textContent = countCompletedTasks();
}

function countByStatus(status) {
  return tasks.filter((task) => !task.completed && task.status === status).length;
}

function countCompletedTasks() {
  return tasks.filter((task) => task.completed).length;
}

function getVisibleTasks() {
  if (activeFilter === "all") {
    return tasks;
  }

  if (activeFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }

  return tasks.filter((task) => !task.completed && task.status === activeFilter);
}

function getTaskBadgeClass(task) {
  return task.completed ? "completed" : task.status;
}

function getTaskBadgeText(task) {
  return task.completed ? "completed" : task.status;
}

function showView(viewName) {
  appViews.forEach((view) => {
    view.classList.toggle("active", view.dataset.viewPanel === viewName);
  });

  navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  if (viewName === "calendar") {
    renderCalendar();
  }

  if (viewName === "settings") {
    renderSettings();
  }
}

function renderCalendar() {
  const monthTasks = getTasksForMonth(visibleCalendarDate);
  const selectedDateValue = toDateValue(selectedCalendarDate);
  const selectedTasks = getTasksForDate(selectedDateValue);

  calendarMonthLabel.textContent = visibleCalendarDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  calendarGrid.innerHTML = "";
  createCalendarDays(visibleCalendarDate).forEach((day) => {
    calendarGrid.appendChild(createCalendarDayButton(day));
  });

  calendarList.innerHTML = "";
  selectedTasks.forEach((task) => {
    calendarList.appendChild(createCalendarItem(task, selectedDateValue));
  });

  calendarEmpty.style.display = selectedTasks.length ? "none" : "block";
  calendarTotal.textContent = `${monthTasks.length} ${monthTasks.length === 1 ? "task" : "tasks"} this month`;
  selectedDateLabel.textContent = selectedCalendarDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  selectedDateTotal.textContent = `${selectedTasks.length} ${selectedTasks.length === 1 ? "task" : "tasks"}`;
}

function createCalendarDays(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDate = new Date(year, month, 1 - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);
    return date;
  });
}

function createCalendarDayButton(date) {
  const dateValue = toDateValue(date);
  const dayTasks = getTasksForDate(dateValue);
  const isCurrentMonth = date.getMonth() === visibleCalendarDate.getMonth();
  const isSelected = dateValue === toDateValue(selectedCalendarDate);
  const isToday = dateValue === todayDateValue();
  const button = document.createElement("button");

  button.className = "calendar-day";
  button.type = "button";
  button.dataset.calendarDate = dateValue;
  button.classList.toggle("muted", !isCurrentMonth);
  button.classList.toggle("selected", isSelected);
  button.classList.toggle("today", isToday);
  button.innerHTML = `
    <span class="calendar-day-number">${date.getDate()}</span>
    <span class="calendar-day-dots" aria-hidden="true"></span>
  `;

  const dots = button.querySelector(".calendar-day-dots");
  dayTasks.slice(0, 3).forEach((task) => {
    const dot = document.createElement("span");
    dot.className = getTaskBadgeClass(task);
    dots.appendChild(dot);
  });

  if (dayTasks.length > 3) {
    const moreDot = document.createElement("span");
    moreDot.className = "more";
    dots.appendChild(moreDot);
  }

  return button;
}

function createCalendarItem(task, selectedDateValue) {
  const item = document.createElement("article");
  item.className = `calendar-item ${getTaskBadgeClass(task)}`;

  const startDate = task.startDate ? formatDate(task.startDate) : "No start";
  const dueDate = task.dueDate ? formatDate(task.dueDate) : "No due";
  const dateType = task.dueDate === selectedDateValue ? "Due" : "Start";

  item.innerHTML = `
    <div>
      <p class="calendar-date">${dateType} date</p>
      <h3 class="calendar-title"></h3>
      <p class="task-meta">Start: ${startDate} | Due: ${dueDate}</p>
    </div>
    <span class="status-pill ${getTaskBadgeClass(task)}">${getTaskBadgeText(task)}</span>
  `;

  item.querySelector(".calendar-title").textContent = task.title;

  return item;
}

function getTasksForMonth(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  return tasks.filter((task) => {
    return [task.startDate, task.dueDate].some((dateValue) => {
      if (!dateValue) {
        return false;
      }

      const date = parseDateValue(dateValue);
      return date.getFullYear() === year && date.getMonth() === month;
    });
  });
}

function getTasksForDate(dateValue) {
  return tasks.filter((task) => task.startDate === dateValue || task.dueDate === dateValue);
}

function renderSettings() {
  updateDarkModeButton();
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  document.body.classList.toggle("dark-mode", savedTheme === "dark");
  updateDarkModeButton();
}

function updateDarkModeButton() {
  const isDarkMode = document.body.classList.contains("dark-mode");
  darkModeStatus.textContent = isDarkMode ? "On" : "Off";
  darkModeButton.classList.toggle("is-on", isDarkMode);
  darkModeButton.setAttribute("aria-pressed", String(isDarkMode));
}

function calculateTaskStatus(task) {
  const today = getDateOnly(new Date());
  const startDate = task.startDate ? getDateOnly(new Date(`${task.startDate}T00:00:00`)) : null;
  const dueDate = task.dueDate ? getDateOnly(new Date(`${task.dueDate}T00:00:00`)) : null;

  if (dueDate && dueDate < today) {
    return "delay";
  }

  if (startDate && startDate > today) {
    return "pending";
  }

  return "current";
}

function getDateOnly(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateValue(dateValue) {
  return getDateOnly(new Date(`${dateValue}T00:00:00`));
}

function toDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayDateValue() {
  return toDateValue(new Date());
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createTaskId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (!savedTasks) {
    return [];
  }

  try {
    const parsedTasks = JSON.parse(savedTasks);
    return Array.isArray(parsedTasks) ? parsedTasks : [];
  } catch {
    return [];
  }
}

function formatDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
