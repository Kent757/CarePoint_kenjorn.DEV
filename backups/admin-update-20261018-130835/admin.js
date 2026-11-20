"use strict";

const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout",
  queue: "/api/queue",
  allStatuses: "/api/queue/all-statuses",
  patients: "/api/admin/patients",
  appointments: "/api/admin/appointments"
};

const messageBox = document.getElementById("dashboard-message");
const queueTable = document.getElementById("admin-queue-table");
const appointmentsTable = document.getElementById("admin-appointments-table");
const appointmentMessage = document.getElementById("appointment-message");
const appointmentFilter = document.getElementById("appointment-status-filter");

let allAppointments = [];

function showMessage(element, message, type = "") {
  element.textContent = message;
  element.className = "auth-message";

  if (type) {
    element.classList.add(type);
  }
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
    if (response.status === 401) {
      redirectToLogin();
    }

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
    const user = result.data;

    if (!user || user.role !== "Admin") {
      window.location.replace(
        user?.role === "Staff" ? "/staff.html" : "/patient.html"
      );
      return false;
    }

    document.getElementById("admin-name").textContent =
      user.fullName || "Administrator";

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
    <tr><td colspan="4" class="empty-state">Loading queue...</td></tr>
  `;

  try {
    const result = await apiRequest(API.queue);
    const patients = Array.isArray(result.data) ? result.data : [];

    document.getElementById("waiting-count").textContent = patients.length;

    if (!patients.length) {
      queueTable.innerHTML = `
        <tr><td colspan="4" class="empty-state">
          No patients are currently waiting.
        </td></tr>
      `;
      return;
    }

    queueTable.innerHTML = patients.map((patient) => {
      const priority = getPriority(patient.priority);

      return `
        <tr>
          <td>#${escapeHTML(patient.queueNumber)}</td>
          <td>${escapeHTML(patient.patientName)}</td>
          <td><span class="priority-badge ${priority.className}">
            ${priority.label}
          </span></td>
          <td><span class="status-badge status-waiting">Waiting</span></td>
        </tr>
      `;
    }).join("");
  } catch (error) {
    queueTable.innerHTML = `
      <tr><td colspan="4" class="empty-state">
        Could not load queue: ${escapeHTML(error.message)}
      </td></tr>
    `;
  }
}

async function loadStatistics() {
  try {
    const result = await apiRequest(API.allStatuses);
    const patients = Array.isArray(result.data) ? result.data : [];

    document.getElementById("serving-count").textContent =
      patients.filter((patient) => patient.status === "Serving").length;

    const now = new Date();

    const completedToday = patients.filter((patient) => {
      if (patient.status !== "Completed") return false;

      const completedAt = new Date(patient.updatedAt || patient.createdAt);

      return !Number.isNaN(completedAt.getTime()) &&
        completedAt.getFullYear() === now.getFullYear() &&
        completedAt.getMonth() === now.getMonth() &&
        completedAt.getDate() === now.getDate();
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
      result.count ?? "—";
  } catch (error) {
    document.getElementById("total-patients").textContent = "—";
    console.warn("Patient count unavailable:", error.message);
  }
}

function formatAppointmentDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getStatusClass(status) {
  const classes = {
    Pending: "appointment-pending",
    Approved: "appointment-approved",
    Completed: "appointment-completed",
    Cancelled: "appointment-cancelled"
  };

  return classes[status] || "";
}

function renderAppointments() {
  const selectedStatus = appointmentFilter.value;

  const visibleAppointments = allAppointments.filter((appointment) => {
    return selectedStatus === "All" || appointment.status === selectedStatus;
  });

  document.getElementById("appointment-count").textContent =
    `${visibleAppointments.length} appointment${visibleAppointments.length === 1 ? "" : "s"}`;

  if (!visibleAppointments.length) {
    appointmentsTable.innerHTML = `
      <tr><td colspan="5" class="empty-state">
        No appointments found for this filter.
      </td></tr>
    `;
    return;
  }

  appointmentsTable.innerHTML = visibleAppointments.map((appointment) => {
    const patient = appointment.patient || {};
    const patientName = patient.fullName || "Unknown patient";
    const email = patient.email || "No email";
    const status = appointment.status || "Pending";
    const appointmentId = escapeHTML(appointment._id);
    const statusClass = getStatusClass(status);

    let actions = '<span class="muted-text">No actions available</span>';

    if (status === "Pending") {
      actions = `
        <div class="appointment-actions">
          <button type="button" class="action-button action-approve"
            data-id="${appointmentId}" data-status="Approved">
            Approve
          </button>
          <button type="button" class="action-button action-cancel"
            data-id="${appointmentId}" data-status="Cancelled">
            Cancel
          </button>
        </div>
      `;
    } else if (status === "Approved") {
      actions = `
        <div class="appointment-actions">
          <button type="button" class="action-button action-complete"
            data-id="${appointmentId}" data-status="Completed">
            Complete
          </button>
          <button type="button" class="action-button action-cancel"
            data-id="${appointmentId}" data-status="Cancelled">
            Cancel
          </button>
        </div>
      `;
    }

    return `
      <tr>
        <td>
          <strong>${escapeHTML(patientName)}</strong>
          <small class="appointment-email">${escapeHTML(email)}</small>
        </td>
        <td>${escapeHTML(formatAppointmentDate(appointment.appointmentDate))}</td>
        <td class="appointment-reason">${escapeHTML(appointment.reason || "—")}</td>
        <td>
          <span class="appointment-status ${statusClass}">
            ${escapeHTML(status)}
          </span>
        </td>
        <td>${actions}</td>
      </tr>
    `;
  }).join("");
}

async function loadAppointments() {
  appointmentsTable.innerHTML = `
    <tr><td colspan="5" class="empty-state">Loading appointments...</td></tr>
  `;

  try {
    const result = await apiRequest(API.appointments);
    allAppointments = Array.isArray(result.appointments)
      ? result.appointments
      : [];

    renderAppointments();
    showMessage(appointmentMessage, "");
  } catch (error) {
    allAppointments = [];
    document.getElementById("appointment-count").textContent = "0 appointments";

    appointmentsTable.innerHTML = `
      <tr><td colspan="5" class="empty-state">
        Could not load appointments: ${escapeHTML(error.message)}
      </td></tr>
    `;

    showMessage(appointmentMessage, error.message, "error");
  }
}

async function updateAppointmentStatus(id, status, button) {
  const actionLabels = {
    Approved: "approve",
    Cancelled: "cancel",
    Completed: "mark this appointment as completed"
  };

  const action = actionLabels[status] || "update";
  const confirmed = window.confirm(
    `Are you sure you want to ${action} this appointment?`
  );

  if (!confirmed) return;

  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "Saving...";

  try {
    const result = await apiRequest(
      `${API.appointments}/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status })
      }
    );

    showMessage(appointmentMessage, result.message || "Appointment updated.", "success");

    await loadAppointments();
  } catch (error) {
    showMessage(appointmentMessage, error.message, "error");
    button.disabled = false;
    button.textContent = originalText;
  }
}

appointmentsTable.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-id][data-status]");

  if (!button || button.disabled) return;

  await updateAppointmentStatus(
    button.dataset.id,
    button.dataset.status,
    button
  );
});

appointmentFilter.addEventListener("change", renderAppointments);

document.getElementById("refresh-appointments").addEventListener(
  "click",
  loadAppointments
);

async function refreshDashboard() {
  showMessage(messageBox, "");

  await Promise.all([
    loadQueue(),
    loadStatistics(),
    loadPatientCount(),
    loadAppointments()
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
      showMessage(messageBox, error.message, "error");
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
