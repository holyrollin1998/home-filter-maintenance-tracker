
/* ==================================
   HOME FILTER & MAINTENANCE TRACKER
   Application Logic
================================== */

const STORAGE_KEY = "homeMaintenanceItems";

const form = document.getElementById("maintenanceForm");
const itemNameInput = document.getElementById("itemName");
const locationInput = document.getElementById("location");
const installDateInput = document.getElementById("installDate");
const intervalInput = document.getElementById("interval");
const editIdInput = document.getElementById("editId");

const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");
const maintenanceList = document.getElementById("maintenanceList");
const sortOrder = document.getElementById("sortOrder");

let items = loadItems();

// ----------------------------------
// LOAD AND SAVE DATA
// ----------------------------------

function loadItems() {
  try {
    const savedItems = localStorage.getItem(STORAGE_KEY);

    if (savedItems === null) {
      return createSampleItems();
    }

    const parsedItems = JSON.parse(savedItems);

    if (!Array.isArray(parsedItems)) {
      return [];
    }

    return parsedItems;
  } catch (error) {
    console.error("Unable to load saved items:", error);
    return [];
  }
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    alert("Your changes could not be saved in this browser.");
    console.error("Unable to save items:", error);
  }
}

// ----------------------------------
// SAMPLE HOUSEHOLD ITEMS
// ----------------------------------

function createSampleItems() {
  const today = new Date();

  function dateOffset(days) {
    const date = new Date(today);
    date.setDate(date.getDate() + days);
    return formatDate(date);
  }

  return [
    {
      id: "sample-1",
      name: "HVAC Air Filter",
      location: "Hallway Return",
      installDate: dateOffset(-45),
      interval: 90
    },
    {
      id: "sample-2",
      name: "Refrigerator Water Filter",
      location: "Kitchen Refrigerator",
      installDate: dateOffset(-100),
      interval: 90
    },
    {
      id: "sample-3",
      name: "Whole House Water Filter",
      location: "Garage",
      installDate: dateOffset(-30),
      interval: 180
    }
  ];
}

// ----------------------------------
// DATE FUNCTIONS
// ----------------------------------

function parseDate(dateString) {
  const parts = dateString.split("-").map(Number);

  return new Date(
    parts[0],
    parts[1] - 1,
    parts[2]
  );
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addDays(dateString, days) {
  const date = parseDate(dateString);
  date.setDate(date.getDate() + Number(days));

  return formatDate(date);
}

function formatDisplayDate(dateString) {
  return parseDate(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function getToday() {
  return formatDate(new Date());
}

function getDaysUntil(dueDate) {
  const today = parseDate(getToday());
  const due = parseDate(dueDate);

  return Math.round((due - today) / 86400000);
}

// ----------------------------------
// MAINTENANCE STATUS
// ----------------------------------

function getStatus(item) {
  const dueDate = addDays(item.installDate, item.interval);
  const daysRemaining = getDaysUntil(dueDate);

  if (daysRemaining < 0) {
    return {
      label: "Overdue",
      className: "status-overdue",
      priority: 0
    };
  }

  if (daysRemaining <= 14) {
    return {
      label: "Due Soon",
      className: "status-soon",
      priority: 1
    };
  }

  return {
    label: "Up to Date",
    className: "status-current",
    priority: 2
  };
}

// ----------------------------------
// DASHBOARD SUMMARY
// ----------------------------------

function updateDashboard() {
  let overdueCount = 0;
  let dueSoonCount = 0;

  items.forEach(item => {
    const status = getStatus(item);

    if (status.priority === 0) {
      overdueCount++;
    } else if (status.priority === 1) {
      dueSoonCount++;
    }
  });

  document.getElementById("totalItems").textContent = items.length;
  document.getElementById("dueSoon").textContent = dueSoonCount;
  document.getElementById("overdue").textContent = overdueCount;
}

// ----------------------------------
// DISPLAY MAINTENANCE ITEMS
// ----------------------------------

function renderItems() {
  updateDashboard();

  if (items.length === 0) {
    maintenanceList.innerHTML =
      '<p class="empty-message">No maintenance items yet. Add your first item above.</p>';
    return;
  }

  const sortedItems = [...items];

  if (sortOrder.value === "date") {
    sortedItems.sort((a, b) => {
      const dateA = addDays(a.installDate, a.interval);
      const dateB = addDays(b.installDate, b.interval);

      return dateA.localeCompare(dateB);
    });
  }

  if (sortOrder.value === "name") {
    sortedItems.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (sortOrder.value === "status") {
    sortedItems.sort((a, b) => {
      return getStatus(a).priority - getStatus(b).priority;
    });
  }

  maintenanceList.innerHTML = "";

  sortedItems.forEach(item => {
    const dueDate = addDays(item.installDate, item.interval);
    const status = getStatus(item);

    const card = document.createElement("article");
    card.className = "maintenance-item";

    const details = document.createElement("div");
    details.className = "item-details";

    const name = document.createElement("h3");
    name.textContent = item.name;

    const location = document.createElement("p");
    location.textContent = item.location;

    const date = document.createElement("p");
    date.className = "item-date";
    date.textContent = "Next replacement: " + formatDisplayDate(dueDate);

    const interval = document.createElement("p");
    interval.textContent = "Replacement every " + item.interval + " days";

    const statusLabel = document.createElement("span");
    statusLabel.className = "item-status " + status.className;
    statusLabel.textContent = status.label;

    details.append(name, location, date, interval, statusLabel);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const replaceButton = document.createElement("button");
    replaceButton.className = "replace-button";
    replaceButton.textContent = "Mark Replaced";
    replaceButton.addEventListener("click", () => markReplaced(item.id));

    const editButton = document.createElement("button");
    editButton.className = "edit-button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editItem(item.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteItem(item.id));

    actions.append(replaceButton, editButton, deleteButton);
    card.append(details, actions);

    maintenanceList.appendChild(card);
  });
}

// ----------------------------------
// ADD OR UPDATE ITEM
// ----------------------------------

form.addEventListener("submit", function(event) {
  event.preventDefault();

  const name = itemNameInput.value.trim();
  const location = locationInput.value.trim();
  const installDate = installDateInput.value;
  const interval = Number(intervalInput.value);

  if (!name || !location || !installDate || !interval) {
    alert("Please complete all fields.");
    return;
  }

  if (interval < 1 || !Number.isInteger(interval)) {
    alert("Replacement interval must be a whole number greater than zero.");
    return;
  }

  if (installDate > getToday()) {
    alert("The replacement date cannot be in the future.");
    return;
  }

  if (editIdInput.value) {
    const existingItem = items.find(item => item.id === editIdInput.value);

    if (existingItem) {
      existingItem.name = name;
      existingItem.location = location;
      existingItem.installDate = installDate;
      existingItem.interval = interval;
    }
  } else {
    items.push({
      id: createId(),
      name,
      location,
      installDate,
      interval
    });
  }

  saveItems();
  resetForm();
  renderItems();
});

// ----------------------------------
// CREATE UNIQUE ID
// ----------------------------------

function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  return Date.now().toString() + Math.random().toString(16).slice(2);
}

// ----------------------------------
// EDIT ITEM
// ----------------------------------

function editItem(id) {
  const item = items.find(entry => entry.id === id);

  if (!item) return;

  editIdInput.value = item.id;
  itemNameInput.value = item.name;
  locationInput.value = item.location;
  installDateInput.value = item.installDate;
  intervalInput.value = item.interval;

  submitButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;

  document.getElementById("itemName").focus();
}

// ----------------------------------
// DELETE ITEM
// ----------------------------------

function deleteItem(id) {
  const item = items.find(entry => entry.id === id);

  if (!item) return;

  const confirmed = confirm(
    "Are you sure you want to delete " + item.name + "?"
  );

  if (!confirmed) return;

  items = items.filter(entry => entry.id !== id);

  saveItems();
  renderItems();
}

// ----------------------------------
// MARK ITEM AS REPLACED
// ----------------------------------

function markReplaced(id) {
  const item = items.find(entry => entry.id === id);

  if (!item) return;

  const confirmed = confirm(
    "Mark " + item.name + " as replaced today?"
  );

  if (!confirmed) return;

  item.installDate = getToday();

  saveItems();
  renderItems();
}

// ----------------------------------
// RESET FORM
// ----------------------------------

function resetForm() {
  form.reset();

  editIdInput.value = "";
  submitButton.textContent = "Add Item";
  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetForm);

// ----------------------------------
// SORTING
// ----------------------------------

sortOrder.addEventListener("change", renderItems);

// ----------------------------------
// INITIALIZE APPLICATION
// ----------------------------------

renderItems();
