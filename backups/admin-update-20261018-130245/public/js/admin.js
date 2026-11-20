const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout",
  queue: "/api/queue",
  allStatuses: "/api/queue/all-statuses",
  patients: "/api/admin/patients"
};

const messageBox = document.getElementById("dashboard-message");
const queueTable = document.getElementById("admin-queue-table");

function showMessage(message, type = "error") {
  messageBox.textContent = message;
  messageBox.className = `auth-message ${type}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }

  return result;
}

function redirectToLogin() {
  window.location.replace("/index.html");
}

async function verifyAdmin() {
  try {
    const result = await apiRequest(API.me);

    if (result.data.role !== "Admin") {
      window.location.replace(
        result.data.role === "Staff"
          ? "/staff.html"
          : "/patient.html"
      );
      return false;
    }

    document.getElementById("admin-name").textContent =
      result.data.fullName || "Administrator";

    return true;
  } catch (error) {
    redirectToLogin();
    return false;
  }
}

function getPriority(priority) {
  const priorities = {
    1: { label: "Emergency", className: "priority-emergency" },
    2: { label: "Senior Citizen", className: "priority-senior" },
    3: { label: "PWD", className: "priority-pwd" },
    4: { label: "Regular", className: "priority-regular" }
  };

  return priorities[priority] || priorities[4];
}

async function loadQueue() {
  queueTable.innerHTML = `
    <tr>
      <td colspan="4" class="empty-state">Loading queue...</td>
    </tr>
  `;

  try {
    const result = await apiRequest(API.queue);
    const patients = result.data || [];

    document.getElementById("waiting-count").textContent =
      patients.length;

    if (patients.length === 0) {
      queueTable.innerHTML = `
        <tr>
          <td colspan="4" class="empty-state">
            No patients are currently waiting.
          </td>
        </tr>
      `;
      return;
    }

    queueTable.innerHTML = patients.map((patient) => {
      const priority = getPriority(patient.priority);

      return `
        <tr>
          <td>#${escapeHTML(patient.queueNumber)}</td>
          <td>${escapeHTML(patient.patientName)}</td>
          <td>
            <span class="priority-badge ${priority.className}">
              ${priority.label}
            </span>
          </td>
          <td>
            <span class="status-badge status-waiting">Waiting</span>
          </td>
        </tr>
      `;
    }).join("");
  } catch (error) {
    queueTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          Could not load queue: ${escapeHTML(error.message)}
        </td>
      </tr>
    `;
  }
}

async function loadStatistics() {
  try {
    const result = await apiRequest(API.allStatuses);
    const patients = result.data || [];

    document.getElementById("serving-count").textContent =
      patients.filter((patient) => patient.status === "Serving").length;

    const today = new Date();

    const completedToday = patients.filter((patient) => {
      if (patient.status !== "Completed") return false;

      const completedAt = new Date(
        patient.updatedAt || patient.createdAt
      );

      return completedAt.getFullYear() === today.getFullYear() &&
        completedAt.getMonth() === today.getMonth() &&
        completedAt.getDate() === today.getDate();
    });

    document.getElementById("completed-count").textContent =
      completedToday.length;
  } catch (error) {
    document.getElementById("serving-count").textContent = "—";
    document.getElementById("completed-count").textContent = "—";

    console.warn("Queue statistics unavailable:", error.message);
  }
}

async function loadPatientCount() {
  try {
    const result = await apiRequest(API.patients);

    document.getElementById("total-patients").textContent =
      result.count ?? result.data?.length ?? "—";
  } catch (error) {
    document.getElementById("total-patients").textContent = "—";
    console.warn("Patient count unavailable:", error.message);
  }
}

async function refreshDashboard() {
  showMessage("");

  await Promise.all([
    loadQueue(),
    loadStatistics(),
    loadPatientCount()
  ]);
}

document.getElementById("refresh-dashboard").addEventListener(
  "click",
  refreshDashboard
);

document.getElementById("logout-button").addEventListener(
  "click",
  async () => {
    const button = document.getElementById("logout-button");

    button.disabled = true;
    button.textContent = "Signing out...";

    try {
      await apiRequest(API.logout, { method: "POST" });
      redirectToLogin();
    } catch (error) {
      showMessage(error.message);
      button.disabled = false;
      button.textContent = "Sign Out";
    }
  }
);

async function initializeAdminDashboard() {
  const isAdmin = await verifyAdmin();

  if (!isAdmin) return;

  await refreshDashboard();
}

initializeAdminDashboard();