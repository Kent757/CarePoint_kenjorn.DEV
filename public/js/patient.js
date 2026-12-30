"use strict";

/**
 * CarePoint Patient Portal — Master SPA Controller
 * Handles single-page tab routing, appointment booking & history,
 * live priority queue tracking, and patient session management.
 */

// ─── API Endpoints ────────────────────────────────────────────────────────────
const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout",
  appointments: "/api/appointments",
  appointmentSummary: "/api/appointments/summary",
  notifications: "/api/appointments/notifications",
  notificationRead: (id) => `/api/appointments/notifications/${encodeURIComponent(id)}/read`,
  notificationsReadAll: "/api/appointments/notifications/read-all",
  cancelAppointment: (id) => `/api/appointments/${encodeURIComponent(id)}/cancel`,
  queueMyStatus: "/api/queue/my-status"
};

// ─── Application State ────────────────────────────────────────────────────────
const AppState = {
  currentUser: null,
  activeView: "overview",
  appointments: [],
  queueStatus: null,
  notifications: [],
  notificationUnreadCount: 0
};

// ─── DOM References ───────────────────────────────────────────────────────────
const DOM = {
  layout: document.getElementById("patient-layout"),
  sidebar: document.getElementById("patient-sidebar"),
  toggleSidebarBtn: document.getElementById("btn-toggle-sidebar"),
  pageTitle: document.getElementById("topbar-page-title"),
  toastMessage: document.getElementById("patient-toast-message"),
  logoutBtn: document.getElementById("logout-button"),
  mobileLogoutBtn: document.getElementById("mobile-logout-button"),

  // User Profile
  topbarPatientName: document.getElementById("topbar-patient-name"),
  sidebarPatientName: document.getElementById("sidebar-patient-name"),
  bannerPatientName: document.getElementById("banner-patient-name"),
  topbarAvatarInitial: document.getElementById("topbar-avatar-initial"),
  sidebarAvatarInitial: document.getElementById("sidebar-avatar-initial"),
  topbarProfilePill: document.getElementById("topbar-profile-pill"),
  sidebarProfileCard: document.getElementById("sidebar-profile-card"),
  profileIncompleteDot: document.getElementById("profile-incomplete-dot"),
  patientProfileReminder: document.getElementById("patient-profile-reminder"),
  btnCompleteProfileReminder: document.getElementById("btn-complete-profile-reminder"),
  notificationButton: document.getElementById("patient-notifications-button"),
  notificationPanel: document.getElementById("patient-notifications-panel"),
  notificationCount: document.getElementById("patient-notification-count"),
  notificationSummary: document.getElementById("patient-notification-summary"),
  notificationList: document.getElementById("patient-notification-list"),
  notificationReadAll: document.getElementById("patient-notifications-read-all"),
  soundToggleBtn: document.getElementById("patient-btn-toggle-sound"),
  soundBtnText: document.getElementById("patient-sound-btn-text"),

  // Overview Stats
  statTotalAppointments: document.getElementById("stat-total-appointments"),
  statPendingAppointments: document.getElementById("stat-pending-appointments"),
  statUpcomingDate: document.getElementById("stat-upcoming-date"),
  statUpcomingSub: document.getElementById("stat-upcoming-sub"),
  statQueueTicket: document.getElementById("stat-queue-ticket"),
  statQueueSub: document.getElementById("stat-queue-sub"),
  overviewUpcomingContainer: document.getElementById("overview-upcoming-container"),

  // Appointments
  btnToggleBookingForm: document.getElementById("btn-toggle-booking-form"),
  bookingFormCard: document.getElementById("booking-form-card"),
  appointmentForm: document.getElementById("appointment-form"),
  appointmentDateInput: document.getElementById("appointment-date"),
  appointmentReasonInput: document.getElementById("appointment-reason"),
  appointmentSubmitBtn: document.getElementById("appointment-submit"),
  appointmentFormMessage: document.getElementById("appointment-form-message"),
  appointmentFilterSelect: document.getElementById("appointment-filter-select"),
  btnRefreshAppointments: document.getElementById("btn-refresh-appointments"),
  patientAppointmentsTableBody: document.getElementById("patient-appointments-table-body"),

  // Queue View
  btnRefreshQueueView: document.getElementById("btn-refresh-queue-view"),
  patientLiveQueueViewContainer: document.getElementById("patient-live-queue-view-container")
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

function formatNotificationTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

let lastKnownPatientUnreadCount = -1;
const lastKnownPatientQueueState = {
  initialized: false,
  hasActiveQueue: false,
  status: null,
  queueNumber: null
};

function isPatientSoundEnabled() {
  return window.CarePointNotificationSound ? window.CarePointNotificationSound.isEnabled() : true;
}

function updatePatientSoundToggleUI() {
  const enabled = isPatientSoundEnabled();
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
  renderIcons();
}

function playPatientNotificationSound(variant = "default") {
  window.CarePointNotificationSound?.play(variant);
}

function handlePatientQueueSound(queue) {
  const hasActiveQueue = Boolean(queue?.hasActiveQueue && queue?.entry);
  const status = hasActiveQueue ? queue.entry.status : null;
  const queueNumber = hasActiveQueue ? queue.entry.queueNumber : null;

  if (!lastKnownPatientQueueState.initialized) {
    lastKnownPatientQueueState.initialized = true;
    lastKnownPatientQueueState.hasActiveQueue = hasActiveQueue;
    lastKnownPatientQueueState.status = status;
    lastKnownPatientQueueState.queueNumber = queueNumber;
    return;
  }

  const becameServing =
    hasActiveQueue &&
    status === "Serving" &&
    (lastKnownPatientQueueState.status !== "Serving" ||
      lastKnownPatientQueueState.queueNumber !== queueNumber);

  const gotNewWaitingTicket =
    hasActiveQueue &&
    status === "Waiting" &&
    (!lastKnownPatientQueueState.hasActiveQueue ||
      lastKnownPatientQueueState.queueNumber !== queueNumber);

  lastKnownPatientQueueState.hasActiveQueue = hasActiveQueue;
  lastKnownPatientQueueState.status = status;
  lastKnownPatientQueueState.queueNumber = queueNumber;

  if (becameServing) {
    playPatientNotificationSound("turn");
    showToast(`It's your turn! Ticket #${queueNumber} is now being served.`, "success");
  } else if (gotNewWaitingTicket) {
    playPatientNotificationSound();
    showToast(`Queue Ticket #${queueNumber} has been issued.`, "info");
  }
}

async function loadPatientNotifications() {
  if (!DOM.notificationList) return;
  try {
    const result = await apiRequest(API.notifications);
    AppState.notifications = Array.isArray(result.notifications) ? result.notifications : [];
    AppState.notificationUnreadCount = Number(result.unreadCount) || 0;
    if (
      lastKnownPatientUnreadCount >= 0 &&
      AppState.notificationUnreadCount > lastKnownPatientUnreadCount
    ) {
      playPatientNotificationSound();
    }
    lastKnownPatientUnreadCount = AppState.notificationUnreadCount;
    if (DOM.notificationCount) {
      DOM.notificationCount.textContent = AppState.notificationUnreadCount > 99 ? "99+" : String(AppState.notificationUnreadCount);
      DOM.notificationCount.hidden = AppState.notificationUnreadCount === 0;
    }
    if (DOM.notificationSummary) {
      DOM.notificationSummary.textContent = AppState.notificationUnreadCount
        ? `${AppState.notificationUnreadCount} unread appointment update${AppState.notificationUnreadCount === 1 ? "" : "s"}`
        : "You’re all caught up.";
    }
    renderPatientNotifications();
  } catch (error) {
    console.warn("Could not load patient notifications:", error.message);
  }
}

function renderPatientNotifications() {
  if (!DOM.notificationList) return;
  if (!AppState.notifications.length) {
    DOM.notificationList.innerHTML = '<p class="patient-notification-empty">No appointment updates yet.</p>';
    return;
  }
  DOM.notificationList.innerHTML = AppState.notifications.map((item) => `
    <button class="patient-notification-item ${item.isRead ? "" : "unread"}" type="button" data-notification-id="${escapeHTML(item._id)}">
      <span class="patient-notification-icon"><i data-lucide="${item.title && item.title.toLowerCase().includes("approved") ? "calendar-check" : "calendar-x"}"></i></span>
      <span class="patient-notification-copy">
        <span class="patient-notification-title">${escapeHTML(item.title)}</span>
        <span class="patient-notification-message">${escapeHTML(item.message)}</span>
        <span class="patient-notification-time">${escapeHTML(formatNotificationTime(item.createdAt))}</span>
      </span>
    </button>
  `).join("");
  renderIcons();
}

function setupPatientNotifications() {
  updatePatientSoundToggleUI();

  if (DOM.soundToggleBtn) {
    DOM.soundToggleBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const nextEnabled = !isPatientSoundEnabled();
      window.CarePointNotificationSound?.setEnabled(nextEnabled);
      window.CarePointNotificationSound?.unlock();
      updatePatientSoundToggleUI();
      if (nextEnabled) {
        playPatientNotificationSound();
      }
      showToast(nextEnabled ? "Notification sound enabled." : "Notification sound muted.", "success");
    });
  }

  window.addEventListener("storage", (event) => {
    if (event.key === "carepoint_notif_sound") {
      updatePatientSoundToggleUI();
    }
  });

  if (DOM.notificationButton && DOM.notificationPanel) {
    DOM.notificationButton.addEventListener("click", () => {
      window.CarePointNotificationSound?.unlock();
      const opening = DOM.notificationPanel.hidden;
      DOM.notificationPanel.hidden = !opening;
      DOM.notificationButton.setAttribute("aria-expanded", String(opening));
      if (opening) loadPatientNotifications();
    });
  }

  if (DOM.notificationReadAll) {
    DOM.notificationReadAll.addEventListener("click", async () => {
      if (!AppState.notificationUnreadCount) return;
      try {
        await apiRequest(API.notificationsReadAll, { method: "PATCH" });
        AppState.notifications.forEach((item) => { item.isRead = true; });
        AppState.notificationUnreadCount = 0;
        if (DOM.notificationCount) DOM.notificationCount.hidden = true;
        if (DOM.notificationSummary) DOM.notificationSummary.textContent = "You’re all caught up.";
        renderPatientNotifications();
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }

  if (DOM.notificationList) {
    DOM.notificationList.addEventListener("click", async (event) => {
      const itemElement = event.target.closest("[data-notification-id]");
      if (!itemElement) return;
      const item = AppState.notifications.find((notification) => notification._id === itemElement.dataset.notificationId);
      if (item && !item.isRead) {
        try {
          await apiRequest(API.notificationRead(item._id), { method: "PATCH" });
          item.isRead = true;
          AppState.notificationUnreadCount = Math.max(0, AppState.notificationUnreadCount - 1);
          if (DOM.notificationCount) {
            DOM.notificationCount.textContent = String(AppState.notificationUnreadCount);
            DOM.notificationCount.hidden = AppState.notificationUnreadCount === 0;
          }
          if (DOM.notificationSummary) {
            DOM.notificationSummary.textContent = AppState.notificationUnreadCount
              ? `${AppState.notificationUnreadCount} unread appointment update${AppState.notificationUnreadCount === 1 ? "" : "s"}`
              : "You’re all caught up.";
          }
          renderPatientNotifications();
        } catch (error) {
          showToast(error.message, "error");
        }
      }
      DOM.notificationPanel.hidden = true;
      DOM.notificationButton.setAttribute("aria-expanded", "false");
      navigateToView("appointments");
    });
  }

  document.addEventListener("click", (event) => {
    if (DOM.notificationPanel && !DOM.notificationPanel.hidden && !event.target.closest(".patient-notification-wrap")) {
      DOM.notificationPanel.hidden = true;
      DOM.notificationButton?.setAttribute("aria-expanded", "false");
    }
  });
}

function showToast(message, type = "success") {
  if (!DOM.toastMessage) return;
  DOM.toastMessage.textContent = message;
  DOM.toastMessage.className = `patient-toast-message show ${type}`;

  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    DOM.toastMessage.className = "patient-toast-message";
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
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }

  return result;
}

function setMinimumAppointmentDate() {
  if (!DOM.appointmentDateInput) return;
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  DOM.appointmentDateInput.min = now.toISOString().slice(0, 16);
}

// ─── Single-Page Navigation ───────────────────────────────────────────────────

const ViewTitles = {
  overview: "Patient Portal",
  appointments: "My Appointments",
  queue: "Queue Status"
};

function navigateToView(viewId) {
  if (!ViewTitles[viewId]) {
    viewId = "overview";
  }

  AppState.activeView = viewId;

  // 1. Hide all views, display the selected view
  document.querySelectorAll(".tab-view").forEach((view) => {
    view.classList.remove("active");
  });

  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) {
    targetView.classList.add("active");
  }

  // 2. Update active navigation sidebar & mobile bottom bar item
  document.querySelectorAll(".patient-nav-item, .patient-bottom-nav-item").forEach((link) => {
    if (link.dataset.view === viewId) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // 3. Update topbar title
  if (DOM.pageTitle) {
    DOM.pageTitle.textContent = ViewTitles[viewId] || "Patient Portal";
  }

  // 4. Update browser URL hash without page jump
  if (window.location.hash !== `#${viewId}`) {
    history.replaceState(null, "", `#${viewId}`);
  }

  // 5. Trigger view-specific fresh data loading
  if (viewId === "overview") {
    loadOverviewData();
  } else if (viewId === "appointments") {
    loadAppointmentsData();
  } else if (viewId === "queue") {
    loadQueueViewData();
  }

  // Close mobile sidebar if open
  if (DOM.layout) {
    DOM.layout.classList.remove("mobile-sidebar-open");
  }

  renderIcons();
}

// Attach event listeners for all navigation links (desktop sidebar & mobile bottom bar)
document.querySelectorAll(".patient-nav-item, .patient-bottom-nav-item").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const view = link.dataset.view;
    if (view) navigateToView(view);
  });
});

// Attach event listeners for in-card navigation buttons (e.g. data-navigate="appointments")
document.addEventListener("click", (event) => {
  const navTrigger = event.target.closest("[data-navigate]");
  if (navTrigger) {
    event.preventDefault();
    const target = navTrigger.dataset.navigate;
    if (target) navigateToView(target);
    return;
  }

  const actionTrigger = event.target.closest("[data-action='book-appointment']");
  if (actionTrigger) {
    event.preventDefault();
    navigateToView("appointments");
    if (DOM.bookingFormCard) {
      DOM.bookingFormCard.scrollIntoView({ behavior: "smooth" });
    }
    if (DOM.appointmentDateInput) {
      DOM.appointmentDateInput.focus();
    }
  }
});

// Handle browser Back/Forward or direct bookmark load
window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "");
  if (hash && ViewTitles[hash]) {
    navigateToView(hash);
  }
});

// Mobile Sidebar Toggle
if (DOM.toggleSidebarBtn) {
  DOM.toggleSidebarBtn.addEventListener("click", () => {
    DOM.layout.classList.toggle("mobile-sidebar-open");
    renderIcons();
  });
}

// ─── Authentication Verification ──────────────────────────────────────────────

async function verifyPatientSession() {
  try {
    const result = await apiRequest(API.me);
    const user = result.data;

    if (!user || user.role !== "Patient") {
      if (user?.role === "Admin") {
        window.location.replace("/admin.html");
      } else if (user?.role === "Staff") {
        window.location.replace("/staff.html");
      } else {
        window.location.replace("/index.html");
      }
      return false;
    }

    AppState.currentUser = user;
    syncPatientProfileUI(user);

    return true;
  } catch (error) {
    window.location.replace("/index.html");
    return false;
  }
}

function syncPatientProfileUI(user) {
  if (!user) return;
  AppState.currentUser = user;

  const fullName = user.fullName || "Patient";
  const initial = fullName.charAt(0).toUpperCase();

  if (DOM.topbarPatientName) DOM.topbarPatientName.textContent = fullName;
  if (DOM.sidebarPatientName) DOM.sidebarPatientName.textContent = fullName;
  if (DOM.bannerPatientName) DOM.bannerPatientName.textContent = fullName.split(" ")[0];

  if (window.CarePointProfile) {
    window.CarePointProfile.renderAvatar(DOM.topbarAvatarInitial, user, initial);
    window.CarePointProfile.renderAvatar(DOM.sidebarAvatarInitial, user, initial);

    const incomplete = window.CarePointProfile.isProfileIncomplete(user);
    if (DOM.profileIncompleteDot) {
      DOM.profileIncompleteDot.classList.toggle("visible", incomplete);
    }
    if (DOM.patientProfileReminder) {
      DOM.patientProfileReminder.classList.toggle("visible", incomplete);
    }
  } else {
    if (DOM.topbarAvatarInitial) DOM.topbarAvatarInitial.textContent = initial;
    if (DOM.sidebarAvatarInitial) DOM.sidebarAvatarInitial.textContent = initial;
  }
}

function openPatientProfileEditor() {
  if (!window.CarePointProfile || !AppState.currentUser) return;
  window.CarePointProfile.openMyProfile(AppState.currentUser, (updatedUser) => {
    syncPatientProfileUI(updatedUser);
    showToast("Profile updated successfully!", "success");
  });
}

if (DOM.topbarProfilePill) {
  DOM.topbarProfilePill.addEventListener("click", openPatientProfileEditor);
}
if (DOM.sidebarProfileCard) {
  DOM.sidebarProfileCard.addEventListener("click", openPatientProfileEditor);
}
if (DOM.btnCompleteProfileReminder) {
  DOM.btnCompleteProfileReminder.addEventListener("click", openPatientProfileEditor);
}

// ─── VIEW 1: Overview Controller ──────────────────────────────────────────────

async function loadOverviewData() {
  try {
    const [summaryRes, queueRes] = await Promise.all([
      apiRequest(API.appointmentSummary),
      apiRequest(API.queueMyStatus)
    ]);

    const summary = summaryRes.data || {};
    const queue = queueRes || {};
    handlePatientQueueSound(queue);

    // 1. Stats Card 1: My Appointments
    if (DOM.statTotalAppointments) {
      DOM.statTotalAppointments.textContent = summary.total ?? 0;
    }

    // 2. Stats Card 2: Pending Requests
    if (DOM.statPendingAppointments) {
      DOM.statPendingAppointments.textContent = summary.pending ?? 0;
    }

    // 3. Stats Card 3: Upcoming Visit
    const upcoming = summary.upcomingAppointment;
    if (DOM.statUpcomingDate) {
      if (upcoming) {
        const d = new Date(upcoming.appointmentDate);
        DOM.statUpcomingDate.textContent = d.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric"
        });
        if (DOM.statUpcomingSub) {
          DOM.statUpcomingSub.textContent = `${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} • ${upcoming.status}`;
        }
      } else {
        DOM.statUpcomingDate.textContent = "None scheduled";
        if (DOM.statUpcomingSub) DOM.statUpcomingSub.textContent = "Next scheduled visit";
      }
    }

    // 4. Stats Card 4: Queue Status
    if (DOM.statQueueTicket) {
      if (queue.hasActiveQueue && queue.entry) {
        DOM.statQueueTicket.textContent = `#${queue.entry.queueNumber}`;
        if (DOM.statQueueSub) {
          DOM.statQueueSub.textContent = queue.entry.status === "Serving" ? "Now Serving in Clinic" : `Position: ${queue.position || 1} in queue`;
        }
      } else {
        DOM.statQueueTicket.textContent = "No Ticket";
        if (DOM.statQueueSub) DOM.statQueueSub.textContent = "Check in at reception";
      }
    }

    // 5. Render Upcoming Appointment Box in Overview
    renderOverviewUpcoming(upcoming);
  } catch (error) {
    console.error("Overview data loading error:", error.message);
  }
}

function renderOverviewUpcoming(upcoming) {
  if (!DOM.overviewUpcomingContainer) return;

  if (!upcoming) {
    DOM.overviewUpcomingContainer.innerHTML = `
      <div class="patient-empty-state" style="padding: 30px 10px;">
        <div class="empty-icon-circle">
          <i data-lucide="calendar"></i>
        </div>
        <h4 class="empty-title">No upcoming appointments</h4>
        <p class="empty-desc">You do not have any upcoming visits scheduled. Book your next consultation anytime.</p>
        <button class="btn-primary" type="button" data-action="book-appointment" style="margin-top: 14px;">
          <i data-lucide="plus"></i>
          <span>Book an Appointment</span>
        </button>
      </div>
    `;
    renderIcons();
    return;
  }

  const dateObj = new Date(upcoming.appointmentDate);
  const month = dateObj.toLocaleDateString(undefined, { month: "short" });
  const day = dateObj.getDate();
  const timeStr = dateObj.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  const statusClass = upcoming.status === "Approved" ? "status-approved" : "status-pending";

  DOM.overviewUpcomingContainer.innerHTML = `
    <div class="upcoming-visit-box">
      <div class="visit-info-main">
        <div class="visit-date-badge">
          <div class="visit-badge-month">${escapeHTML(month)}</div>
          <div class="visit-badge-day">${escapeHTML(day)}</div>
        </div>
        <div class="visit-details">
          <h4>Consultation Visit at ${escapeHTML(timeStr)}</h4>
          <p>${escapeHTML(upcoming.reason || "General Consultation")}</p>
          <span class="status-pill ${statusClass}">${escapeHTML(upcoming.status)}</span>
        </div>
      </div>
      <div>
        <button class="btn-secondary" type="button" data-navigate="appointments">
          <span>Manage Visit</span>
          <i data-lucide="arrow-right"></i>
        </button>
      </div>
    </div>
  `;

  renderIcons();
}

// ─── VIEW 2: My Appointments Controller ───────────────────────────────────────

async function loadAppointmentsData(silent = false) {
  if (!DOM.patientAppointmentsTableBody) return;

  if (!silent) {
    DOM.patientAppointmentsTableBody.innerHTML = `
      <tr><td colspan="5" class="empty-state" style="text-align: center; padding: 30px;">Loading your appointments...</td></tr>
    `;
  }

  try {
    const result = await apiRequest(API.appointments);
    const newAppointments = Array.isArray(result.appointments) ? result.appointments : [];
    const hash = JSON.stringify(newAppointments);

    if (!silent || hash !== AppState._lastApptsHash) {
      AppState._lastApptsHash = hash;
      AppState.appointments = newAppointments;
      renderAppointmentsHistoryTable();
    }
  } catch (error) {
    if (!silent) {
      DOM.patientAppointmentsTableBody.innerHTML = `
        <tr><td colspan="5" class="empty-state" style="text-align: center; padding: 30px; color: #dc2626;">
          Could not load appointments: ${escapeHTML(error.message)}
        </td></tr>
      `;
    }
  }
}

function renderAppointmentsHistoryTable() {
  if (!DOM.patientAppointmentsTableBody) return;

  const filter = DOM.appointmentFilterSelect ? DOM.appointmentFilterSelect.value : "All";
  const appointments = AppState.appointments.filter((a) => {
    return filter === "All" || a.status === filter;
  });

  if (appointments.length === 0) {
    DOM.patientAppointmentsTableBody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="patient-empty-state" style="padding: 34px 10px;">
            <div class="empty-icon-circle">
              <i data-lucide="calendar-x"></i>
            </div>
            <h4 class="empty-title">No appointments found</h4>
            <p class="empty-desc">You do not have any appointments matching "${escapeHTML(filter)}".</p>
          </div>
        </td>
      </tr>
    `;
    renderIcons();
    return;
  }

  const statusClasses = {
    Pending: "status-pending",
    Approved: "status-approved",
    Completed: "status-completed",
    Cancelled: "status-cancelled"
  };

  DOM.patientAppointmentsTableBody.innerHTML = appointments.map((a) => {
    const id = escapeHTML(a._id);
    const status = a.status || "Pending";
    const statusCls = statusClasses[status] || "status-pending";

    let actionBtn = '<span style="color: #94a3b8; font-size: 12px;">Finalized</span>';

    if (status === "Pending" || status === "Approved") {
      actionBtn = `
        <button class="action-btn-small btn-cancel" type="button" data-cancel-id="${id}">
          <i data-lucide="x"></i> Cancel Visit
        </button>
      `;
    }

    return `
      <tr>
        <td data-label="Scheduled">
          <strong>${escapeHTML(formatDate(a.appointmentDate))}</strong>
        </td>
        <td data-label="Reason" style="max-width: 320px; word-break: break-word;">
          ${escapeHTML(a.reason || "General Consultation")}
        </td>
        <td data-label="Status">
          <span class="status-pill ${statusCls}">
            ${escapeHTML(status)}
          </span>
        </td>
        <td data-label="Submitted" style="color: #64748b; font-size: 12.5px;">
          ${escapeHTML(formatDate(a.createdAt))}
        </td>
        <td data-label="Action">${actionBtn}</td>
      </tr>
    `;
  }).join("");

  renderIcons();
}

// Status Filter listener
if (DOM.appointmentFilterSelect) {
  DOM.appointmentFilterSelect.addEventListener("change", renderAppointmentsHistoryTable);
}
if (DOM.btnRefreshAppointments) {
  DOM.btnRefreshAppointments.addEventListener("click", loadAppointmentsData);
}

// Cancel appointment click listener
if (DOM.patientAppointmentsTableBody) {
  DOM.patientAppointmentsTableBody.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-cancel-id]");
    if (!btn || btn.disabled) return;

    const id = btn.dataset.cancelId;
    const confirmed = window.confirm("Are you sure you want to cancel this appointment request?");
    if (!confirmed) return;

    btn.disabled = true;

    try {
      const result = await apiRequest(API.cancelAppointment(id), { method: "PATCH" });
      showToast(result.message || "Appointment cancelled.", "success");
      await loadAppointmentsData();
      await loadOverviewData();
    } catch (error) {
      showToast(error.message, "error");
      btn.disabled = false;
    }
  });
}

// Appointment Booking Form Submission
if (DOM.appointmentForm) {
  DOM.appointmentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    setMinimumAppointmentDate();

    if (!DOM.appointmentForm.reportValidity()) return;

    const dateVal = DOM.appointmentDateInput.value;
    const reasonVal = DOM.appointmentReasonInput.value.trim();

    DOM.appointmentSubmitBtn.disabled = true;
    DOM.appointmentSubmitBtn.textContent = "Submitting...";

    if (DOM.appointmentFormMessage) {
      DOM.appointmentFormMessage.className = "patient-toast-message";
      DOM.appointmentFormMessage.textContent = "";
    }

    try {
      const result = await apiRequest(API.appointments, {
        method: "POST",
        body: JSON.stringify({
          appointmentDate: dateVal,
          reason: reasonVal
        })
      });

      showToast(result.message || "Appointment request submitted successfully!", "success");

      DOM.appointmentForm.reset();
      setMinimumAppointmentDate();

      await loadAppointmentsData();
      await loadOverviewData();
    } catch (error) {
      if (DOM.appointmentFormMessage) {
        DOM.appointmentFormMessage.className = "patient-toast-message show error";
        DOM.appointmentFormMessage.textContent = error.message;
      }
    } finally {
      DOM.appointmentSubmitBtn.disabled = false;
      DOM.appointmentSubmitBtn.textContent = "Submit Request";
    }
  });
}

// ─── VIEW 3: Live Queue Status Controller ─────────────────────────────────────

async function loadQueueViewData(silent = false) {
  if (!DOM.patientLiveQueueViewContainer) return;

  if (!silent) {
    DOM.patientLiveQueueViewContainer.innerHTML = `
      <div class="patient-card" style="text-align: center; padding: 40px;">
        <p style="color: #64748b;">Checking live queue information...</p>
      </div>
    `;
  }

  try {
    const queue = await apiRequest(API.queueMyStatus);
    handlePatientQueueSound(queue);
    const hash = JSON.stringify(queue);
    if (!silent || hash !== AppState._lastQueueHash) {
      AppState._lastQueueHash = hash;
      renderQueueView(queue);
    }
  } catch (error) {
    if (!silent) {
      DOM.patientLiveQueueViewContainer.innerHTML = `
        <div class="patient-card" style="text-align: center; padding: 40px; color: #dc2626;">
          <p>Could not retrieve queue information: ${escapeHTML(error.message)}</p>
        </div>
      `;
    }
  }
}

function renderQueueView(queue) {
  if (!DOM.patientLiveQueueViewContainer) return;

  const priorityLabels = {
    1: { label: "Priority 1 — Emergency Case", cls: "priority-emergency" },
    2: { label: "Priority 2 — Senior Citizen", cls: "priority-senior" },
    3: { label: "Priority 3 — Person with Disability (PWD)", cls: "priority-pwd" },
    4: { label: "Priority 4 — Regular Consultation", cls: "priority-regular" }
  };

  if (queue.hasActiveQueue && queue.entry) {
    const entry = queue.entry;
    const pr = priorityLabels[entry.priority] || priorityLabels[4];

    const isServing = entry.status === "Serving";
    const statusText = isServing ? "Now Serving in Consultation Room" : entry.status === "Completed" ? "Consultation Completed" : "Waiting in Priority Queue";
    const statusClass = isServing ? "status-serving" : entry.status === "Completed" ? "status-completed" : "status-waiting";

    const waitText = isServing
      ? "Your consultation is currently in progress."
      : queue.aheadCount === 0
      ? "You are next in line! Please prepare to enter the consultation room."
      : `~${queue.estimatedWaitMinutes || 15} minutes estimated wait (${queue.aheadCount} patient${queue.aheadCount === 1 ? "" : "s"} ahead)`;

    DOM.patientLiveQueueViewContainer.innerHTML = `
      <!-- Live Ticket Card -->
      <div class="live-ticket-card">
        <div class="live-ticket-top">
          <span class="live-ticket-label">Your Queue Ticket for Today</span>
          <span class="status-pill ${statusClass}" style="background: rgba(255,255,255,0.22); color: #ffffff; border: 1px solid rgba(255,255,255,0.35);">
            ● ${statusText}
          </span>
        </div>

        <div class="live-ticket-number">#${escapeHTML(entry.queueNumber)}</div>

        <div class="live-ticket-meta">
          <span style="font-size: 14px; color: rgba(255,255,255,0.9); font-weight: 600;">
            ${escapeHTML(entry.patientName)}
          </span>
          <span style="color: rgba(255,255,255,0.4);">•</span>
          <span style="font-size: 13px; color: #93c5fd;">
            Issued at ${escapeHTML(formatDate(entry.createdAt))}
          </span>
        </div>
      </div>

      <!-- 3 Metrics Boxes -->
      <div class="queue-metrics-grid">
        
        <div class="queue-metric-box">
          <div class="metric-icon-wrap metric-blue">
            <i data-lucide="users"></i>
          </div>
          <div>
            <div class="metric-label">Queue Position</div>
            <div class="metric-val">
              ${isServing ? "Active Now" : `${queue.position || 1} in line`}
            </div>
          </div>
        </div>

        <div class="queue-metric-box">
          <div class="metric-icon-wrap metric-green">
            <i data-lucide="activity"></i>
          </div>
          <div>
            <div class="metric-label">Currently Serving</div>
            <div class="metric-val">
              ${queue.currentlyServingNumber ? `#${escapeHTML(queue.currentlyServingNumber)}` : "None"}
            </div>
          </div>
        </div>

        <div class="queue-metric-box">
          <div class="metric-icon-wrap metric-orange">
            <i data-lucide="clock"></i>
          </div>
          <div>
            <div class="metric-label">Estimated Wait</div>
            <div class="metric-val" style="font-size: 16px;">
              ${waitText}
            </div>
          </div>
        </div>

      </div>
    `;
  } else {
    // Empty state when no active ticket for today
    const servingNumText = queue.currentlyServingNumber ? `#${queue.currentlyServingNumber}` : "None";

    DOM.patientLiveQueueViewContainer.innerHTML = `
      <div class="patient-card">
        <div class="patient-empty-state">
          <div class="empty-icon-circle" style="width: 64px; height: 64px; background: #eff6ff;">
            <i data-lucide="list-ordered" style="width: 32px; height: 32px;"></i>
          </div>
          <h3 class="empty-title" style="font-size: 18px; margin-bottom: 8px;">No Active Queue Ticket for Today</h3>
          <p class="empty-desc" style="max-width: 520px; margin-bottom: 20px;">
            You do not currently have a queue ticket issued for today's clinic hours.
            If you have an approved appointment, please present yourself to the clinic reception counter to be checked in and issued your official priority queue number.
          </p>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 22px; display: inline-flex; align-items: center; gap: 14px; margin-bottom: 22px;">
            <span style="font-size: 13px; color: #64748b;">Current Consultation Room Status:</span>
            <strong style="color: #0f172a; font-size: 14px;">Now Serving Ticket ${escapeHTML(servingNumText)}</strong>
          </div>

          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
            <button class="btn-primary" type="button" data-action="book-appointment">
              <i data-lucide="calendar-plus"></i>
              <span>Book an Appointment</span>
            </button>
            <button class="btn-secondary" type="button" id="btn-refresh-queue-inner">
              <i data-lucide="refresh-cw"></i>
              <span>Refresh Status</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const innerRefresh = document.getElementById("btn-refresh-queue-inner");
    if (innerRefresh) {
      innerRefresh.addEventListener("click", loadQueueViewData);
    }
  }

  renderIcons();
}

if (DOM.btnRefreshQueueView) {
  DOM.btnRefreshQueueView.addEventListener("click", loadQueueViewData);
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

const logoutButtons = [DOM.logoutBtn, DOM.mobileLogoutBtn].filter(Boolean);
logoutButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    logoutButtons.forEach((logoutButton) => { logoutButton.disabled = true; });
    try {
      await apiRequest(API.logout, { method: "POST" });
      window.location.replace("/index.html");
    } catch (error) {
      showToast(error.message, "error");
      logoutButtons.forEach((logoutButton) => { logoutButton.disabled = false; });
    }
  });
});

// ─── Initialization ───────────────────────────────────────────────────────────

let isLiveSyncingPatient = false;

async function runPatientLiveSync() {
  if (isLiveSyncingPatient) return;
  isLiveSyncingPatient = true;
  try {
    await loadPatientNotifications();
    if (AppState.activeView === "appointments") {
      await loadAppointmentsData(true);
      try {
        const queue = await apiRequest(API.queueMyStatus);
        handlePatientQueueSound(queue);
      } catch (e) {
        // transient
      }
    } else if (AppState.activeView === "queue") {
      await loadQueueViewData(true);
    } else if (AppState.activeView === "overview") {
      await loadOverviewData();
    }
  } catch (e) {
    // transient
  } finally {
    isLiveSyncingPatient = false;
  }
}

async function initializePatientPortal() {
  setMinimumAppointmentDate();

  const isAuthorized = await verifyPatientSession();
  if (!isAuthorized) return;

  setupPatientNotifications();
  await loadPatientNotifications();

  // Run live sync every 2 seconds for patient status updates
  setInterval(runPatientLiveSync, 2000);

  // Determine initial view from URL hash
  const initialHash = window.location.hash.replace("#", "");
  const startView = (initialHash && ViewTitles[initialHash]) ? initialHash : "overview";

  navigateToView(startView);
  renderIcons();
}

initializePatientPortal();
