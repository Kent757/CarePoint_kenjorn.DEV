"use strict";

/**
 * CarePoint Staff Portal â€” Master SPA Controller
 * Handles single-page hash navigation, live queue management,
 * appointment review & processing, and registered patient search.
 */

// â”€â”€â”€ API Endpoints â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout",
  staffDashboard: "/api/staff/dashboard",
  staffPatients: "/api/staff/patients",
  queue: "/api/queue",
  allStatuses: "/api/queue/all-statuses",
  callNext: "/api/queue/call-next",
  completeQueue: (id) => `/api/queue/${encodeURIComponent(id)}/complete`,
  notifications: "/api/staff/notifications",
  notificationRead: (id) => `/api/staff/notifications/${encodeURIComponent(id)}/read`,
  notificationsReadAll: "/api/staff/notifications/read-all",
  appointments: "/api/admin/appointments",
  appointmentStatus: (id) => `/api/admin/appointments/${encodeURIComponent(id)}/status`
};

// â”€â”€â”€ Priority Mapping â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const PRIORITY_CONFIG = {
  1: { label: "1 â€” Emergency", tagClass: "priority-emergency", short: "Emergency" },
  2: { label: "2 â€” Senior Citizen", tagClass: "priority-senior", short: "Senior" },
  3: { label: "3 â€” PWD", tagClass: "priority-pwd", short: "PWD" },
  4: { label: "4 â€” Regular", tagClass: "priority-regular", short: "Regular" }
};

// â”€â”€â”€ App State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const AppState = {
  currentUser: null,
  activeView: "overview",
  allAppointments: [],
  allQueueEntries: [],
  currentServing: null,
  notifications: [],
  notificationUnreadCount: 0
};

let lastKnownStaffUnreadCount = -1;

// â”€â”€â”€ DOM References â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const DOM = {
  layout: document.getElementById("staff-layout"),
  sidebar: document.getElementById("staff-sidebar"),
  toggleSidebarBtn: document.getElementById("btn-toggle-sidebar"),
  pageTitle: document.getElementById("topbar-page-title"),
  toastMessage: document.getElementById("staff-toast-message"),
  logoutBtn: document.getElementById("logout-button"),
  notificationButton: document.getElementById("staff-notifications-button"),
  notificationPanel: document.getElementById("staff-notifications-panel"),
  notificationCount: document.getElementById("staff-notification-count"),
  notificationSummary: document.getElementById("staff-notification-summary"),
  notificationList: document.getElementById("staff-notification-list"),
  notificationReadAll: document.getElementById("staff-notifications-read-all"),
  soundToggleBtn: document.getElementById("staff-btn-toggle-sound"),
  soundBtnText: document.getElementById("staff-sound-btn-text"),

  // User Profile
  sidebarStaffName: document.getElementById("sidebar-staff-name"),
  sidebarStaffRole: document.getElementById("sidebar-staff-role"),
  sidebarAvatarInitial: document.getElementById("sidebar-avatar-initial"),
  topbarStaffName: document.getElementById("topbar-staff-name"),
  topbarAvatarInitial: document.getElementById("topbar-avatar-initial"),
  bannerStaffName: document.getElementById("banner-staff-name"),
  topbarProfileBtn: document.getElementById("topbar-profile-btn"),
  sidebarProfileCard: document.getElementById("sidebar-profile-card"),
  profileIncompleteDot: document.getElementById("profile-incomplete-dot"),

  // Overview
  statTodayAppointments: document.getElementById("stat-today-appointments"),
  statWaitingQueue: document.getElementById("stat-waiting-queue"),
  statCurrentlyServing: document.getElementById("stat-currently-serving"),
  statCompletedToday: document.getElementById("stat-completed-today"),
  overviewQueueBody: document.getElementById("overview-queue-body"),
  overviewAppmtPending: document.getElementById("overview-appmt-pending"),
  overviewAppmtApproved: document.getElementById("overview-appmt-approved"),
  overviewAppmtCompleted: document.getElementById("overview-appmt-completed"),
  overviewAppmtCancelled: document.getElementById("overview-appmt-cancelled"),
  systemLastUpdated: document.getElementById("system-last-updated"),
  quickManageQueue: document.getElementById("quick-manage-queue"),
  quickRegisterWalkin: document.getElementById("quick-register-walkin"),
  quickViewAppointments: document.getElementById("quick-view-appointments"),
  quickSearchPatients: document.getElementById("quick-search-patients"),

  // Queue View
  servingBanner: document.getElementById("serving-banner"),
  servingPatientName: document.getElementById("serving-patient-name"),
  servingBannerDetails: document.getElementById("serving-banner-details"),
  servingQueueBadge: document.getElementById("serving-queue-badge"),
  servingPriorityTag: document.getElementById("serving-priority-tag"),
  servingTimeInfo: document.getElementById("serving-time-info"),
  btnCompleteConsultation: document.getElementById("btn-complete-consultation"),
  btnCallNext: document.getElementById("btn-call-next"),
  btnOpenWalkinForm: document.getElementById("btn-open-walkin-form"),
  btnRefreshQueue: document.getElementById("btn-refresh-queue"),
  queueWaitingBadge: document.getElementById("queue-waiting-badge"),
  queueRegBox: document.getElementById("queue-reg-box"),
  btnCloseWalkinBox: document.getElementById("btn-close-walkin-box"),
  queueForm: document.getElementById("queue-form"),
  patientNameInput: document.getElementById("patient-name-input"),
  priorityInput: document.getElementById("priority-input"),
  registerButton: document.getElementById("register-button"),
  queueFormMessage: document.getElementById("queue-form-message"),
  queuePriorityFilter: document.getElementById("queue-priority-filter"),
  queueSearchInput: document.getElementById("queue-search-input"),
  queueTableBody: document.getElementById("queue-table-body"),

  // Appointments View
  appointmentFilter: document.getElementById("appointment-filter"),
  appointmentSearchInput: document.getElementById("appointment-search-input"),
  appointmentCount: document.getElementById("appointment-count"),
  refreshAppointmentsBtn: document.getElementById("refresh-appointments"),
  appointmentMessage: document.getElementById("appointment-message"),
  appointmentsTableBody: document.getElementById("appointments-table-body"),

  // Patients View
  patientCountBadge: document.getElementById("patient-count-badge"),
  patientSearchInput: document.getElementById("patient-search-input"),
  patientSearchButton: document.getElementById("patient-search-button"),
  patientClearButton: document.getElementById("patient-clear-button"),
  patientSearchResults: document.getElementById("patient-search-results"),

  // Modal
  modalWalkin: document.getElementById("modal-walkin"),
  btnCloseWalkinModal: document.getElementById("btn-close-walkin-modal"),
  btnCancelWalkinModal: document.getElementById("btn-cancel-walkin-modal"),
  modalQueueForm: document.getElementById("modal-queue-form"),
  modalPatientName: document.getElementById("modal-patient-name"),
  modalPrioritySelect: document.getElementById("modal-priority-select"),
  modalQueueMsg: document.getElementById("modal-queue-msg"),
  btnSubmitWalkinModal: document.getElementById("btn-submit-walkin-modal")
};

// â”€â”€â”€ Utilities â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function formatDate(value) {
  if (!value) return "â€”";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return d.toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit"
  });
}

function formatTimeOnly(value) {
  if (!value) return "â€”";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "â€”";
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatStaffNotificationTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

async function loadStaffNotifications() {
  try {
    const result = await apiRequest(API.notifications);
    AppState.notifications = Array.isArray(result.notifications) ? result.notifications : [];
    AppState.notificationUnreadCount = Number(result.unreadCount) || 0;
    if (
      lastKnownStaffUnreadCount >= 0 &&
      AppState.notificationUnreadCount > lastKnownStaffUnreadCount
    ) {
      playStaffChime();
    }
    lastKnownStaffUnreadCount = AppState.notificationUnreadCount;
    if (DOM.notificationCount) {
      DOM.notificationCount.textContent = AppState.notificationUnreadCount > 99 ? "99+" : String(AppState.notificationUnreadCount);
      DOM.notificationCount.hidden = AppState.notificationUnreadCount === 0;
    }
    if (DOM.notificationSummary) {
      DOM.notificationSummary.textContent = AppState.notificationUnreadCount
        ? `${AppState.notificationUnreadCount} unread appointment request${AppState.notificationUnreadCount === 1 ? "" : "s"}`
        : "You’re all caught up.";
    }
    renderStaffNotifications();
  } catch (error) {
    console.warn("Could not load staff notifications:", error.message);
  }
}

function renderStaffNotifications() {
  if (!DOM.notificationList) return;
  if (!AppState.notifications.length) {
    DOM.notificationList.innerHTML = '<p class="staff-notification-empty">No appointment requests yet.</p>';
    return;
  }
  DOM.notificationList.innerHTML = AppState.notifications.map((item) => `
    <button class="staff-notification-item ${item.isRead ? "" : "unread"}" type="button" data-notification-id="${escapeHTML(item._id)}">
      <span class="staff-notification-icon"><i data-lucide="calendar-clock"></i></span>
      <span class="staff-notification-copy">
        <span class="staff-notification-title">${escapeHTML(item.title)}</span>
        <span class="staff-notification-message">${escapeHTML(item.message)}</span>
        <span class="staff-notification-time">${escapeHTML(formatStaffNotificationTime(item.createdAt))}</span>
      </span>
    </button>
  `).join("");
  refreshIcons();
}

function setupStaffNotifications() {
  updateStaffSoundToggleUI();

  DOM.soundToggleBtn?.addEventListener("click", (event) => {
    event.stopPropagation();
    const nextEnabled = !isStaffSoundEnabled();
    window.CarePointNotificationSound?.setEnabled(nextEnabled);
    window.CarePointNotificationSound?.unlock();
    updateStaffSoundToggleUI();
    if (nextEnabled) {
      window.CarePointNotificationSound?.play();
    }
    showToast(nextEnabled ? "Notification sound enabled." : "Notification sound muted.", "success");
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "carepoint_notif_sound") {
      updateStaffSoundToggleUI();
    }
  });

  DOM.notificationButton?.addEventListener("click", () => {
    window.CarePointNotificationSound?.unlock();
    const opening = DOM.notificationPanel.hidden;
    DOM.notificationPanel.hidden = !opening;
    DOM.notificationButton.setAttribute("aria-expanded", String(opening));
    if (opening) loadStaffNotifications();
  });

  DOM.notificationReadAll?.addEventListener("click", async () => {
    if (!AppState.notificationUnreadCount) return;
    try {
      await apiRequest(API.notificationsReadAll, { method: "PATCH" });
      AppState.notifications.forEach((item) => { item.isRead = true; });
      AppState.notificationUnreadCount = 0;
      if (DOM.notificationCount) DOM.notificationCount.hidden = true;
      if (DOM.notificationSummary) DOM.notificationSummary.textContent = "You’re all caught up.";
      renderStaffNotifications();
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  DOM.notificationList?.addEventListener("click", async (event) => {
    const element = event.target.closest("[data-notification-id]");
    if (!element) return;
    const item = AppState.notifications.find((notification) => notification._id === element.dataset.notificationId);
    if (item && !item.isRead) {
      try {
        await apiRequest(API.notificationRead(item._id), { method: "PATCH" });
        item.isRead = true;
        AppState.notificationUnreadCount = Math.max(0, AppState.notificationUnreadCount - 1);
      } catch (error) {
        showToast(error.message, "error");
      }
    }
    DOM.notificationPanel.hidden = true;
    DOM.notificationButton.setAttribute("aria-expanded", "false");
    navigateTo("appointments");
  });

  document.addEventListener("click", (event) => {
    if (DOM.notificationPanel && !DOM.notificationPanel.hidden && !event.target.closest(".staff-notification-wrap")) {
      DOM.notificationPanel.hidden = true;
      DOM.notificationButton?.setAttribute("aria-expanded", "false");
    }
  });
}

let toastTimer = null;
function showToast(message, type = "success") {
  if (!DOM.toastMessage) return;
  clearTimeout(toastTimer);
  DOM.toastMessage.textContent = message;
  DOM.toastMessage.className = `staff-toast-message show ${type}`;
  toastTimer = setTimeout(() => {
    DOM.toastMessage.className = "staff-toast-message";
  }, 3500);
}

function redirectToLogin() {
  window.location.replace("/index.html");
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

  if (response.status === 401) {
    redirectToLogin();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }

  return result;
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

// â”€â”€â”€ Single-Page Application (SPA) Router â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const VIEW_TITLES = {
  overview: "Dashboard Overview",
  queue: "Queue Management",
  appointments: "Appointment Management",
  patients: "Patient Search"
};

function navigateTo(viewName, updateHash = true) {
  const targetView = VIEW_TITLES[viewName] ? viewName : "overview";
  AppState.activeView = targetView;

  if (updateHash && window.location.hash !== `#${targetView}`) {
    window.location.hash = `#${targetView}`;
  }

  // Update topbar title
  if (DOM.pageTitle) {
    DOM.pageTitle.textContent = VIEW_TITLES[targetView];
  }

  // Update sidebar active classes
  document.querySelectorAll(".staff-nav-item").forEach((item) => {
    if (item.dataset.view === targetView) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  // Switch visible section
  document.querySelectorAll(".tab-view").forEach((section) => {
    if (section.id === `view-${targetView}`) {
      section.classList.add("active");
    } else {
      section.classList.remove("active");
    }
  });

  // Close mobile sidebar if open
  if (DOM.layout) {
    DOM.layout.classList.remove("mobile-sidebar-open");
  }

  // Load view data
  if (targetView === "overview") {
    loadOverviewData();
  } else if (targetView === "queue") {
    loadQueueData();
  } else if (targetView === "appointments") {
    loadAppointmentsData();
  } else if (targetView === "patients") {
    loadPatientsCount();
    executePatientSearch();
  }

  refreshIcons();
}

function handleHashChange() {
  const rawHash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  navigateTo(rawHash || "overview", false);
}

// â”€â”€â”€ Authentication & User Profile â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function verifyStaffSession() {
  try {
    const result = await apiRequest(API.me);
    const user = result.data;

    if (!user || !["Admin", "Staff"].includes(user.role)) {
      window.location.replace(user?.role === "Patient" ? "/patient.html" : "/index.html");
      return false;
    }

    syncStaffProfileUI(user);

    return true;
  } catch (err) {
    console.error("Session verification failed:", err.message);
    redirectToLogin();
    return false;
  }
}

function syncStaffProfileUI(user) {
  if (!user) return;
  AppState.currentUser = user;

  const displayName = user.fullName || "Staff Member";
  const initial = (displayName.trim()[0] || "S").toUpperCase();

  if (DOM.sidebarStaffName) DOM.sidebarStaffName.textContent = displayName;
  if (DOM.sidebarStaffRole) {
    DOM.sidebarStaffRole.textContent = user.specialization
      ? user.specialization
      : `${user.role} Account`;
  }
  if (DOM.topbarStaffName) DOM.topbarStaffName.textContent = displayName;
  if (DOM.bannerStaffName) DOM.bannerStaffName.textContent = displayName.split(" ")[0] || displayName;

  if (window.CarePointProfile) {
    window.CarePointProfile.renderAvatar(DOM.sidebarAvatarInitial, user, initial);
    window.CarePointProfile.renderAvatar(DOM.topbarAvatarInitial, user, initial);
    if (DOM.profileIncompleteDot) {
      DOM.profileIncompleteDot.classList.toggle("visible", window.CarePointProfile.isProfileIncomplete(user));
    }
  } else {
    if (DOM.sidebarAvatarInitial) DOM.sidebarAvatarInitial.textContent = initial;
    if (DOM.topbarAvatarInitial) DOM.topbarAvatarInitial.textContent = initial;
  }
}

function openStaffProfileEditor() {
  if (!window.CarePointProfile || !AppState.currentUser) return;
  window.CarePointProfile.openMyProfile(AppState.currentUser, (updatedUser) => {
    syncStaffProfileUI(updatedUser);
    showToast("Profile updated successfully!", "success");
  });
}

// â”€â”€â”€ View 1: Overview â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function loadOverviewData() {
  try {
    const result = await apiRequest(API.staffDashboard);
    const data = result.data || {};

    // 4 Main Stat Cards
    if (DOM.statTodayAppointments) {
      DOM.statTodayAppointments.textContent = data.todayAppointments ?? 0;
    }
    if (DOM.statWaitingQueue) {
      DOM.statWaitingQueue.textContent = data.waitingCount ?? 0;
    }
    if (DOM.statCurrentlyServing) {
      DOM.statCurrentlyServing.textContent = data.servingCount ?? 0;
    }
    if (DOM.statCompletedToday) {
      DOM.statCompletedToday.textContent = data.completedToday ?? 0;
    }

    // Appointment Summary Breakdown Mini Cards
    const appmts = data.appointments || {};
    if (DOM.overviewAppmtPending) DOM.overviewAppmtPending.textContent = appmts.pending ?? 0;
    if (DOM.overviewAppmtApproved) DOM.overviewAppmtApproved.textContent = appmts.approved ?? 0;
    if (DOM.overviewAppmtCompleted) DOM.overviewAppmtCompleted.textContent = appmts.completed ?? 0;
    if (DOM.overviewAppmtCancelled) DOM.overviewAppmtCancelled.textContent = appmts.cancelled ?? 0;

    // Active Queue Preview Table
    const recentQueue = Array.isArray(data.recentQueue) ? data.recentQueue : [];
    if (DOM.overviewQueueBody) {
      if (!recentQueue.length) {
        DOM.overviewQueueBody.innerHTML = `
          <tr>
            <td colspan="5" class="empty-state" style="text-align: center; padding: 32px 16px; color: var(--staff-text-muted);">
              No patients currently waiting in queue.
            </td>
          </tr>
        `;
      } else {
        DOM.overviewQueueBody.innerHTML = recentQueue.map((item) => {
          const pr = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG[4];
          return `
            <tr>
              <td><strong>#${escapeHTML(item.queueNumber)}</strong></td>
              <td>${escapeHTML(item.patientName)}</td>
              <td><span class="priority-tag ${pr.tagClass}">${pr.short}</span></td>
              <td><span class="status-pill status-waiting">Waiting</span></td>
              <td>${formatTimeOnly(item.createdAt)}</td>
            </tr>
          `;
        }).join("");
      }
    }

    // System Status
    if (DOM.systemLastUpdated) {
      DOM.systemLastUpdated.textContent = formatTimeOnly(new Date());
    }

    refreshIcons();
  } catch (err) {
    console.error("Overview data load error:", err.message);
  }
}

// â”€â”€â”€ Sound System â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

let lastStaffChimeAt = 0;
let hasLoadedStaffQueueOnce = false;
let knownWaitingQueueIds = new Set();

function isStaffSoundEnabled() {
  return window.CarePointNotificationSound ? window.CarePointNotificationSound.isEnabled() : true;
}

function updateStaffSoundToggleUI() {
  const enabled = isStaffSoundEnabled();
  if (DOM.soundToggleBtn) {
    DOM.soundToggleBtn.classList.toggle("sound-active", enabled);
    DOM.soundToggleBtn.classList.toggle("sound-muted", !enabled);
    DOM.soundToggleBtn.setAttribute("aria-pressed", String(enabled));
    const iconEl = DOM.soundToggleBtn.querySelector("i, svg");
    if (iconEl) {
      iconEl.setAttribute("data-lucide", enabled ? "volume-2" : "volume-x");
    }
  }
  if (DOM.soundBtnText) {
    DOM.soundBtnText.textContent = enabled ? "Sound ON" : "Sound OFF";
  }
  refreshIcons();
}

function playStaffChime() {
  if (!isStaffSoundEnabled()) return;
  const now = Date.now();
  if (now - lastStaffChimeAt < 900) return;
  lastStaffChimeAt = now;
  window.CarePointNotificationSound?.play();
}

function processStaffWaitingQueueSound(waitingList, silent) {
  const list = Array.isArray(waitingList) ? waitingList : [];
  const nextIds = new Set(list.map((item) => item && item._id).filter(Boolean));

  if (!hasLoadedStaffQueueOnce) {
    hasLoadedStaffQueueOnce = true;
    knownWaitingQueueIds = nextIds;
    return;
  }

  let hasNewWaitingPatient = false;
  for (const id of nextIds) {
    if (!knownWaitingQueueIds.has(id)) {
      hasNewWaitingPatient = true;
      break;
    }
  }

  knownWaitingQueueIds = nextIds;

  if (silent && hasNewWaitingPatient) {
    playStaffChime();
    showToast("New patient added to queue!", "info");
  }
}

// â”€â”€â”€ View 2: Queue Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function loadQueueData(silent = false) {
  if (DOM.queueTableBody && !silent) {
    DOM.queueTableBody.innerHTML = `
      <tr><td colspan="6" class="empty-state">Loading queue data...</td></tr>
    `;
  }

  try {
    const [queueRes, allStatusesRes] = await Promise.all([
      apiRequest(API.queue),
      apiRequest(API.allStatuses)
    ]);

    const waitingQueue = Array.isArray(queueRes.data) ? queueRes.data : [];
    const allStatuses = Array.isArray(allStatusesRes.data) ? allStatusesRes.data : [];

    const queueHash = JSON.stringify(waitingQueue) + JSON.stringify(allStatuses);
    if (!silent || queueHash !== AppState._lastQueueHash) {
      AppState._lastQueueHash = queueHash;
      AppState.allQueueEntries = waitingQueue;

      // Determine currently serving patient
      const currentlyServing = allStatuses.find((p) => p.status === "Serving") || null;
      AppState.currentServing = currentlyServing;
      renderServingBanner(currentlyServing);

      // Update queue waiting badge
      if (DOM.queueWaitingBadge) {
        DOM.queueWaitingBadge.textContent = `${waitingQueue.length} Patient${waitingQueue.length === 1 ? "" : "s"} Waiting`;
      }

      renderQueueTable();
      processStaffWaitingQueueSound(waitingQueue, silent);
    }
  } catch (err) {
    console.error("Queue data load error:", err.message);
    if (DOM.queueTableBody && !silent) {
      DOM.queueTableBody.innerHTML = `
        <tr><td colspan="6" class="empty-state">Failed to load queue: ${escapeHTML(err.message)}</td></tr>
      `;
    }
  }
}

function renderServingBanner(patient) {
  if (!DOM.servingPatientName) return;

  if (patient) {
    const pr = PRIORITY_CONFIG[patient.priority] || PRIORITY_CONFIG[4];
    DOM.servingPatientName.textContent = patient.patientName || "Unknown Patient";
    
    if (DOM.servingBannerDetails) {
      DOM.servingBannerDetails.style.display = "flex";
    }
    if (DOM.servingQueueBadge) {
      DOM.servingQueueBadge.textContent = `Queue #${patient.queueNumber}`;
    }
    if (DOM.servingPriorityTag) {
      DOM.servingPriorityTag.className = `priority-tag ${pr.tagClass}`;
      DOM.servingPriorityTag.textContent = pr.label;
    }
    if (DOM.servingTimeInfo) {
      DOM.servingTimeInfo.textContent = `Started: ${formatTimeOnly(patient.updatedAt || patient.createdAt)}`;
    }
    if (DOM.btnCompleteConsultation) {
      DOM.btnCompleteConsultation.style.display = "inline-flex";
    }
  } else {
    DOM.servingPatientName.textContent = "No patient currently being served";
    if (DOM.servingBannerDetails) {
      DOM.servingBannerDetails.style.display = "none";
    }
    if (DOM.btnCompleteConsultation) {
      DOM.btnCompleteConsultation.style.display = "none";
    }
  }

  refreshIcons();
}

function renderQueueTable() {
  if (!DOM.queueTableBody) return;

  const priorityFilter = DOM.queuePriorityFilter ? DOM.queuePriorityFilter.value : "All";
  const searchQuery = (DOM.queueSearchInput ? DOM.queueSearchInput.value : "").trim().toLowerCase();

  let filtered = AppState.allQueueEntries.slice();

  if (priorityFilter !== "All") {
    const filterNum = Number(priorityFilter);
    filtered = filtered.filter((p) => p.priority === filterNum);
  }

  if (searchQuery) {
    filtered = filtered.filter((p) =>
      String(p.patientName || "").toLowerCase().includes(searchQuery) ||
      String(p.queueNumber || "").includes(searchQuery)
    );
  }

  if (!filtered.length) {
    DOM.queueTableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state" style="text-align: center; padding: 40px 16px; color: var(--staff-text-muted);">
          No waiting patients found matching the selected criteria.
        </td>
      </tr>
    `;
    return;
  }

  DOM.queueTableBody.innerHTML = filtered.map((item) => {
    const pr = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG[4];
    return `
      <tr>
        <td><strong>#${escapeHTML(item.queueNumber)}</strong></td>
        <td><strong>${escapeHTML(item.patientName)}</strong></td>
        <td><span class="priority-tag ${pr.tagClass}">${pr.label}</span></td>
        <td>${formatTimeOnly(item.createdAt)}</td>
        <td><span class="status-pill status-waiting">Waiting</span></td>
        <td>
          <button
            type="button"
            class="action-btn-small btn-complete"
            data-queue-call-id="${escapeHTML(item._id)}"
            title="Call this patient next"
          >
            <i data-lucide="bell"></i>
            <span>Call Next</span>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  refreshIcons();
}

// Queue Actions
async function handleCallNext() {
  if (!DOM.btnCallNext) return;
  DOM.btnCallNext.disabled = true;
  const originalHtml = DOM.btnCallNext.innerHTML;
  DOM.btnCallNext.innerHTML = '<span>Calling patient...</span>';

  try {
    const result = await apiRequest(API.callNext, { method: "POST" });
    const patient = result.data;
    showToast(`Now serving: ${patient.patientName} (Queue #${patient.queueNumber})`, "success");
    await Promise.all([loadQueueData(), loadOverviewData()]);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    DOM.btnCallNext.disabled = false;
    DOM.btnCallNext.innerHTML = originalHtml;
    refreshIcons();
  }
}

// Global hook for calling directly
window.callPatientDirectly = async function(_id) {
  await handleCallNext();
};

async function handleCompleteConsultation() {
  if (!AppState.currentServing) return;

  const confirmed = window.confirm(`Mark consultation as completed for ${AppState.currentServing.patientName}?`);
  if (!confirmed) return;

  if (DOM.btnCompleteConsultation) {
    DOM.btnCompleteConsultation.disabled = true;
  }

  try {
    await apiRequest(API.completeQueue(AppState.currentServing._id), { method: "PATCH" });
    showToast(`Consultation for ${AppState.currentServing.patientName} completed successfully.`, "success");
    AppState.currentServing = null;
    await Promise.all([loadQueueData(), loadOverviewData()]);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    if (DOM.btnCompleteConsultation) {
      DOM.btnCompleteConsultation.disabled = false;
    }
  }
}

async function registerWalkinPatient(patientName, priority, messageEl, resetFormCallback) {
  if (!patientName.trim()) {
    if (messageEl) {
      messageEl.textContent = "Please provide the patient's full name.";
      messageEl.className = "auth-message error";
    }
    return false;
  }

  const prioNum = Number(priority);
  if (![1, 2, 3, 4].includes(prioNum)) {
    if (messageEl) {
      messageEl.textContent = "Please select a valid priority category.";
      messageEl.className = "auth-message error";
    }
    return false;
  }

  try {
    const result = await apiRequest(API.queue, {
      method: "POST",
      body: JSON.stringify({ patientName: patientName.trim(), priority: prioNum })
    });

    const queueEntry = result.data;
    showToast(`Patient registered! Assigned Queue #${queueEntry.queueNumber}.`, "success");

    if (messageEl) {
      messageEl.textContent = `Registered! Queue #${queueEntry.queueNumber}.`;
      messageEl.className = "auth-message success";
    }

    if (resetFormCallback) resetFormCallback();

    await Promise.all([loadQueueData(), loadOverviewData()]);
    return true;
  } catch (err) {
    if (messageEl) {
      messageEl.textContent = err.message;
      messageEl.className = "auth-message error";
    }
    showToast(err.message, "error");
    return false;
  }
}

// â”€â”€â”€ View 3: Appointments â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function loadAppointmentsData(silent = false) {
  if (DOM.appointmentsTableBody && !silent) {
    DOM.appointmentsTableBody.innerHTML = `
      <tr><td colspan="5" class="empty-state">Loading appointments...</td></tr>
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

      if (silent && prevCount > 0 && newAppointments.length > prevCount) {
        playStaffChime();
        showToast("ðŸ”” New appointment request received!", "info");
      }
    }
  } catch (err) {
    console.error("Appointments load error:", err.message);
    if (DOM.appointmentsTableBody && !silent) {
      DOM.appointmentsTableBody.innerHTML = `
        <tr><td colspan="5" class="empty-state">Failed to load appointments: ${escapeHTML(err.message)}</td></tr>
      `;
    }
  }
}

function renderAppointmentsTable() {
  if (!DOM.appointmentsTableBody) return;

  const statusFilter = DOM.appointmentFilter ? DOM.appointmentFilter.value : "All";
  const search = (DOM.appointmentSearchInput ? DOM.appointmentSearchInput.value : "").trim().toLowerCase();

  let filtered = AppState.allAppointments.slice();

  if (statusFilter !== "All") {
    filtered = filtered.filter((a) => a.status === statusFilter);
  }

  if (search) {
    filtered = filtered.filter((a) => {
      const patient = a.patient || {};
      const name = String(patient.fullName || "").toLowerCase();
      const email = String(patient.email || "").toLowerCase();
      const reason = String(a.reason || "").toLowerCase();
      return name.includes(search) || email.includes(search) || reason.includes(search);
    });
  }

  if (DOM.appointmentCount) {
    DOM.appointmentCount.textContent = `${filtered.length} appointment${filtered.length === 1 ? "" : "s"}`;
  }

  if (!filtered.length) {
    DOM.appointmentsTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state" style="text-align: center; padding: 40px 16px; color: var(--staff-text-muted);">
          No appointments found matching the selected filter.
        </td>
      </tr>
    `;
    return;
  }

  const STATUS_PILLS = {
    Pending: '<span class="status-pill status-pending">Pending</span>',
    Approved: '<span class="status-pill status-approved">Approved</span>',
    Completed: '<span class="status-pill status-completed">Completed</span>',
    Cancelled: '<span class="status-pill status-cancelled">Cancelled</span>'
  };

  DOM.appointmentsTableBody.innerHTML = filtered.map((a) => {
    const patient = a.patient || {};
    const avatarMarkup = window.CarePointProfile
      ? window.CarePointProfile.avatarHtml(patient)
      : "";
    const status = a.status || "Pending";
    const statusHtml = STATUS_PILLS[status] || `<span class="status-pill">${escapeHTML(status)}</span>`;

    let actionsHtml = '<span style="font-size: 12px; color: var(--staff-text-light);">No actions</span>';

    if (status === "Pending") {
      actionsHtml = `
        <div style="display: flex; gap: 8px; align-items: center;">
          <button
            type="button"
            class="action-btn-small btn-approve"
            data-appointment-id="${escapeHTML(a._id)}"
            data-appointment-status="Approved"
          >
            <i data-lucide="check"></i>
            <span>Approve</span>
          </button>
          <button
            type="button"
            class="action-btn-small btn-cancel"
            data-appointment-id="${escapeHTML(a._id)}"
            data-appointment-status="Cancelled"
          >
            <i data-lucide="x"></i>
            <span>Cancel</span>
          </button>
        </div>
      `;
    } else if (status === "Approved") {
      actionsHtml = `
        <div style="display: flex; gap: 8px; align-items: center;">
          <button
            type="button"
            class="action-btn-small btn-complete"
            data-appointment-id="${escapeHTML(a._id)}"
            data-appointment-status="Completed"
          >
            <i data-lucide="check-check"></i>
            <span>Complete</span>
          </button>
          <button
            type="button"
            class="action-btn-small btn-cancel"
            data-appointment-id="${escapeHTML(a._id)}"
            data-appointment-status="Cancelled"
          >
            <i data-lucide="x"></i>
            <span>Cancel</span>
          </button>
        </div>
      `;
    }

    return `
      <tr>
        <td>
          <div class="cp-row-user">
            ${avatarMarkup}
            <div>
              <div style="font-weight: 600; color: var(--staff-text-main);">${escapeHTML(patient.fullName || "Unregistered")}</div>
              <div style="font-size: 11.5px; color: var(--staff-text-muted);">${escapeHTML(patient.email || patient.phone || "—")}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight: 500;">${formatDate(a.appointmentDate)}</div>
        </td>
        <td style="max-width: 280px; line-height: 1.4; color: #334155;">
          ${escapeHTML(a.reason || "â€”")}
        </td>
        <td>${statusHtml}</td>
        <td>${actionsHtml}</td>
      </tr>
    `;
  }).join("");

  refreshIcons();
}

window.updateAppointmentStatus = async function(id, newStatus) {
  const confirmed = window.confirm(`Change appointment status to "${newStatus}"?`);
  if (!confirmed) return;

  try {
    await apiRequest(API.appointmentStatus(id), {
      method: "PATCH",
      body: JSON.stringify({ status: newStatus })
    });

    showToast(`Appointment status updated to ${newStatus}.`, "success");
    await Promise.all([loadAppointmentsData(), loadOverviewData()]);
  } catch (err) {
    showToast(err.message, "error");
  }
};

// â”€â”€â”€ View 4: Patient Search â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function loadPatientsCount() {
  try {
    const result = await apiRequest(`${API.staffPatients}?search=`);
    if (DOM.patientCountBadge) {
      DOM.patientCountBadge.textContent = `${result.totalCount ?? result.count ?? 0} Registered Patients`;
    }
  } catch (err) {
    console.warn("Could not load total patient count:", err.message);
  }
}

async function executePatientSearch() {
  if (!DOM.patientSearchInput || !DOM.patientSearchResults) return;
  const query = DOM.patientSearchInput.value.trim();

  DOM.patientSearchResults.innerHTML = `
    <div style="padding: 32px; text-align: center; color: var(--staff-text-muted);">
      ${query ? "Searching patient records..." : "Loading all patient records..."}
    </div>
  `;

  try {
    const result = await apiRequest(`${API.staffPatients}?search=${encodeURIComponent(query)}`);
    const patients = Array.isArray(result.data) ? result.data : [];

    if (!patients.length) {
      DOM.patientSearchResults.innerHTML = `
        <div class="staff-empty-state">
          <div class="empty-icon-circle">
            <i data-lucide="user-x"></i>
          </div>
          <h4 class="empty-title">${query ? "No Matching Patients Found" : "No Patients Registered Yet"}</h4>
          <p class="empty-desc">${query ? `No registered patients matched "${escapeHTML(query)}". Try another search term.` : "Registered patient records will appear here."}</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    DOM.patientSearchResults.innerHTML = `
      <div class="staff-table-container" style="border: none; border-radius: 0;">
        <table class="staff-data-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Contact &amp; Email</th>
              <th>Age / Gender / Address</th>
              <th>Registration Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${patients.map((p) => {
              const avatarMarkup = window.CarePointProfile ? window.CarePointProfile.avatarHtml(p) : "";
              const ageStr = p.age !== null && p.age !== undefined ? `${p.age} yrs` : "â€”";
              const genderStr = p.gender || "â€”";
              const addrStr = p.address || "No address";
              return `
              <tr>
                <td>
                  <div class="cp-row-user">
                    ${avatarMarkup}
                    <strong>${escapeHTML(p.fullName)}</strong>
                  </div>
                </td>
                <td>
                  <div>${escapeHTML(p.phone || "No phone")}</div>
                  <small style="color: var(--staff-text-muted);">${escapeHTML(p.email)}</small>
                </td>
                <td>
                  <div>${escapeHTML(ageStr)} &bull; ${escapeHTML(genderStr)}</div>
                  <small style="color: var(--staff-text-muted);">${escapeHTML(addrStr)}</small>
                </td>
                <td>${formatDate(p.createdAt)}</td>
                <td>
                  <span class="status-pill status-approved">
                    <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#059669;"></span>
                    Active
                  </span>
                </td>
              </tr>
            `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;

    refreshIcons();
  } catch (err) {
    DOM.patientSearchResults.innerHTML = `
      <div style="padding: 32px; text-align: center; color: #dc2626;">
        Search error: ${escapeHTML(err.message)}
      </div>
    `;
  }
}

// â”€â”€â”€ Modal & Form Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function openWalkinModal() {
  if (DOM.modalWalkin) {
    DOM.modalWalkin.classList.add("open");
    if (DOM.modalPatientName) {
      DOM.modalPatientName.value = "";
      DOM.modalPatientName.focus();
    }
    if (DOM.modalQueueMsg) {
      DOM.modalQueueMsg.textContent = "";
      DOM.modalQueueMsg.className = "auth-message";
    }
    refreshIcons();
  }
}

function closeWalkinModal() {
  if (DOM.modalWalkin) {
    DOM.modalWalkin.classList.remove("open");
  }
}

// â”€â”€â”€ Event Listeners â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function setupEventListeners() {
  // Hash Routing
  window.addEventListener("hashchange", handleHashChange);

  // Sidebar navigation clicks
  document.querySelectorAll(".staff-nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const view = item.dataset.view;
      if (view) {
        navigateTo(view);
      }
    });
  });

  // Profile Editor
  if (DOM.topbarProfileBtn) {
    DOM.topbarProfileBtn.addEventListener("click", openStaffProfileEditor);
  }
  if (DOM.sidebarProfileCard) {
    DOM.sidebarProfileCard.addEventListener("click", openStaffProfileEditor);
  }

  // Mobile sidebar toggle
  if (DOM.toggleSidebarBtn && DOM.layout) {
    DOM.toggleSidebarBtn.addEventListener("click", () => {
      DOM.layout.classList.toggle("mobile-sidebar-open");
    });
  }

  // Logout
  if (DOM.logoutBtn) {
    DOM.logoutBtn.addEventListener("click", async () => {
      DOM.logoutBtn.disabled = true;
      try {
        await apiRequest(API.logout, { method: "POST" });
        redirectToLogin();
      } catch (err) {
        showToast(err.message, "error");
        DOM.logoutBtn.disabled = false;
      }
    });
  }

  // Quick Action Buttons in Overview
  if (DOM.quickRegisterWalkin) {
    DOM.quickRegisterWalkin.addEventListener("click", () => {
      openWalkinModal();
    });
  }

  // Queue View Buttons
  if (DOM.btnCallNext) {
    DOM.btnCallNext.addEventListener("click", handleCallNext);
  }

  if (DOM.btnCompleteConsultation) {
    DOM.btnCompleteConsultation.addEventListener("click", handleCompleteConsultation);
  }

  if (DOM.btnRefreshQueue) {
    DOM.btnRefreshQueue.addEventListener("click", () => {
      loadQueueData();
      showToast("Queue data refreshed.", "success");
    });
  }

  if (DOM.btnOpenWalkinForm && DOM.queueRegBox) {
    DOM.btnOpenWalkinForm.addEventListener("click", () => {
      const isHidden = DOM.queueRegBox.style.display === "none";
      DOM.queueRegBox.style.display = isHidden ? "block" : "none";
      if (isHidden && DOM.patientNameInput) {
        DOM.patientNameInput.focus();
      }
      refreshIcons();
    });
  }

  if (DOM.btnCloseWalkinBox && DOM.queueRegBox) {
    DOM.btnCloseWalkinBox.addEventListener("click", () => {
      DOM.queueRegBox.style.display = "none";
    });
  }

  // In-page Queue Form
  if (DOM.queueForm) {
    DOM.queueForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = DOM.patientNameInput ? DOM.patientNameInput.value : "";
      const priority = DOM.priorityInput ? DOM.priorityInput.value : "4";

      if (DOM.registerButton) {
        DOM.registerButton.disabled = true;
      }

      await registerWalkinPatient(name, priority, DOM.queueFormMessage, () => {
        DOM.queueForm.reset();
        if (DOM.queueRegBox) DOM.queueRegBox.style.display = "none";
      });

      if (DOM.registerButton) {
        DOM.registerButton.disabled = false;
      }
    });
  }

  // Modal Queue Form
  if (DOM.modalQueueForm) {
    DOM.modalQueueForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = DOM.modalPatientName ? DOM.modalPatientName.value : "";
      const priority = DOM.modalPrioritySelect ? DOM.modalPrioritySelect.value : "4";

      if (DOM.btnSubmitWalkinModal) {
        DOM.btnSubmitWalkinModal.disabled = true;
      }

      const success = await registerWalkinPatient(name, priority, DOM.modalQueueMsg, () => {
        DOM.modalQueueForm.reset();
        closeWalkinModal();
      });

      if (DOM.btnSubmitWalkinModal) {
        DOM.btnSubmitWalkinModal.disabled = false;
      }
    });
  }

  if (DOM.btnCloseWalkinModal) {
    DOM.btnCloseWalkinModal.addEventListener("click", closeWalkinModal);
  }
  if (DOM.btnCancelWalkinModal) {
    DOM.btnCancelWalkinModal.addEventListener("click", closeWalkinModal);
  }
  if (DOM.modalWalkin) {
    DOM.modalWalkin.addEventListener("click", (e) => {
      if (e.target === DOM.modalWalkin) {
        closeWalkinModal();
      }
    });
  }

  // Queue Filters
  if (DOM.queueTableBody) {
    DOM.queueTableBody.addEventListener("click", (event) => {
      const button = event.target.closest("[data-queue-call-id]");
      if (button) window.callPatientDirectly(button.dataset.queueCallId);
    });
  }
  if (DOM.queuePriorityFilter) {
    DOM.queuePriorityFilter.addEventListener("change", renderQueueTable);
  }
  if (DOM.queueSearchInput) {
    DOM.queueSearchInput.addEventListener("input", renderQueueTable);
  }

  // Appointments View
  if (DOM.appointmentsTableBody) {
    DOM.appointmentsTableBody.addEventListener("click", (event) => {
      const button = event.target.closest("[data-appointment-id][data-appointment-status]");
      if (button) window.updateAppointmentStatus(button.dataset.appointmentId, button.dataset.appointmentStatus);
    });
  }
  if (DOM.appointmentFilter) {
    DOM.appointmentFilter.addEventListener("change", renderAppointmentsTable);
  }
  if (DOM.appointmentSearchInput) {
    DOM.appointmentSearchInput.addEventListener("input", renderAppointmentsTable);
  }
  if (DOM.refreshAppointmentsBtn) {
    DOM.refreshAppointmentsBtn.addEventListener("click", () => {
      loadAppointmentsData();
      showToast("Appointments refreshed.", "success");
    });
  }

  // Patient Search View
  if (DOM.patientSearchButton) {
    DOM.patientSearchButton.addEventListener("click", executePatientSearch);
  }
  if (DOM.patientSearchInput) {
    DOM.patientSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        executePatientSearch();
      }
    });
  }
  if (DOM.patientClearButton) {
    DOM.patientClearButton.addEventListener("click", () => {
      if (DOM.patientSearchInput) DOM.patientSearchInput.value = "";
      executePatientSearch();
    });
  }
}

// â”€â”€â”€ Live Sync Runner â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

let isLiveSyncingStaff = false;

async function runStaffLiveSync() {
  if (isLiveSyncingStaff) return;
  isLiveSyncingStaff = true;
  try {
    await loadStaffNotifications();
    if (AppState.activeView === "queue") {
      await loadQueueData(true);
    } else {
      if (AppState.activeView === "appointments") {
        await loadAppointmentsData(true);
      } else if (AppState.activeView === "overview") {
        await loadOverviewData();
      }
      try {
        const queueRes = await apiRequest(API.queue);
        processStaffWaitingQueueSound(queueRes.data, true);
      } catch (e) {
        // transient
      }
    }
  } catch (e) {
    // transient background error
  } finally {
    isLiveSyncingStaff = false;
  }
}

// â”€â”€â”€ Initialization â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function init() {
  const hasValidSession = await verifyStaffSession();
  if (!hasValidSession) return;

  setupEventListeners();
  setupStaffNotifications();
  await loadStaffNotifications();

  // Run live sync every 1 second (fast auto-update without refresh!)
  setInterval(runStaffLiveSync, 1000);

  // Route to the current URL hash or default to overview
  const initialHash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  navigateTo(initialHash || "overview", false);
}

// Kick off on DOM load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
