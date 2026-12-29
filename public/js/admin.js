"use strict";

/**
 * CarePoint Admin Dashboard — Master SPA Controller
 * Handles single-page tab routing, live statistics, priority queue operations,
 * appointment lifecycle management, and staff account administration.
 */

// ─── API Endpoints ────────────────────────────────────────────────────────────
const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout",
  overviewStats: "/api/admin/overview-stats",
  patients: "/api/admin/patients",
  staffPatients: "/api/staff/patients",
  staff: "/api/admin/staff",
  queue: "/api/queue",
  queueAll: "/api/queue/all-statuses",
  callNext: "/api/queue/call-next",
  completeQueue: (id) => `/api/queue/${encodeURIComponent(id)}/complete`,
  appointments: "/api/admin/appointments",
  appointmentStatus: (id) => `/api/admin/appointments/${encodeURIComponent(id)}/status`,
  bookAppointment: "/api/appointments",
  notifications: "/api/admin/notifications",
  notificationRead: (id) => `/api/admin/notifications/${encodeURIComponent(id)}/read`,
  notificationsMarkAll: "/api/admin/notifications/mark-all-read",
  notificationDelete: (id) => `/api/admin/notifications/${encodeURIComponent(id)}`
};

// ─── State Management ─────────────────────────────────────────────────────────
const AppState = {
  currentUser: null,
  activeView: "overview",
  allAppointments: [],
  allQueueEntries: [],
  allStaff: [],
  currentServing: null,
  notifications: [],
  notificationFilter: "all"
};

// ─── DOM References ───────────────────────────────────────────────────────────
const DOM = {
  layout: document.getElementById("admin-layout"),
  sidebar: document.getElementById("admin-sidebar"),
  toggleSidebarBtn: document.getElementById("btn-toggle-sidebar"),
  pageTitle: document.getElementById("topbar-page-title"),
  toastMessage: document.getElementById("admin-toast-message"),
  logoutBtn: document.getElementById("logout-button"),

  // User Profile elements
  topbarAdminName: document.getElementById("topbar-admin-name"),
  sidebarAdminName: document.getElementById("sidebar-admin-name"),
  bannerAdminName: document.getElementById("banner-admin-name"),
  topbarAvatarInitial: document.getElementById("topbar-avatar-initial"),
  sidebarAvatarInitial: document.getElementById("sidebar-avatar-initial"),
  topbarProfileBtn: document.getElementById("topbar-profile-btn"),
  sidebarProfileCard: document.getElementById("sidebar-profile-card"),
  profileIncompleteDot: document.getElementById("profile-incomplete-dot"),

  // Overview elements
  overviewTotalPatients: document.getElementById("overview-total-patients"),
  overviewWaitingCount: document.getElementById("overview-waiting-count"),
  overviewServingCount: document.getElementById("overview-serving-count"),
  overviewCompletedCount: document.getElementById("overview-completed-count"),
  overviewQueueTableBody: document.getElementById("overview-queue-table-body"),
  miniPendingCount: document.getElementById("mini-pending-count"),
  miniApprovedCount: document.getElementById("mini-approved-count"),
  miniCompletedCount: document.getElementById("mini-completed-count"),
  miniCancelledCount: document.getElementById("mini-cancelled-count"),
  systemServerStatus: document.getElementById("system-server-status"),
  systemDatabaseStatus: document.getElementById("system-database-status"),
  systemLastUpdated: document.getElementById("system-last-updated"),

  // Dedicated Queue elements
  btnCallNext: document.getElementById("btn-call-next"),
  btnRefreshQueue: document.getElementById("btn-refresh-queue"),
  btnOpenRegisterModal: document.getElementById("btn-open-register-modal"),
  servingPatientName: document.getElementById("serving-patient-name"),
  servingPatientDetails: document.getElementById("serving-patient-details"),
  servingQueueNumber: document.getElementById("serving-queue-number"),
  servingPriorityTag: document.getElementById("serving-priority-tag"),
  servingActionWrap: document.getElementById("serving-action-wrap"),
  btnCompleteConsultation: document.getElementById("btn-complete-consultation"),
  queueSearchInput: document.getElementById("queue-search-input"),
  queuePriorityFilter: document.getElementById("queue-priority-filter"),
  queueStatusFilter: document.getElementById("queue-status-filter"),
  dedicatedQueueTableBody: document.getElementById("dedicated-queue-table-body"),

  // Dedicated Appointments elements
  btnRefreshAppointments: document.getElementById("btn-refresh-appointments"),
  btnBookAppointmentModal: document.getElementById("btn-book-appointment-modal"),
  appointmentsSearchInput: document.getElementById("appointments-search-input"),
  appointmentsStatusSelect: document.getElementById("appointments-status-select"),
  appointmentsBadgeCount: document.getElementById("appointments-badge-count"),
  dedicatedAppointmentsTableBody: document.getElementById("dedicated-appointments-table-body"),

  // Dedicated Staff elements
  btnOpenAddStaff: document.getElementById("btn-open-add-staff"),
  btnRefreshStaff: document.getElementById("btn-refresh-staff"),
  staffSearchInput: document.getElementById("staff-search-input"),
  staffRoleFilter: document.getElementById("staff-role-filter"),
  staffStatTotal: document.getElementById("staff-stat-total"),
  staffStatActive: document.getElementById("staff-stat-active"),
  staffStatAdmins: document.getElementById("staff-stat-admins"),
  staffStatStaff: document.getElementById("staff-stat-staff"),
  dedicatedStaffTableBody: document.getElementById("dedicated-staff-table-body"),

  // Quick Action Buttons
  quickActionBook: document.getElementById("quick-action-book"),
  quickActionRegister: document.getElementById("quick-action-register"),

  // Modals
  modalAddStaff: document.getElementById("modal-add-staff"),
  formAddStaff: document.getElementById("form-add-staff"),
  addStaffErrorMsg: document.getElementById("add-staff-error-msg"),

  modalRegisterQueue: document.getElementById("modal-register-queue"),
  formRegisterQueue: document.getElementById("form-register-queue"),
  registerQueueErrorMsg: document.getElementById("register-queue-error-msg"),

  modalBookAppointment: document.getElementById("modal-book-appointment"),
  formBookAppointment: document.getElementById("form-book-appointment"),
  bookAppmtErrorMsg: document.getElementById("book-appmt-error-msg"),
  bookAppmtPatientSelect: document.getElementById("book-appmt-patient-select"),
  bookAppmtDate: document.getElementById("book-appmt-date"),

  // Topbar Notifications
  btnNotifications: document.getElementById("btn-notifications"),
  notificationsWrap: document.getElementById("topbar-notifications-wrap"),
  notificationsDropdown: document.getElementById("notifications-dropdown"),
  notificationCount: document.getElementById("notification-count"),
  notifUnreadChip: document.getElementById("notif-unread-chip"),
  btnMarkAllRead: document.getElementById("btn-mark-all-read"),
  btnClearAllNotifs: document.getElementById("btn-clear-all-notifs"),
  notifTabAll: document.getElementById("notif-tab-all"),
  notifTabUnread: document.getElementById("notif-tab-unread"),
  notifTabAllCount: document.getElementById("notif-tab-all-count"),
  notifTabUnreadCount: document.getElementById("notif-tab-unread-count"),
  notificationsList: document.getElementById("notifications-list"),
  notifFooterSummary: document.getElementById("notif-footer-summary"),
  btnCloseNotifDropdown: document.getElementById("btn-close-notif-dropdown"),
  btnToggleSound: document.getElementById("btn-toggle-sound"),
  soundBtnText: document.getElementById("sound-btn-text")
};

// ─── Utilities ────────────────────────────────────────────────────────────────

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

function formatDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
}

function showToast(message, type = "success") {
  if (!DOM.toastMessage) return;
  DOM.toastMessage.textContent = message;
  DOM.toastMessage.className = `admin-toast-message show ${type}`;

  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    DOM.toastMessage.className = "admin-toast-message";
  }, 4500);
}

function renderIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      "Accept": "application/json",
      ...options.headers
    }
  });

  const result = await response.json().catch(() => ({}));

  if (response.status === 401) {
    window.location.replace("/index.html");
    throw new Error("Session expired. Please log in again.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }

  return result;
}

function getPriorityInfo(priority) {
  const map = {
    1: { label: "1 — Emergency", shortLabel: "Emergency", className: "priority-emergency" },
    2: { label: "2 — Senior Citizen", shortLabel: "Senior Citizen", className: "priority-senior" },
    3: { label: "3 — PWD", shortLabel: "PWD", className: "priority-pwd" },
    4: { label: "4 — Regular", shortLabel: "Regular", className: "priority-regular" }
  };
  return map[Number(priority)] || map[4];
}

// ─── Modal Helpers ────────────────────────────────────────────────────────────

function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add("open");
  renderIcons();
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove("open");
}

document.addEventListener("click", (event) => {
  const closeBtn = event.target.closest("[data-close-modal]");
  if (closeBtn) {
    const modalId = closeBtn.dataset.closeModal;
    const modal = document.getElementById(modalId);
    if (modal) closeModal(modal);
    return;
  }

  if (event.target.classList.contains("admin-modal-overlay")) {
    closeModal(event.target);
  }
});

// ─── Navigation & SPA View Switcher ───────────────────────────────────────────

const ViewTitles = {
  overview: "Dashboard",
  queue: "Patient Queue",
  appointments: "Appointments",
  staff: "Staff Management",
  reports: "Reports & Analytics",
  settings: "Clinic Settings",
  audit: "Audit Logs"
};

function navigateToView(viewId) {
  if (!ViewTitles[viewId]) {
    viewId = "overview";
  }

  AppState.activeView = viewId;

  // 1. Hide all tab views, show active one
  document.querySelectorAll(".tab-view").forEach((view) => {
    view.classList.remove("active");
  });

  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) {
    targetView.classList.add("active");
  }

  // 2. Update sidebar navigation active state
  document.querySelectorAll(".admin-nav-item").forEach((link) => {
    if (link.dataset.view === viewId) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // 3. Update topbar title
  if (DOM.pageTitle) {
    DOM.pageTitle.textContent = ViewTitles[viewId] || "Dashboard";
  }

  // 4. Update browser URL hash without causing a page jump
  if (window.location.hash !== `#${viewId}`) {
    history.replaceState(null, "", `#${viewId}`);
  }

  // 5. Trigger view-specific fresh data loading if needed
  if (viewId === "overview") {
    loadOverviewData();
  } else if (viewId === "queue") {
    loadQueueData();
  } else if (viewId === "appointments") {
    loadAppointmentsData();
  } else if (viewId === "staff") {
    loadStaffData();
  } else if (viewId === "reports") {
    loadReportsData();
  }

  // Close mobile sidebar on navigation
  if (DOM.layout) {
    DOM.layout.classList.remove("mobile-sidebar-open");
  }

  renderIcons();
}

// Attach event listeners for all navigation links
document.querySelectorAll(".admin-nav-item").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const view = link.dataset.view;
    if (view) navigateToView(view);
  });
});

// Attach event listeners for in-card navigation buttons (e.g. "View Queue ->")
document.addEventListener("click", (event) => {
  const navTrigger = event.target.closest("[data-navigate]");
  if (navTrigger) {
    event.preventDefault();
    const target = navTrigger.dataset.navigate;
    if (target) navigateToView(target);
  }
});

// Handle browser Back/Forward or initial direct URL with hash
window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "");
  if (hash && ViewTitles[hash]) {
    navigateToView(hash);
  }
});

// ─── Sidebar Collapse Toggle ──────────────────────────────────────────────────

if (DOM.toggleSidebarBtn) {
  DOM.toggleSidebarBtn.addEventListener("click", () => {
    if (window.innerWidth <= 768) {
      DOM.layout.classList.toggle("mobile-sidebar-open");
    } else {
      DOM.layout.classList.toggle("sidebar-collapsed");
    }
    renderIcons();
  });
}

// ─── Authentication Verification ──────────────────────────────────────────────

async function verifyAdminSession() {
  try {
    const result = await apiRequest(API.me);
    const user = result.data;

    if (!user || user.role !== "Admin") {
      // If Staff or Patient, redirect accordingly
      if (user?.role === "Staff") {
        window.location.replace("/staff.html");
      } else if (user?.role === "Patient") {
        window.location.replace("/patient.html");
      } else {
        window.location.replace("/index.html");
      }
      return false;
    }

    syncAdminProfileUI(user);

    return true;
  } catch (error) {
    window.location.replace("/index.html");
    return false;
  }
}

function syncAdminProfileUI(user) {
  if (!user) return;
  AppState.currentUser = user;

  const displayName = user.fullName || "admin";
  const initial = displayName.charAt(0).toUpperCase();

  if (DOM.topbarAdminName) DOM.topbarAdminName.textContent = displayName;
  if (DOM.sidebarAdminName) DOM.sidebarAdminName.textContent = displayName;
  if (DOM.bannerAdminName) DOM.bannerAdminName.textContent = displayName.split(" ")[0];

  if (window.CarePointProfile) {
    window.CarePointProfile.renderAvatar(DOM.topbarAvatarInitial, user, initial);
    window.CarePointProfile.renderAvatar(DOM.sidebarAvatarInitial, user, initial);
    if (DOM.profileIncompleteDot) {
      DOM.profileIncompleteDot.classList.toggle("visible", window.CarePointProfile.isProfileIncomplete(user));
    }
  } else {
    if (DOM.topbarAvatarInitial) DOM.topbarAvatarInitial.textContent = initial;
    if (DOM.sidebarAvatarInitial) DOM.sidebarAvatarInitial.textContent = initial;
  }
}

function openAdminProfileEditor() {
  if (!window.CarePointProfile || !AppState.currentUser) return;
  window.CarePointProfile.openMyProfile(AppState.currentUser, (updatedUser) => {
    syncAdminProfileUI(updatedUser);
    showToast("Admin profile updated!", "success");
    if (AppState.activeView === "staff") {
      loadStaffData();
    }
  });
}

if (DOM.topbarProfileBtn) {
  DOM.topbarProfileBtn.addEventListener("click", openAdminProfileEditor);
}
if (DOM.sidebarProfileCard) {
  DOM.sidebarProfileCard.addEventListener("click", openAdminProfileEditor);
}

// Global Admin Profile Inspector ("Stalk Mode") Click Handler
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-inspect-user-id], [data-inspect-name]");
  if (!target || !window.CarePointProfile) return;
  const userId = target.dataset.inspectUserId || "";
  const name = target.dataset.inspectName || "";
  window.CarePointProfile.inspectUser({ userId, name });
});

// ─── VIEW 1: Overview Data Controller ─────────────────────────────────────────

async function loadOverviewData() {
  try {
    const result = await apiRequest(API.overviewStats);
    const data = result.data || {};

    // 1. Update 4 Top Stat Cards
    if (DOM.overviewTotalPatients) {
      DOM.overviewTotalPatients.textContent = data.totalPatients ?? 0;
    }
    if (DOM.overviewWaitingCount) {
      DOM.overviewWaitingCount.textContent = data.waitingQueue ?? 0;
    }
    if (DOM.overviewServingCount) {
      DOM.overviewServingCount.textContent = data.servingQueue ?? 0;
    }
    if (DOM.overviewCompletedCount) {
      DOM.overviewCompletedCount.textContent = data.completedToday ?? 0;
    }

    // 2. Update Appointment Summary Mini-Cards
    const appts = data.appointments || {};
    if (DOM.miniPendingCount) DOM.miniPendingCount.textContent = appts.Pending ?? 0;
    if (DOM.miniApprovedCount) DOM.miniApprovedCount.textContent = appts.Approved ?? 0;
    if (DOM.miniCompletedCount) DOM.miniCompletedCount.textContent = appts.Completed ?? 0;
    if (DOM.miniCancelledCount) DOM.miniCancelledCount.textContent = appts.Cancelled ?? 0;

    // 3. System Status
    if (DOM.systemServerStatus) DOM.systemServerStatus.textContent = data.serverStatus || "Running";
    if (DOM.systemDatabaseStatus) DOM.systemDatabaseStatus.textContent = data.dbStatus || "Connected";
    if (DOM.systemLastUpdated) {
      DOM.systemLastUpdated.textContent = new Date().toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit"
      });
    }

    // 4. Render Patient Queue Preview Table
    const recentQueue = Array.isArray(data.recentQueue) ? data.recentQueue : [];
    renderOverviewQueue(recentQueue);
  } catch (error) {
    console.error("Overview data error:", error.message);
  }
}

function renderOverviewQueue(queueItems) {
  if (!DOM.overviewQueueTableBody) return;

  if (queueItems.length === 0) {
    DOM.overviewQueueTableBody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="queue-preview-empty">
            <div class="empty-state-avatar-group">
              <div class="empty-avatar-circle"><i data-lucide="user"></i></div>
              <div class="empty-avatar-circle"><i data-lucide="users"></i></div>
              <div class="empty-avatar-circle"><i data-lucide="user"></i></div>
            </div>
            <h4 class="empty-state-title">No patients are currently waiting.</h4>
            <p class="empty-state-text">The queue is empty at the moment.</p>
          </div>
        </td>
      </tr>
    `;
    renderIcons();
    return;
  }

  DOM.overviewQueueTableBody.innerHTML = queueItems.map((item) => {
    const priority = getPriorityInfo(item.priority);
    const pName = escapeHTML(item.patientName);
    return `
      <tr>
        <td><strong>#${escapeHTML(item.queueNumber)}</strong></td>
        <td>
          <button type="button" class="cp-inspect-link" data-inspect-name="${pName}" title="Inspect patient profile">${pName}</button>
        </td>
        <td>
          <span class="priority-tag ${priority.className}">
            ${priority.shortLabel}
          </span>
        </td>
        <td><span class="status-pill status-waiting">Waiting</span></td>
        <td class="table-actions-cell">
          <button class="action-btn-small btn-inspect-profile" type="button" data-inspect-name="${pName}" title="View patient profile">
            <i data-lucide="eye"></i> Profile
          </button>
          <button class="action-btn-small btn-complete" type="button" data-navigate="queue">
            Manage
          </button>
        </td>
      </tr>
    `;
  }).join("");

  renderIcons();
}

// ─── VIEW 2: Patient Queue Controller ─────────────────────────────────────────

async function loadQueueData(silent = false) {
  if (!DOM.dedicatedQueueTableBody) return;

  if (!silent) {
    DOM.dedicatedQueueTableBody.innerHTML = `
      <tr><td colspan="6" class="empty-state" style="text-align: center; padding: 30px;">Loading queue...</td></tr>
    `;
  }

  try {
    const [waitingRes, allRes] = await Promise.all([
      apiRequest(API.queue),
      apiRequest(API.queueAll)
    ]);

    const waitingPatients = Array.isArray(waitingRes.data) ? waitingRes.data : [];
    const allPatients = Array.isArray(allRes.data) ? allRes.data : [];

    const queueHash = JSON.stringify(allPatients);
    if (!silent || queueHash !== AppState._lastQueueHash) {
      AppState._lastQueueHash = queueHash;
      AppState.allQueueEntries = allPatients;

      // Find currently serving patient
      AppState.currentServing = allPatients.find((p) => p.status === "Serving") || null;
      renderCurrentlyServingBanner();

      // Render filtered table
      renderDedicatedQueueTable();
    }
  } catch (error) {
    if (!silent) {
      DOM.dedicatedQueueTableBody.innerHTML = `
        <tr><td colspan="6" class="empty-state" style="text-align: center; padding: 30px; color: #dc2626;">
          Could not load queue: ${escapeHTML(error.message)}
        </td></tr>
      `;
    }
  }
}

function renderCurrentlyServingBanner() {
  if (!DOM.servingPatientName) return;

  const current = AppState.currentServing;

  if (current) {
    DOM.servingPatientName.textContent = current.patientName;
    if (DOM.servingPatientDetails) DOM.servingPatientDetails.style.display = "flex";
    if (DOM.servingQueueNumber) DOM.servingQueueNumber.textContent = `#${current.queueNumber}`;

    const pr = getPriorityInfo(current.priority);
    if (DOM.servingPriorityTag) {
      DOM.servingPriorityTag.className = `priority-tag ${pr.className}`;
      DOM.servingPriorityTag.textContent = pr.shortLabel;
    }

    if (DOM.servingActionWrap) DOM.servingActionWrap.style.display = "block";
  } else {
    DOM.servingPatientName.textContent = "No patient is currently being served";
    if (DOM.servingPatientDetails) DOM.servingPatientDetails.style.display = "none";
    if (DOM.servingActionWrap) DOM.servingActionWrap.style.display = "none";
  }

  renderIcons();
}

function renderDedicatedQueueTable() {
  if (!DOM.dedicatedQueueTableBody) return;

  const priorityFilter = DOM.queuePriorityFilter ? DOM.queuePriorityFilter.value : "All";
  const statusFilter = DOM.queueStatusFilter ? DOM.queueStatusFilter.value : "Waiting";
  const searchQuery = DOM.queueSearchInput ? DOM.queueSearchInput.value.trim().toLowerCase() : "";

  const todayStr = new Date().toDateString();

  const filtered = AppState.allQueueEntries.filter((item) => {
    // 1. Status Filter
    if (statusFilter === "Waiting" && item.status !== "Waiting") return false;
    if (statusFilter === "Serving" && item.status !== "Serving") return false;
    if (statusFilter === "Completed") {
      if (item.status !== "Completed") return false;
      const d = new Date(item.updatedAt || item.createdAt);
      if (d.toDateString() !== todayStr) return false;
    }

    // 2. Priority Filter
    if (priorityFilter !== "All" && String(item.priority) !== priorityFilter) return false;

    // 3. Search Query
    if (searchQuery) {
      const matchName = item.patientName?.toLowerCase().includes(searchQuery);
      const matchNo = String(item.queueNumber).includes(searchQuery);
      if (!matchName && !matchNo) return false;
    }

    return true;
  });

  if (filtered.length === 0) {
    DOM.dedicatedQueueTableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state" style="text-align: center; padding: 36px; color: #64748b;">
          No queue entries match your current filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  DOM.dedicatedQueueTableBody.innerHTML = filtered.map((item) => {
    const priority = getPriorityInfo(item.priority);
    const statusClass = item.status === "Waiting" ? "status-waiting" : item.status === "Serving" ? "status-serving" : "status-completed";

    const pName = escapeHTML(item.patientName);
    const inspectBtn = `
      <button class="action-btn-small btn-inspect-profile" type="button" data-inspect-name="${pName}" title="Inspect patient profile">
        <i data-lucide="eye"></i> Profile
      </button>
    `;

    let actionBtn = inspectBtn;

    if (item.status === "Serving") {
      actionBtn = `
        ${inspectBtn}
        <button class="action-btn-small btn-complete" type="button" data-complete-id="${escapeHTML(item._id)}">
          Complete
        </button>
      `;
    }

    return `
      <tr>
        <td><strong>#${escapeHTML(item.queueNumber)}</strong></td>
        <td>
          <button type="button" class="cp-inspect-link" data-inspect-name="${pName}" title="Inspect patient profile">${pName}</button>
        </td>
        <td>
          <span class="priority-tag ${priority.className}">
            ${priority.label}
          </span>
        </td>
        <td>${escapeHTML(formatTime(item.createdAt))}</td>
        <td>
          <span class="status-pill ${statusClass}">
            ${escapeHTML(item.status)}
          </span>
        </td>
        <td class="table-actions-cell">${actionBtn}</td>
      </tr>
    `;
  }).join("");

  renderIcons();
}

// Queue search and filter change listeners
if (DOM.queueSearchInput) DOM.queueSearchInput.addEventListener("input", renderDedicatedQueueTable);
if (DOM.queuePriorityFilter) DOM.queuePriorityFilter.addEventListener("change", renderDedicatedQueueTable);
if (DOM.queueStatusFilter) DOM.queueStatusFilter.addEventListener("change", renderDedicatedQueueTable);

// Call Next Patient
if (DOM.btnCallNext) {
  DOM.btnCallNext.addEventListener("click", async () => {
    DOM.btnCallNext.disabled = true;
    try {
      const result = await apiRequest(API.callNext, { method: "POST" });
      showToast(`Now serving #${result.data?.queueNumber}: ${result.data?.patientName}`, "success");
      await loadQueueData();
      await loadOverviewData();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      DOM.btnCallNext.disabled = false;
    }
  });
}

// Complete consultation from Currently Serving Banner
if (DOM.btnCompleteConsultation) {
  DOM.btnCompleteConsultation.addEventListener("click", async () => {
    if (!AppState.currentServing) return;
    DOM.btnCompleteConsultation.disabled = true;

    try {
      await apiRequest(API.completeQueue(AppState.currentServing._id), {
        method: "PATCH"
      });
      showToast("Consultation marked as completed.", "success");
      await loadQueueData();
      await loadOverviewData();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      DOM.btnCompleteConsultation.disabled = false;
    }
  });
}

// Table Complete button listener
if (DOM.dedicatedQueueTableBody) {
  DOM.dedicatedQueueTableBody.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-complete-id]");
    if (!btn || btn.disabled) return;

    const id = btn.dataset.completeId;
    btn.disabled = true;

    try {
      await apiRequest(API.completeQueue(id), { method: "PATCH" });
      showToast("Consultation marked as completed.", "success");
      await loadQueueData();
      await loadOverviewData();
    } catch (error) {
      showToast(error.message, "error");
      btn.disabled = false;
    }
  });
}

// Refresh Queue
if (DOM.btnRefreshQueue) {
  DOM.btnRefreshQueue.addEventListener("click", () => {
    loadQueueData();
  });
}

// Open Register Queue Modal
if (DOM.btnOpenRegisterModal) {
  DOM.btnOpenRegisterModal.addEventListener("click", () => {
    openModal(DOM.modalRegisterQueue);
  });
}
if (DOM.quickActionRegister) {
  DOM.quickActionRegister.addEventListener("click", () => {
    openModal(DOM.modalRegisterQueue);
  });
}

// Submit Register Queue Form
if (DOM.formRegisterQueue) {
  DOM.formRegisterQueue.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameInput = document.getElementById("queue-patient-name-input");
    const prioritySelect = document.getElementById("queue-priority-select");
    const submitBtn = document.getElementById("btn-submit-register-queue");

    const patientName = nameInput.value.trim();
    const priority = Number(prioritySelect.value);

    if (!patientName) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Registering...";

    try {
      const result = await apiRequest(API.queue, {
        method: "POST",
        body: JSON.stringify({ patientName, priority })
      });

      showToast(`Patient registered! Queue No: #${result.data?.queueNumber}`, "success");
      closeModal(DOM.modalRegisterQueue);
      DOM.formRegisterQueue.reset();

      await loadQueueData();
      await loadOverviewData();
    } catch (error) {
      if (DOM.registerQueueErrorMsg) {
        DOM.registerQueueErrorMsg.textContent = error.message;
        DOM.registerQueueErrorMsg.style.display = "block";
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Issue Queue Number";
    }
  });
}

// ─── VIEW 3: Appointments Controller ──────────────────────────────────────────

async function loadAppointmentsData(silent = false) {
  if (!DOM.dedicatedAppointmentsTableBody) return;

  if (!silent) {
    DOM.dedicatedAppointmentsTableBody.innerHTML = `
      <tr><td colspan="5" class="empty-state" style="text-align: center; padding: 30px;">Loading appointments...</td></tr>
    `;
  }

  try {
    const result = await apiRequest(API.appointments);
    const newAppointments = Array.isArray(result.appointments) ? result.appointments : [];
    const apptsHash = JSON.stringify(newAppointments);

    if (!silent || apptsHash !== AppState._lastApptsHash) {
      const prevCount = AppState.allAppointments ? AppState.allAppointments.length : 0;
      AppState._lastApptsHash = apptsHash;
      AppState.allAppointments = newAppointments;
      renderAppointmentsTable();

      // Show toast if new booking arrived while in appointments view
      if (silent && prevCount > 0 && newAppointments.length > prevCount) {
        showToast("🔔 New appointment request received!", "info");
      }
    }
  } catch (error) {
    if (!silent) {
      DOM.dedicatedAppointmentsTableBody.innerHTML = `
        <tr><td colspan="5" class="empty-state" style="text-align: center; padding: 30px; color: #dc2626;">
          Could not load appointments: ${escapeHTML(error.message)}
        </td></tr>
      `;
    }
  }
}

function renderAppointmentsTable() {
  if (!DOM.dedicatedAppointmentsTableBody) return;

  const statusFilter = DOM.appointmentsStatusSelect ? DOM.appointmentsStatusSelect.value : "All";
  const searchQuery = DOM.appointmentsSearchInput ? DOM.appointmentsSearchInput.value.trim().toLowerCase() : "";

  const filtered = AppState.allAppointments.filter((item) => {
    if (statusFilter !== "All" && item.status !== statusFilter) return false;

    if (searchQuery) {
      const p = item.patient || {};
      const matchName = p.fullName?.toLowerCase().includes(searchQuery);
      const matchEmail = p.email?.toLowerCase().includes(searchQuery);
      const matchPhone = p.phone?.toLowerCase().includes(searchQuery);
      const matchReason = item.reason?.toLowerCase().includes(searchQuery);
      if (!matchName && !matchEmail && !matchPhone && !matchReason) return false;
    }

    return true;
  });

  if (DOM.appointmentsBadgeCount) {
    DOM.appointmentsBadgeCount.textContent = `${filtered.length} appointment${filtered.length === 1 ? "" : "s"}`;
  }

  if (filtered.length === 0) {
    DOM.dedicatedAppointmentsTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state" style="text-align: center; padding: 36px; color: #64748b;">
          No appointments found for the selected filter.
        </td>
      </tr>
    `;
    return;
  }

  const statusClasses = {
    Pending: "status-pending",
    Approved: "status-approved",
    Completed: "status-completed",
    Cancelled: "status-cancelled"
  };

  DOM.dedicatedAppointmentsTableBody.innerHTML = filtered.map((item) => {
    const patient = item.patient || {};
    const patientName = patient.fullName || "Unknown Patient";
    const patientEmail = patient.email || "No email";
    const patientPhone = patient.phone || "No phone";
    const status = item.status || "Pending";
    const id = escapeHTML(item._id);
    const cls = statusClasses[status] || "status-pending";

    const patientId = patient._id ? escapeHTML(patient._id) : "";
    const avatarMarkup = window.CarePointProfile ? window.CarePointProfile.avatarHtml(patient) : "";
    const inspectAttr = patientId
      ? `data-inspect-user-id="${patientId}" data-inspect-name="${escapeHTML(patientName)}"`
      : `data-inspect-name="${escapeHTML(patientName)}"`;

    const profileBtn = `
      <button class="action-btn-small btn-inspect-profile" type="button" ${inspectAttr} title="Inspect patient profile">
        <i data-lucide="eye"></i> Profile
      </button>
    `;

    let actions = profileBtn;

    if (status === "Pending") {
      actions = `
        ${profileBtn}
        <button class="action-btn-small btn-approve" type="button" data-appmt-id="${id}" data-status="Approved">
          <i data-lucide="check"></i> Approve
        </button>
        <button class="action-btn-small btn-cancel" type="button" data-appmt-id="${id}" data-status="Cancelled">
          <i data-lucide="x"></i> Cancel
        </button>
      `;
    } else if (status === "Approved") {
      actions = `
        ${profileBtn}
        <button class="action-btn-small btn-complete" type="button" data-appmt-id="${id}" data-status="Completed">
          <i data-lucide="check-check"></i> Complete
        </button>
        <button class="action-btn-small btn-cancel" type="button" data-appmt-id="${id}" data-status="Cancelled">
          <i data-lucide="x"></i> Cancel
        </button>
      `;
    }

    return `
      <tr>
        <td>
          <div class="cp-row-user">
            ${avatarMarkup}
            <div>
              <button type="button" class="cp-inspect-link" ${inspectAttr} title="Inspect patient profile">${escapeHTML(patientName)}</button><br>
              <small style="color: #64748b;">${escapeHTML(patientEmail)} &bull; ${escapeHTML(patientPhone)}</small>
            </div>
          </div>
        </td>
        <td>
          <strong>${escapeHTML(formatDate(item.appointmentDate))}</strong>
        </td>
        <td style="max-width: 280px; word-break: break-word;">
          ${escapeHTML(item.reason || "—")}
        </td>
        <td>
          <span class="status-pill ${cls}">
            ${escapeHTML(status)}
          </span>
        </td>
        <td class="table-actions-cell">${actions}</td>
      </tr>
    `;
  }).join("");

  renderIcons();
}

// Appointment search and status filter listeners
if (DOM.appointmentsSearchInput) DOM.appointmentsSearchInput.addEventListener("input", renderAppointmentsTable);
if (DOM.appointmentsStatusSelect) DOM.appointmentsStatusSelect.addEventListener("change", renderAppointmentsTable);
if (DOM.btnRefreshAppointments) DOM.btnRefreshAppointments.addEventListener("click", loadAppointmentsData);

// Appointments action click listener
if (DOM.dedicatedAppointmentsTableBody) {
  DOM.dedicatedAppointmentsTableBody.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-appmt-id][data-status]");
    if (!btn || btn.disabled) return;

    const { appmtId, status } = btn.dataset;
    const confirmed = window.confirm(`Are you sure you want to mark this appointment as ${status}?`);
    if (!confirmed) return;

    btn.disabled = true;

    try {
      const result = await apiRequest(API.appointmentStatus(appmtId), {
        method: "PATCH",
        body: JSON.stringify({ status })
      });

      showToast(result.message || `Appointment updated to ${status}.`, "success");
      await loadAppointmentsData();
      await loadOverviewData();
    } catch (error) {
      showToast(error.message, "error");
      btn.disabled = false;
    }
  });
}

// Book Appointment Modal Logic
async function populatePatientsDropdown() {
  if (!DOM.bookAppmtPatientSelect) return;

  try {
    const result = await apiRequest(API.staffPatients);
    const patients = Array.isArray(result.data) ? result.data : [];

    if (patients.length === 0) {
      DOM.bookAppmtPatientSelect.innerHTML = `<option value="" disabled selected>No registered patients found. Register patient first.</option>`;
      return;
    }

    DOM.bookAppmtPatientSelect.innerHTML = `
      <option value="" disabled selected>Select patient...</option>
      ${patients.map((p) => `
        <option value="${escapeHTML(p._id)}">${escapeHTML(p.fullName)} (${escapeHTML(p.email)})</option>
      `).join("")}
    `;
  } catch (error) {
    DOM.bookAppmtPatientSelect.innerHTML = `<option value="" disabled selected>Failed to load patients list</option>`;
  }
}

if (DOM.btnBookAppointmentModal) {
  DOM.btnBookAppointmentModal.addEventListener("click", async () => {
    openModal(DOM.modalBookAppointment);
    await populatePatientsDropdown();

    // Default min date to right now
    if (DOM.bookAppmtDate) {
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      DOM.bookAppmtDate.min = now.toISOString().slice(0, 16);
    }
  });
}

if (DOM.quickActionBook) {
  DOM.quickActionBook.addEventListener("click", async () => {
    openModal(DOM.modalBookAppointment);
    await populatePatientsDropdown();
  });
}

// ─── VIEW 4: Staff Management Controller ──────────────────────────────────────

const reportPeriodSelect = document.getElementById("reports-period");
const reportUpdatedAt = document.getElementById("reports-updated-at");
const reportError = document.getElementById("reports-error");

function getRecordsForReportPeriod(records) {
  const selectedPeriod = reportPeriodSelect?.value || "30";
  if (selectedPeriod === "all") return records;

  const cutoff = Date.now() - Number(selectedPeriod) * 24 * 60 * 60 * 1000;
  return records.filter((record) => {
    const createdAt = new Date(record.createdAt).getTime();
    return Number.isFinite(createdAt) && createdAt >= cutoff;
  });
}

function renderReportBreakdown(containerId, rows, total) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (total === 0) {
    container.innerHTML = '<div class="reports-empty-state">No records in this period.</div>';
    return;
  }

  container.innerHTML = rows.map((row) => {
    const percentage = Math.round((row.count / total) * 100);
    return `
      <div class="reports-breakdown-row">
        <div class="reports-breakdown-label-row">
          <span><i class="reports-breakdown-dot ${row.tone}"></i>${escapeHTML(row.label)}</span>
          <strong>${row.count}<small>${percentage}%</small></strong>
        </div>
        <div class="reports-breakdown-track" role="progressbar" aria-label="${escapeHTML(row.label)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${row.count}">
          <span class="${row.tone}" style="width: ${percentage}%"></span>
        </div>
      </div>
    `;
  }).join("");
}

function renderReports() {
  const appointments = getRecordsForReportPeriod(AppState.allAppointments);
  const queueEntries = getRecordsForReportPeriod(AppState.allQueueEntries);
  const appointmentCounts = {
    Pending: 0,
    Approved: 0,
    Completed: 0,
    Cancelled: 0
  };

  appointments.forEach((appointment) => {
    if (Object.hasOwn(appointmentCounts, appointment.status)) {
      appointmentCounts[appointment.status] += 1;
    }
  });

  document.getElementById("report-total-appointments").textContent = String(appointments.length);
  document.getElementById("report-completed-appointments").textContent = String(appointmentCounts.Completed);
  document.getElementById("report-open-appointments").textContent = String(appointmentCounts.Pending + appointmentCounts.Approved);
  document.getElementById("report-queue-entries").textContent = String(queueEntries.length);

  if (reportPeriodSelect) {
    const selectedPeriod = reportPeriodSelect.value;
    document.getElementById("reports-period-caption").textContent = selectedPeriod === "all"
      ? "Showing all available appointment and queue records."
      : `Showing records created in the last ${selectedPeriod} days.`;
  }

  renderReportBreakdown("report-appointment-breakdown", [
    { label: "Pending review", count: appointmentCounts.Pending, tone: "report-fill-amber" },
    { label: "Approved", count: appointmentCounts.Approved, tone: "report-fill-blue" },
    { label: "Completed", count: appointmentCounts.Completed, tone: "report-fill-green" },
    { label: "Cancelled", count: appointmentCounts.Cancelled, tone: "report-fill-red" }
  ], appointments.length);

  const priorityRows = [
    { label: "Emergency", priority: 1, tone: "report-fill-red" },
    { label: "Senior citizen", priority: 2, tone: "report-fill-amber" },
    { label: "PWD", priority: 3, tone: "report-fill-violet" },
    { label: "Regular", priority: 4, tone: "report-fill-blue" }
  ].map((priority) => ({
    label: priority.label,
    tone: priority.tone,
    count: queueEntries.filter((entry) => Number(entry.priority) === priority.priority).length
  }));
  renderReportBreakdown("report-queue-breakdown", priorityRows, queueEntries.length);

  const recentContainer = document.getElementById("report-recent-appointments");
  const recentCount = document.getElementById("report-recent-count");
  const recentAppointments = [...appointments]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  if (recentCount) recentCount.textContent = `${recentAppointments.length} shown`;
  if (recentContainer) {
    recentContainer.innerHTML = recentAppointments.length
      ? recentAppointments.map((appointment) => {
          const patientName = appointment.patient?.fullName || "Patient account";
          const status = appointment.status || "Pending";
          const statusClass = {
            Pending: "status-pending",
            Approved: "status-approved",
            Completed: "status-completed",
            Cancelled: "status-cancelled"
          }[status] || "status-pending";
          return `
            <article class="reports-recent-item">
              <div class="reports-recent-patient">
                <span class="reports-recent-avatar">${escapeHTML(patientName.trim().charAt(0).toUpperCase() || "P")}</span>
                <div><strong>${escapeHTML(patientName)}</strong><span>${escapeHTML(appointment.reason || "General consultation")}</span></div>
              </div>
              <div class="reports-recent-date"><span>Appointment</span><strong>${escapeHTML(formatDate(appointment.appointmentDate))}</strong></div>
              <span class="status-pill ${statusClass}">${escapeHTML(status)}</span>
            </article>
          `;
        }).join("")
      : '<div class="reports-empty-state">No appointment requests in this period.</div>';
  }

  renderIcons();
}

async function loadReportsData() {
  if (!reportUpdatedAt) return;
  reportUpdatedAt.textContent = "Refreshing clinic records…";
  if (reportError) reportError.hidden = true;

  try {
    const [appointmentResult, queueResult] = await Promise.all([
      apiRequest(API.appointments),
      apiRequest(API.queueAll)
    ]);
    AppState.allAppointments = Array.isArray(appointmentResult.appointments) ? appointmentResult.appointments : [];
    AppState.allQueueEntries = Array.isArray(queueResult.data) ? queueResult.data : [];
    renderReports();
    reportUpdatedAt.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  } catch (error) {
    reportUpdatedAt.textContent = "Unable to refresh";
    if (reportError) {
      reportError.textContent = `Could not load report data: ${error.message}`;
      reportError.hidden = false;
    }
  }
}

if (reportPeriodSelect) reportPeriodSelect.addEventListener("change", renderReports);
document.getElementById("btn-refresh-reports")?.addEventListener("click", loadReportsData);

async function loadStaffData() {
  if (!DOM.dedicatedStaffTableBody) return;

  DOM.dedicatedStaffTableBody.innerHTML = `
    <tr><td colspan="7" class="empty-state" style="text-align: center; padding: 30px;">Loading staff members...</td></tr>
  `;

  try {
    const result = await apiRequest(API.staff);
    const staffList = Array.isArray(result.staff) ? result.staff : [];
    const counts = result.counts || {};

    AppState.allStaff = staffList;

    // Update staff stats
    if (DOM.staffStatTotal) DOM.staffStatTotal.textContent = counts.total ?? staffList.length;
    if (DOM.staffStatActive) DOM.staffStatActive.textContent = counts.active ?? 0;
    if (DOM.staffStatAdmins) DOM.staffStatAdmins.textContent = counts.admins ?? 0;
    if (DOM.staffStatStaff) DOM.staffStatStaff.textContent = counts.staff ?? 0;

    renderStaffTable();
  } catch (error) {
    DOM.dedicatedStaffTableBody.innerHTML = `
      <tr><td colspan="7" class="empty-state" style="text-align: center; padding: 30px; color: #dc2626;">
        Could not load staff: ${escapeHTML(error.message)}
      </td></tr>
    `;
  }
}

function renderStaffTable() {
  if (!DOM.dedicatedStaffTableBody) return;

  const roleFilter = DOM.staffRoleFilter ? DOM.staffRoleFilter.value : "All";
  const searchQuery = DOM.staffSearchInput ? DOM.staffSearchInput.value.trim().toLowerCase() : "";

  const filtered = AppState.allStaff.filter((user) => {
    if (roleFilter !== "All" && user.role !== roleFilter) return false;

    if (searchQuery) {
      const matchName = user.fullName?.toLowerCase().includes(searchQuery);
      const matchEmail = user.email?.toLowerCase().includes(searchQuery);
      const matchPhone = user.phone?.toLowerCase().includes(searchQuery);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }

    return true;
  });

  if (filtered.length === 0) {
    DOM.dedicatedStaffTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state" style="text-align: center; padding: 36px; color: #64748b;">
          No staff accounts match your current filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  DOM.dedicatedStaffTableBody.innerHTML = filtered.map((u) => {
    const id = escapeHTML(u._id);
    const isCurrentAdmin = AppState.currentUser?._id === u._id;
    const isActive = u.isActive !== false;
    const statusClass = isActive ? "status-active" : "status-inactive";
    const statusText = isActive ? "Active" : "Disabled";
    const avatarMarkup = window.CarePointProfile ? window.CarePointProfile.avatarHtml(u) : "";
    const inspectBtn = `
      <button class="action-btn-small btn-inspect-profile" type="button" data-inspect-user-id="${id}" data-inspect-name="${escapeHTML(u.fullName)}" title="Inspect full profile">
        <i data-lucide="eye"></i> Profile
      </button>
    `;

    let toggleBtn = "";
    if (isCurrentAdmin) {
      toggleBtn = `${inspectBtn} <span style="font-size: 11px; color: #94a3b8; font-style: italic; margin-left:4px;">Current session</span>`;
    } else {
      const actionLabel = isActive ? "Deactivate" : "Activate";
      const btnClass = isActive ? "btn-cancel" : "btn-approve";
      toggleBtn = `
        ${inspectBtn}
        <button class="action-btn-small ${btnClass}" type="button" data-toggle-staff-id="${id}" data-current-active="${isActive}">
          ${actionLabel}
        </button>
      `;
    }

    return `
      <tr>
        <td>
          <div class="cp-row-user">
            ${avatarMarkup}
            <div>
              <button type="button" class="cp-inspect-link" data-inspect-user-id="${id}" data-inspect-name="${escapeHTML(u.fullName)}">${escapeHTML(u.fullName)}</button>
              ${u.specialization ? `<div style="font-size:11.5px;color:#64748b;">${escapeHTML(u.specialization)}</div>` : ""}
            </div>
          </div>
        </td>
        <td>${escapeHTML(u.email)}</td>
        <td>${escapeHTML(u.phone || "—")}</td>
        <td>
          <span class="status-pill ${u.role === "Admin" ? "status-approved" : "status-serving"}">
            ${escapeHTML(u.role)}
          </span>
        </td>
        <td>
          <span class="status-pill ${statusClass}">
            ${statusText}
          </span>
        </td>
        <td>${escapeHTML(formatDate(u.createdAt))}</td>
        <td class="table-actions-cell">${toggleBtn}</td>
      </tr>
    `;
  }).join("");

  renderIcons();
}

// Staff search & filter listeners
if (DOM.staffSearchInput) DOM.staffSearchInput.addEventListener("input", renderStaffTable);
if (DOM.staffRoleFilter) DOM.staffRoleFilter.addEventListener("change", renderStaffTable);
if (DOM.btnRefreshStaff) DOM.btnRefreshStaff.addEventListener("click", loadStaffData);

// Staff status toggle listener
if (DOM.dedicatedStaffTableBody) {
  DOM.dedicatedStaffTableBody.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-toggle-staff-id]");
    if (!btn || btn.disabled) return;

    const id = btn.dataset.toggleStaffId;
    const currentlyActive = btn.dataset.currentActive === "true";
    const targetStatus = !currentlyActive;

    const confirmMsg = targetStatus
      ? "Activate this staff account?"
      : "Deactivate this staff account? They will no longer be able to log in.";

    if (!window.confirm(confirmMsg)) return;

    btn.disabled = true;

    try {
      const result = await apiRequest(`/api/admin/staff/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: targetStatus })
      });

      showToast(result.message || "Staff status updated.", "success");
      await loadStaffData();
    } catch (error) {
      showToast(error.message, "error");
      btn.disabled = false;
    }
  });
}

// Open Add Staff Modal
if (DOM.btnOpenAddStaff) {
  DOM.btnOpenAddStaff.addEventListener("click", () => {
    if (DOM.addStaffErrorMsg) DOM.addStaffErrorMsg.style.display = "none";
    if (DOM.formAddStaff) DOM.formAddStaff.reset();
    openModal(DOM.modalAddStaff);
  });
}

// Submit Add Staff Form
if (DOM.formAddStaff) {
  DOM.formAddStaff.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = document.getElementById("new-staff-name").value.trim();
    const email = document.getElementById("new-staff-email").value.trim();
    const role = document.getElementById("new-staff-role").value;
    const phone = document.getElementById("new-staff-phone").value.trim();
    const password = document.getElementById("new-staff-password").value;
    const submitBtn = document.getElementById("btn-submit-add-staff");

    if (!fullName || !email || !password) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating...";

    try {
      const result = await apiRequest(API.staff, {
        method: "POST",
        body: JSON.stringify({ fullName, email, role, phone, password })
      });

      showToast(result.message || "Staff account created successfully.", "success");
      closeModal(DOM.modalAddStaff);
      DOM.formAddStaff.reset();
      await loadStaffData();
    } catch (error) {
      if (DOM.addStaffErrorMsg) {
        DOM.addStaffErrorMsg.textContent = error.message;
        DOM.addStaffErrorMsg.style.display = "block";
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Account";
    }
  });
}

// ─── Topbar Notifications Controller ─────────────────────────────────────────

function formatTimeAgo(value) {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getNotificationTypeDetails(type) {
  const map = {
    emergency: { icon: "alert-triangle", className: "emergency" },
    appointment: { icon: "calendar-clock", className: "appointment" },
    queue: { icon: "users", className: "queue" },
    patient: { icon: "user-plus", className: "patient" },
    system: { icon: "shield-alert", className: "system" }
  };
  return map[type] || map.system;
}

// ─── Notification Sound System ────────────────────────────────────────────────

let notifSoundEnabled = localStorage.getItem("carepoint_notif_sound") !== "false";
let lastKnownUnreadCount = -1; // -1 = first load, skip sound on initial fetch

function playNotificationSound() {
  if (!notifSoundEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playTone = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startTime);
      osc.stop(ctx.currentTime + startTime + duration);
    };
    playTone(880, 0, 0.15);       // A5
    playTone(1174.66, 0.12, 0.2); // D6
    setTimeout(() => ctx.close(), 500);
  } catch (e) {
    console.warn("Could not play notification sound:", e.message);
  }
}

function updateSoundToggleUI() {
  if (DOM.btnToggleSound) {
    if (notifSoundEnabled) {
      DOM.btnToggleSound.classList.add("sound-active");
      DOM.btnToggleSound.classList.remove("sound-muted");
    } else {
      DOM.btnToggleSound.classList.add("sound-muted");
      DOM.btnToggleSound.classList.remove("sound-active");
    }
  }
  if (DOM.soundBtnText) {
    DOM.soundBtnText.textContent = notifSoundEnabled ? "Sound ON" : "Sound OFF";
  }
  const iconEl = DOM.btnToggleSound?.querySelector("i, svg");
  if (iconEl) {
    iconEl.setAttribute("data-lucide", notifSoundEnabled ? "volume-2" : "volume-x");
    renderIcons();
  }
}

// ─── Load Notifications (with sound detection) ───────────────────────────────

async function loadNotifications() {
  try {
    const result = await apiRequest(API.notifications);
    AppState.notifications = Array.isArray(result.notifications) ? result.notifications : [];
    const newUnreadCount = typeof result.unreadCount === "number" ? result.unreadCount : 0;

    // Play sound if unread count increased (skip on first load)
    if (lastKnownUnreadCount >= 0 && newUnreadCount > lastKnownUnreadCount) {
      playNotificationSound();
    }
    lastKnownUnreadCount = newUnreadCount;

    updateNotificationBadges(newUnreadCount);
    renderNotificationsList();
  } catch (error) {
    console.warn("Could not load notifications:", error.message);
  }
}

function updateNotificationBadges(unreadCountParam) {
  const unreadCount = unreadCountParam !== undefined
    ? Number(unreadCountParam)
    : AppState.notifications.filter((n) => !n.isRead).length;

  const totalCount = AppState.notifications.length;

  if (DOM.notificationCount) {
    DOM.notificationCount.textContent = unreadCount;
    DOM.notificationCount.style.display = unreadCount > 0 ? "flex" : "none";
  }

  if (DOM.notifUnreadChip) {
    DOM.notifUnreadChip.textContent = `${unreadCount} New`;
    DOM.notifUnreadChip.style.display = unreadCount > 0 ? "inline-flex" : "none";
  }

  if (DOM.notifTabAllCount) {
    DOM.notifTabAllCount.textContent = `(${totalCount})`;
  }

  if (DOM.notifTabUnreadCount) {
    DOM.notifTabUnreadCount.textContent = `(${unreadCount})`;
  }

  if (DOM.notifFooterSummary) {
    DOM.notifFooterSummary.textContent = `${totalCount} total notification${totalCount === 1 ? "" : "s"}`;
  }
}

function renderNotificationsList() {
  if (!DOM.notificationsList) return;

  const filter = AppState.notificationFilter || "all";
  const list = filter === "unread"
    ? AppState.notifications.filter((n) => !n.isRead)
    : AppState.notifications;

  if (!list.length) {
    DOM.notificationsList.innerHTML = `
      <div class="notif-empty-state">
        <div class="notif-empty-icon">
          <i data-lucide="${filter === "unread" ? "check-circle" : "bell-off"}"></i>
        </div>
        <p>${filter === "unread" ? "No unread notifications" : "No notifications"}</p>
        <span>${filter === "unread" ? "You're all caught up with unread items!" : "Clinic activities and alerts will appear here."}</span>
      </div>
    `;
    renderIcons();
    return;
  }

  DOM.notificationsList.innerHTML = list.map((item) => {
    const typeInfo = getNotificationTypeDetails(item.type);
    const id = escapeHTML(item._id);
    const link = escapeHTML(item.link || "");
    const isUnread = !item.isRead;

    return `
      <div class="notification-item ${isUnread ? "unread" : ""}" data-id="${id}" data-link="${link}">
        <div class="notif-icon-box ${typeInfo.className}">
          <i data-lucide="${typeInfo.icon}"></i>
        </div>
        <div class="notif-content-wrap">
          <div class="notif-item-header">
            <h4 class="notif-item-title">
              ${isUnread ? '<span class="unread-dot" title="Unread notification"></span>' : ""}
              <span>${escapeHTML(item.title)}</span>
            </h4>
            <span class="notif-item-time">${formatTimeAgo(item.createdAt)}</span>
          </div>
          <p class="notif-item-message">${escapeHTML(item.message)}</p>
          <div class="notif-item-actions">
            <button
              type="button"
              class="notif-btn-action btn-toggle-read"
              data-id="${id}"
              data-action="read"
              data-read="${item.isRead ? "true" : "false"}"
              title="${item.isRead ? "Mark as unread" : "Mark as read"}"
            >
              <i data-lucide="${item.isRead ? "rotate-ccw" : "check"}"></i>
              <span>${item.isRead ? "Mark unread" : "Mark read"}</span>
            </button>
            <button
              type="button"
              class="notif-btn-action btn-delete"
              data-id="${id}"
              data-action="delete"
              title="Delete notification"
            >
              <i data-lucide="trash-2"></i>
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  renderIcons();
}

function toggleNotificationsDropdown(forceState) {
  if (!DOM.notificationsDropdown) return;
  const isOpen = forceState !== undefined
    ? forceState
    : !DOM.notificationsDropdown.classList.contains("open");

  if (isOpen) {
    DOM.notificationsDropdown.classList.add("open");
    if (DOM.btnNotifications) {
      DOM.btnNotifications.classList.add("active");
      DOM.btnNotifications.setAttribute("aria-expanded", "true");
    }
    loadNotifications();
  } else {
    DOM.notificationsDropdown.classList.remove("open");
    if (DOM.btnNotifications) {
      DOM.btnNotifications.classList.remove("active");
      DOM.btnNotifications.setAttribute("aria-expanded", "false");
    }
  }
}

function setupNotificationListeners() {
  // Toggle dropdown on button click
  if (DOM.btnNotifications) {
    DOM.btnNotifications.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleNotificationsDropdown();
    });
  }

  // Close button inside dropdown footer
  if (DOM.btnCloseNotifDropdown) {
    DOM.btnCloseNotifDropdown.addEventListener("click", () => {
      toggleNotificationsDropdown(false);
    });
  }

  // Sound toggle button
  if (DOM.btnToggleSound) {
    DOM.btnToggleSound.addEventListener("click", (e) => {
      e.stopPropagation();
      notifSoundEnabled = !notifSoundEnabled;
      localStorage.setItem("carepoint_notif_sound", notifSoundEnabled);
      updateSoundToggleUI();
      const soundSwitch = document.getElementById("settings-sound-alerts");
      if (soundSwitch) {
        soundSwitch.checked = notifSoundEnabled;
        syncClinicSettingsPreview();
      }
      if (notifSoundEnabled) playNotificationSound(); // play test chime
      showToast(notifSoundEnabled ? "🔔 Sound alerts enabled." : "🔇 Sound alerts muted.", "success");
    });
  }

  // Filter tabs: All vs Unread
  if (DOM.notifTabAll) {
    DOM.notifTabAll.addEventListener("click", () => {
      AppState.notificationFilter = "all";
      DOM.notifTabAll.classList.add("active");
      if (DOM.notifTabUnread) DOM.notifTabUnread.classList.remove("active");
      renderNotificationsList();
    });
  }

  if (DOM.notifTabUnread) {
    DOM.notifTabUnread.addEventListener("click", () => {
      AppState.notificationFilter = "unread";
      DOM.notifTabUnread.classList.add("active");
      if (DOM.notifTabAll) DOM.notifTabAll.classList.remove("active");
      renderNotificationsList();
    });
  }

  // Mark all read button
  if (DOM.btnMarkAllRead) {
    DOM.btnMarkAllRead.addEventListener("click", async (e) => {
      e.stopPropagation();
      const unreadExists = AppState.notifications.some((n) => !n.isRead);
      if (!unreadExists) {
        showToast("All notifications are already marked as read.", "success");
        return;
      }

      DOM.btnMarkAllRead.disabled = true;
      try {
        await apiRequest(API.notificationsMarkAll, { method: "PATCH" });
        AppState.notifications.forEach((n) => { n.isRead = true; });
        updateNotificationBadges(0);
        renderNotificationsList();
        showToast("All notifications marked as read.", "success");
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        DOM.btnMarkAllRead.disabled = false;
      }
    });
  }

  // Clear all notifications button
  if (DOM.btnClearAllNotifs) {
    DOM.btnClearAllNotifs.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!AppState.notifications.length) return;

      const confirmed = window.confirm("Are you sure you want to delete all notifications?");
      if (!confirmed) return;

      DOM.btnClearAllNotifs.disabled = true;
      try {
        await apiRequest(API.notifications, { method: "DELETE" });
        AppState.notifications = [];
        updateNotificationBadges(0);
        renderNotificationsList();
        showToast("All notifications deleted.", "success");
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        DOM.btnClearAllNotifs.disabled = false;
      }
    });
  }

  // Notifications item delegation: read, delete, and link navigation
  if (DOM.notificationsList) {
    DOM.notificationsList.addEventListener("click", async (e) => {
      // 1. Mark Read / Unread toggle button
      const toggleBtn = e.target.closest(".btn-toggle-read");
      if (toggleBtn) {
        e.stopPropagation();
        const id = toggleBtn.dataset.id;
        const currentRead = toggleBtn.dataset.read === "true";
        toggleBtn.disabled = true;

        try {
          const res = await apiRequest(API.notificationRead(id), {
            method: "PATCH",
            body: JSON.stringify({ isRead: !currentRead })
          });

          const item = AppState.notifications.find((n) => n._id === id);
          if (item) {
            item.isRead = !currentRead;
          }

          updateNotificationBadges(res.unreadCount);
          renderNotificationsList();
          showToast(item.isRead ? "Marked as read." : "Marked as unread.", "success");
        } catch (error) {
          showToast(error.message, "error");
        }
        return;
      }

      // 2. Delete button
      const deleteBtn = e.target.closest(".btn-delete");
      if (deleteBtn) {
        e.stopPropagation();
        const id = deleteBtn.dataset.id;
        deleteBtn.disabled = true;

        try {
          const res = await apiRequest(API.notificationDelete(id), {
            method: "DELETE"
          });

          AppState.notifications = AppState.notifications.filter((n) => n._id !== id);
          updateNotificationBadges(res.unreadCount);
          renderNotificationsList();
          showToast("Notification deleted.", "success");
        } catch (error) {
          showToast(error.message, "error");
        }
        return;
      }

      // 3. Click on the notification body/row
      const notifItem = e.target.closest(".notification-item");
      if (notifItem) {
        const id = notifItem.dataset.id;
        const link = notifItem.dataset.link;
        const item = AppState.notifications.find((n) => n._id === id);

        // If unread, mark read in background
        if (item && !item.isRead) {
          item.isRead = true;
          updateNotificationBadges();
          renderNotificationsList();
          apiRequest(API.notificationRead(id), {
            method: "PATCH",
            body: JSON.stringify({ isRead: true })
          }).catch(() => {});
        }

        // If link exists, navigate to that view
        if (link && link.startsWith("#")) {
          const viewTarget = link.replace("#", "");
          if (ViewTitles[viewTarget]) {
            navigateToView(viewTarget);
            toggleNotificationsDropdown(false);
          }
        }
      }
    });
  }

  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    if (DOM.notificationsWrap && !DOM.notificationsWrap.contains(e.target)) {
      toggleNotificationsDropdown(false);
    }
  });

  // Close dropdown on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && DOM.notificationsDropdown?.classList.contains("open")) {
      toggleNotificationsDropdown(false);
    }
  });
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

if (DOM.logoutBtn) {
  DOM.logoutBtn.addEventListener("click", async () => {
    DOM.logoutBtn.disabled = true;
    try {
      await apiRequest(API.logout, { method: "POST" });
      window.location.replace("/index.html");
    } catch (error) {
      showToast(error.message, "error");
      DOM.logoutBtn.disabled = false;
    }
  });
}

// ─── Initialization ───────────────────────────────────────────────────────────

const auditSearchInput = document.getElementById("audit-search");
const auditRoleFilter = document.getElementById("audit-role-filter");
const auditEventsCount = document.getElementById("audit-events-count");
const auditEmptyRow = document.getElementById("audit-empty-row");

function filterAuditEvents() {
  const auditBody = document.getElementById("audit-logs-body");
  if (!auditBody) return;

  const query = (auditSearchInput?.value || "").trim().toLowerCase();
  const selectedRole = auditRoleFilter?.value || "all";
  const auditRows = Array.from(auditBody.querySelectorAll("tr[data-audit-role]"));
  let visibleCount = 0;

  auditRows.forEach((row) => {
    const matchesQuery = !query || row.textContent.toLowerCase().includes(query);
    const matchesRole = selectedRole === "all" || row.dataset.auditRole === selectedRole;
    const isVisible = matchesQuery && matchesRole;
    row.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  if (auditEventsCount) auditEventsCount.textContent = String(visibleCount).padStart(2, "0");
  if (auditEmptyRow) auditEmptyRow.hidden = visibleCount !== 0;
}

auditSearchInput?.addEventListener("input", filterAuditEvents);
auditRoleFilter?.addEventListener("change", filterAuditEvents);

let isLiveSyncingAdmin = false;

async function runAdminLiveSync() {
  if (isLiveSyncingAdmin) return;
  isLiveSyncingAdmin = true;
  try {
    // 1. Sync notifications & trigger sound alert if new ones arrive
    await loadNotifications();

    // 2. Silently sync active view data
    if (AppState.activeView === "appointments") {
      await loadAppointmentsData(true);
    } else if (AppState.activeView === "queue") {
      await loadQueueData(true);
    } else if (AppState.activeView === "overview") {
      await loadOverviewData();
    }
  } catch (e) {
    // ignore transient network errors
  } finally {
    isLiveSyncingAdmin = false;
  }
}

// ─── Clinic Settings Controller ──────────────────────────────────────────────

const CLINIC_SETTINGS_STORAGE_KEY = "carepoint_clinic_settings";
const DEFAULT_CLINIC_SETTINGS = {
  clinicName: "CarePoint Medical Clinic",
  operatingHours: "Monday – Saturday: 8:00 AM – 5:00 PM",
  clinicContact: "(02) 8123-4567 • desk@carepoint.local",
  clinicAddress: "Main Outpatient Building, Ground Floor",
  emergencyPolicy: "immediate",
  slotDuration: "30",
  autoPriority: true,
  allowWalkins: true
};

function getClinicSettingsElements() {
  return {
    form: document.getElementById("clinic-settings-form"),
    clinicName: document.getElementById("settings-clinic-name"),
    operatingHours: document.getElementById("settings-operating-hours"),
    clinicContact: document.getElementById("settings-clinic-contact"),
    clinicAddress: document.getElementById("settings-clinic-address"),
    emergencyPolicy: document.getElementById("settings-emergency-policy"),
    slotDuration: document.getElementById("settings-slot-duration"),
    soundAlerts: document.getElementById("settings-sound-alerts"),
    autoPriority: document.getElementById("settings-auto-priority"),
    allowWalkins: document.getElementById("settings-allow-walkins"),
    resetBtn: document.getElementById("btn-reset-settings"),
    statusPill: document.getElementById("settings-save-status"),
    statusText: document.getElementById("settings-status-text"),
    footerHint: document.getElementById("settings-footer-hint"),
    previewName: document.getElementById("preview-clinic-name"),
    previewAddress: document.getElementById("preview-clinic-address"),
    previewHours: document.getElementById("preview-operating-hours"),
    previewSlot: document.getElementById("preview-slot-duration"),
    previewEmergency: document.getElementById("preview-emergency-policy"),
    previewSound: document.getElementById("preview-sound-alerts"),
    previewPriorityChip: document.getElementById("preview-priority-chip"),
    previewWalkinChip: document.getElementById("preview-walkin-chip")
  };
}

function setClinicSettingsDirtyState(isDirty) {
  const els = getClinicSettingsElements();
  if (els.statusPill) {
    els.statusPill.classList.toggle("is-dirty", isDirty);
  }
  if (els.statusText) {
    els.statusText.textContent = isDirty ? "Unsaved changes" : "Preferences synced";
  }
  const footerText = els.footerHint?.querySelector("span");
  if (footerText) {
    footerText.textContent = isDirty
      ? "Review your changes and click Save settings."
      : "Preferences are synced on this device.";
  }
}

function syncClinicSettingsPreview() {
  const els = getClinicSettingsElements();
  if (!els.form) return;

  if (els.previewName) {
    els.previewName.textContent = els.clinicName?.value.trim() || DEFAULT_CLINIC_SETTINGS.clinicName;
  }
  if (els.previewAddress) {
    els.previewAddress.textContent = els.clinicAddress?.value.trim() || DEFAULT_CLINIC_SETTINGS.clinicAddress;
  }
  if (els.previewHours) {
    els.previewHours.textContent = els.operatingHours?.value.trim() || DEFAULT_CLINIC_SETTINGS.operatingHours;
  }
  if (els.previewSlot && els.slotDuration) {
    const selectedSlot = els.slotDuration.options[els.slotDuration.selectedIndex];
    els.previewSlot.textContent = selectedSlot ? selectedSlot.textContent : `${els.slotDuration.value} minutes`;
  }
  if (els.previewEmergency && els.emergencyPolicy) {
    const selectedPolicy = els.emergencyPolicy.options[els.emergencyPolicy.selectedIndex];
    els.previewEmergency.textContent = selectedPolicy ? selectedPolicy.textContent : els.emergencyPolicy.value;
  }
  if (els.previewSound && els.soundAlerts) {
    els.previewSound.textContent = els.soundAlerts.checked ? "Enabled" : "Muted";
  }
  if (els.previewPriorityChip && els.autoPriority) {
    const active = els.autoPriority.checked;
    els.previewPriorityChip.classList.toggle("is-on", active);
    els.previewPriorityChip.textContent = active ? "Auto-Priority ON" : "Auto-Priority OFF";
  }
  if (els.previewWalkinChip && els.allowWalkins) {
    const active = els.allowWalkins.checked;
    els.previewWalkinChip.classList.toggle("is-on", active);
    els.previewWalkinChip.textContent = active ? "Walk-ins ON" : "Walk-ins OFF";
  }
}

function applyClinicSettingsToForm(settings) {
  const els = getClinicSettingsElements();
  if (!els.form) return;

  if (els.clinicName) els.clinicName.value = settings.clinicName;
  if (els.operatingHours) els.operatingHours.value = settings.operatingHours;
  if (els.clinicContact) els.clinicContact.value = settings.clinicContact;
  if (els.clinicAddress) els.clinicAddress.value = settings.clinicAddress;
  if (els.emergencyPolicy) els.emergencyPolicy.value = settings.emergencyPolicy;
  if (els.slotDuration) els.slotDuration.value = settings.slotDuration;
  if (els.soundAlerts) els.soundAlerts.checked = notifSoundEnabled;
  if (els.autoPriority) els.autoPriority.checked = Boolean(settings.autoPriority);
  if (els.allowWalkins) els.allowWalkins.checked = Boolean(settings.allowWalkins);

  syncClinicSettingsPreview();
  setClinicSettingsDirtyState(false);
}

function setupClinicSettings() {
  const els = getClinicSettingsElements();
  if (!els.form) return;

  let initialSettings = { ...DEFAULT_CLINIC_SETTINGS };
  try {
    const stored = localStorage.getItem(CLINIC_SETTINGS_STORAGE_KEY);
    if (stored) {
      initialSettings = { ...DEFAULT_CLINIC_SETTINGS, ...JSON.parse(stored) };
    }
  } catch (e) {
    // Ignore invalid stored settings and fall back to defaults
  }

  applyClinicSettingsToForm(initialSettings);

  els.form.addEventListener("input", () => {
    syncClinicSettingsPreview();
    setClinicSettingsDirtyState(true);
  });

  els.form.addEventListener("change", () => {
    syncClinicSettingsPreview();
    setClinicSettingsDirtyState(true);
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!els.clinicName?.value.trim()) {
      showToast("Clinic name is required.", "error");
      els.clinicName?.focus();
      return;
    }

    const updated = {
      clinicName: els.clinicName.value.trim(),
      operatingHours: els.operatingHours?.value.trim() || DEFAULT_CLINIC_SETTINGS.operatingHours,
      clinicContact: els.clinicContact?.value.trim() || DEFAULT_CLINIC_SETTINGS.clinicContact,
      clinicAddress: els.clinicAddress?.value.trim() || DEFAULT_CLINIC_SETTINGS.clinicAddress,
      emergencyPolicy: els.emergencyPolicy?.value || DEFAULT_CLINIC_SETTINGS.emergencyPolicy,
      slotDuration: els.slotDuration?.value || DEFAULT_CLINIC_SETTINGS.slotDuration,
      autoPriority: Boolean(els.autoPriority?.checked),
      allowWalkins: Boolean(els.allowWalkins?.checked)
    };

    localStorage.setItem(CLINIC_SETTINGS_STORAGE_KEY, JSON.stringify(updated));

    if (els.soundAlerts) {
      notifSoundEnabled = Boolean(els.soundAlerts.checked);
      localStorage.setItem("carepoint_notif_sound", notifSoundEnabled);
      updateSoundToggleUI();
    }

    syncClinicSettingsPreview();
    setClinicSettingsDirtyState(false);
    showToast("Clinic settings saved successfully.", "success");
  });

  if (els.resetBtn) {
    els.resetBtn.addEventListener("click", () => {
      localStorage.removeItem(CLINIC_SETTINGS_STORAGE_KEY);
      notifSoundEnabled = true;
      localStorage.setItem("carepoint_notif_sound", "true");
      updateSoundToggleUI();
      applyClinicSettingsToForm(DEFAULT_CLINIC_SETTINGS);
      showToast("Default clinic settings restored.", "success");
    });
  }
}

async function initializeAdminDashboard() {
  const isAuthorized = await verifyAdminSession();
  if (!isAuthorized) return;

  setupNotificationListeners();
  updateSoundToggleUI();
  setupClinicSettings();
  loadNotifications();

  // Run live sync every 1 second (fast auto-update without refresh!)
  setInterval(runAdminLiveSync, 1000);

  // Determine initial view from URL hash
  const initialHash = window.location.hash.replace("#", "");
  const startView = (initialHash && ViewTitles[initialHash]) ? initialHash : "overview";

  navigateToView(startView);
  renderIcons();
}

initializeAdminDashboard();
