"use strict";

/**
 * CarePoint Shared Profile Manager & Admin User Inspector
 * Handles Google/Uploaded/Preset Avatars, My Profile Editor Modal,
 * and Admin "Inspect Profile" Dossier Modal across Patient, Staff & Admin portals.
 */
(function () {
  const PRESET_AVATARS = {
    "preset:stethoscope": {
      label: "Stethoscope",
      bg: "linear-gradient(135deg, #2563eb, #1d4ed8)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>'
    },
    "preset:heart-pulse": {
      label: "Care Pulse",
      bg: "linear-gradient(135deg, #e11d48, #be123c)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></svg>'
    },
    "preset:shield-plus": {
      label: "Clinic Shield",
      bg: "linear-gradient(135deg, #059669, #047857)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>'
    },
    "preset:user-check": {
      label: "Verified Member",
      bg: "linear-gradient(135deg, #7c3aed, #5b21b6)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>'
    },
    "preset:sparkles": {
      label: "Wellness",
      bg: "linear-gradient(135deg, #0284c7, #0369a1)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>'
    },
    "preset:smile": {
      label: "Friendly",
      bg: "linear-gradient(135deg, #d97706, #b45309)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>'
    },
    "preset:pill": {
      label: "Care Team",
      bg: "linear-gradient(135deg, #0d9488, #0f766e)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>'
    },
    "preset:award": {
      label: "Lead Admin",
      bg: "linear-gradient(135deg, #334155, #0f172a)",
      svg: '<svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'
    }
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]);
  }

  function formatDateDisplay(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function formatDateTimeDisplay(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function computeAge(dobStr) {
    if (!dobStr) return null;
    const dob = new Date(dobStr);
    if (Number.isNaN(dob.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age >= 0 && age <= 130 ? age : null;
  }

  function getInitial(user, fallback = "U") {
    const name = (user && user.fullName) ? String(user.fullName).trim() : "";
    return (name[0] || fallback).toUpperCase();
  }

  function buildAvatarInnerHtml(user, fallback = "U") {
    const avatar = user && typeof user.avatar === "string" ? user.avatar.trim() : "";
    const initial = escapeHTML(getInitial(user, fallback));

    if (avatar.startsWith("data:image/") || avatar.startsWith("https://")) {
      return `<img class="cp-avatar-img" src="${escapeHTML(avatar)}" alt="${escapeHTML(user?.fullName || "User")}" data-fallback-initial="${initial}" referrerpolicy="no-referrer">`;
    }

    if (avatar && PRESET_AVATARS[avatar]) {
      const p = PRESET_AVATARS[avatar];
      return `<span class="cp-preset-badge" style="background:${p.bg}" title="${escapeHTML(p.label)}">${p.svg}</span>`;
    }

    return `<span>${initial}</span>`;
  }

  function renderAvatar(el, user, fallback = "U") {
    if (!el) return;
    el.classList.add("cp-avatar-host");
    el.innerHTML = buildAvatarInnerHtml(user, fallback);
  }

  function avatarHtml(user, extraClass = "cp-row-avatar") {
    return `<div class="${extraClass}">${buildAvatarInnerHtml(user, "U")}</div>`;
  }

  function isProfileIncomplete(user) {
    if (!user) return false;
    const hasPhone = Boolean(user.phone && user.phone.trim());
    const hasAddress = Boolean(user.address && user.address.trim());
    const hasAge = user.age !== null && user.age !== undefined && user.age !== "";
    return !hasPhone || !hasAddress || !hasAge;
  }

  function compressImageToDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("Please choose a valid JPG, PNG, or WebP image file."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read selected image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Selected image could not be decoded."));
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");

          // Center-crop square
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

          let dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          if (dataUrl.length > 320000) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.65);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ─── Ensure Modals Exist in DOM ─────────────────────────────────────────────
  function ensureModalsExist() {
    if (document.getElementById("cp-my-profile-overlay")) return;

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <!-- MY PROFILE EDITOR MODAL -->
      <div id="cp-my-profile-overlay" class="cp-prof-overlay" role="dialog" aria-modal="true" aria-labelledby="cp-my-prof-title">
        <div class="cp-prof-card">
          <div class="cp-prof-header">
            <div class="cp-prof-header-info">
              <div class="cp-prof-hero-avatar" id="cp-my-prof-header-avatar">U</div>
              <div class="cp-prof-header-text">
                <h3 id="cp-my-prof-title">My Profile</h3>
                <p id="cp-my-prof-email">—</p>
                <div class="cp-prof-badges" id="cp-my-prof-badges"></div>
              </div>
            </div>
            <button type="button" class="cp-prof-close" id="cp-my-prof-close" aria-label="Close profile dialog">&times;</button>
          </div>

          <form id="cp-my-prof-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
            <div class="cp-prof-body">
              <!-- Avatar Picker -->
              <div class="cp-avatar-picker-box">
                <div class="cp-avatar-top-row">
                  <div class="cp-avatar-preview-lg" id="cp-my-prof-preview">U</div>
                  <div style="flex:1;min-width:200px;">
                    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:6px;">Profile Picture</div>
                    <div class="cp-avatar-actions">
                      <label class="cp-avatar-btn primary" for="cp-avatar-file-input">
                        Upload Photo
                      </label>
                      <input type="file" id="cp-avatar-file-input" accept="image/png,image/jpeg,image/webp" style="display:none;">
                      <button type="button" class="cp-avatar-btn" id="cp-btn-use-google-photo" style="display:none;">Use Google Photo</button>
                      <button type="button" class="cp-avatar-btn" id="cp-btn-clear-photo">Use Initials</button>
                    </div>
                  </div>
                </div>
                <div>
                  <div style="font-size:11.5px;font-weight:600;color:#64748b;margin-bottom:7px;">Or pick a quick preset icon:</div>
                  <div class="cp-preset-grid" id="cp-preset-grid"></div>
                </div>
              </div>

              <!-- Profile Details Form -->
              <div class="cp-prof-form-grid">
                <div class="cp-prof-section-heading" style="margin-top:0;">Personal & Contact Information</div>

                <div class="cp-prof-field">
                  <label for="cp-prof-fullname">Full Name *</label>
                  <input type="text" id="cp-prof-fullname" required minlength="2" maxlength="100">
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-phone">Mobile / Contact Number</label>
                  <input type="tel" id="cp-prof-phone" placeholder="e.g., 0917-123-4567" maxlength="30">
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-dob">Date of Birth</label>
                  <input type="date" id="cp-prof-dob">
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-age">Age</label>
                  <input type="number" id="cp-prof-age" min="0" max="130" placeholder="Auto-filled from birthday">
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-gender">Gender / Sex</label>
                  <select id="cp-prof-gender">
                    <option value="">Select gender...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-blood">Blood Type</label>
                  <select id="cp-prof-blood">
                    <option value="">Select blood type...</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>

                <div class="cp-prof-field full">
                  <label for="cp-prof-address">Complete Home Address</label>
                  <input type="text" id="cp-prof-address" placeholder="House No., Street, Barangay, City / Province" maxlength="300">
                </div>

                <div class="cp-prof-section-heading">Emergency Contact</div>

                <div class="cp-prof-field">
                  <label for="cp-prof-emerg-name">Emergency Contact Name</label>
                  <input type="text" id="cp-prof-emerg-name" placeholder="Full name of relative / guardian" maxlength="100">
                </div>

                <div class="cp-prof-field">
                  <label for="cp-prof-emerg-phone">Emergency Contact Number</label>
                  <input type="tel" id="cp-prof-emerg-phone" placeholder="e.g., 0918-555-0192" maxlength="30">
                </div>

                <div id="cp-prof-staff-fields" style="display:none;grid-column:1 / -1;">
                  <div class="cp-prof-form-grid">
                    <div class="cp-prof-section-heading">Clinic Position & Role Details</div>
                    <div class="cp-prof-field full">
                      <label for="cp-prof-spec">Position / Specialization</label>
                      <input type="text" id="cp-prof-spec" placeholder="e.g., Clinic Nurse, Triage Coordinator, Medical Director" maxlength="120">
                    </div>
                    <div class="cp-prof-field full">
                      <label for="cp-prof-bio">Professional Bio / Notes</label>
                      <textarea id="cp-prof-bio" placeholder="Short clinical bio, shift schedule, or responsibilities..." maxlength="400"></textarea>
                    </div>
                  </div>
                </div>
              </div>

              <div id="cp-my-prof-msg" class="cp-prof-msg" role="alert"></div>
            </div>

            <div class="cp-prof-footer">
              <button type="button" class="btn-secondary" id="cp-my-prof-cancel">Cancel</button>
              <button type="submit" class="btn-primary" id="cp-my-prof-save">Save Profile</button>
            </div>
          </form>
        </div>
      </div>

      <!-- ADMIN PROFILE INSPECTOR ("STALK") MODAL -->
      <div id="cp-inspect-overlay" class="cp-prof-overlay" role="dialog" aria-modal="true" aria-labelledby="cp-inspect-name">
        <div class="cp-prof-card">
          <div class="cp-prof-header">
            <div class="cp-prof-header-info">
              <div class="cp-prof-hero-avatar" id="cp-inspect-avatar">U</div>
              <div class="cp-prof-header-text">
                <h3 id="cp-inspect-name">Loading profile...</h3>
                <p id="cp-inspect-email">—</p>
                <div class="cp-prof-badges" id="cp-inspect-badges"></div>
              </div>
            </div>
            <button type="button" class="cp-prof-close" id="cp-inspect-close" aria-label="Close inspector">&times;</button>
          </div>

          <div class="cp-prof-body" id="cp-inspect-body">
            <p style="text-align:center;color:#64748b;padding:30px;">Loading complete profile details...</p>
          </div>

          <div class="cp-prof-footer">
            <button type="button" class="btn-primary" id="cp-inspect-close-bottom">Close</button>
          </div>
        </div>
      </div>
    `;

    while (wrapper.firstElementChild) {
      document.body.appendChild(wrapper.firstElementChild);
    }

    bindModalEvents();
  }

  let activeUser = null;
  let activeAvatarDraft = "";
  let onSaveCallback = null;

  function renderPresetGrid() {
    const grid = document.getElementById("cp-preset-grid");
    if (!grid) return;

    grid.innerHTML = Object.entries(PRESET_AVATARS)
      .map(([key, item]) => {
        const selected = activeAvatarDraft === key ? "selected" : "";
        return `
          <button type="button" class="cp-preset-item ${selected}" data-preset="${escapeHTML(key)}" title="${escapeHTML(item.label)}" style="background:${item.bg};color:#fff;">
            ${item.svg}
          </button>
        `;
      })
      .join("");
  }

  function updatePreviewAvatars() {
    const tempUser = { ...(activeUser || {}), avatar: activeAvatarDraft };
    renderAvatar(document.getElementById("cp-my-prof-preview"), tempUser);
    renderAvatar(document.getElementById("cp-my-prof-header-avatar"), tempUser);
    renderPresetGrid();
  }

  function bindModalEvents() {
    const myOverlay = document.getElementById("cp-my-profile-overlay");
    const inspectOverlay = document.getElementById("cp-inspect-overlay");

    const closeMyProfile = () => myOverlay.classList.remove("open");
    const closeInspector = () => inspectOverlay.classList.remove("open");

    document.getElementById("cp-my-prof-close")?.addEventListener("click", closeMyProfile);
    document.getElementById("cp-my-prof-cancel")?.addEventListener("click", closeMyProfile);
    myOverlay?.addEventListener("click", (e) => {
      if (e.target === myOverlay) closeMyProfile();
    });

    document.getElementById("cp-inspect-close")?.addEventListener("click", closeInspector);
    document.getElementById("cp-inspect-close-bottom")?.addEventListener("click", closeInspector);
    inspectOverlay?.addEventListener("click", (e) => {
      if (e.target === inspectOverlay) closeInspector();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMyProfile();
        closeInspector();
      }
    });

    // DOB -> Auto-compute age live
    document.getElementById("cp-prof-dob")?.addEventListener("change", (e) => {
      const calculated = computeAge(e.target.value);
      const ageInput = document.getElementById("cp-prof-age");
      if (ageInput && calculated !== null) {
        ageInput.value = calculated;
      }
    });

    // Preset avatar click
    document.getElementById("cp-preset-grid")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preset]");
      if (!btn) return;
      activeAvatarDraft = btn.dataset.preset;
      updatePreviewAvatars();
    });

    // Clear photo -> initials
    document.getElementById("cp-btn-clear-photo")?.addEventListener("click", () => {
      activeAvatarDraft = "";
      updatePreviewAvatars();
    });

    // Restore Google photo
    document.getElementById("cp-btn-use-google-photo")?.addEventListener("click", () => {
      if (activeUser?.googlePicture) {
        activeAvatarDraft = activeUser.googlePicture;
        updatePreviewAvatars();
      }
    });

    // Upload & resize photo from device
    document.getElementById("cp-avatar-file-input")?.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const msgEl = document.getElementById("cp-my-prof-msg");
      try {
        const compressed = await compressImageToDataUrl(file);
        activeAvatarDraft = compressed;
        updatePreviewAvatars();
        if (msgEl) msgEl.className = "cp-prof-msg";
      } catch (err) {
        if (msgEl) {
          msgEl.textContent = err.message;
          msgEl.className = "cp-prof-msg show error";
        }
      } finally {
        e.target.value = "";
      }
    });

    // Save Profile Submit
    document.getElementById("cp-my-prof-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById("cp-my-prof-save");
      const msgEl = document.getElementById("cp-my-prof-msg");
      const dobVal = document.getElementById("cp-prof-dob").value;
      const ageRaw = document.getElementById("cp-prof-age").value;

      const payload = {
        fullName: document.getElementById("cp-prof-fullname").value.trim(),
        phone: document.getElementById("cp-prof-phone").value.trim(),
        dateOfBirth: dobVal || "",
        age: dobVal ? undefined : (ageRaw === "" ? null : Number(ageRaw)),
        gender: document.getElementById("cp-prof-gender").value,
        bloodType: document.getElementById("cp-prof-blood").value,
        address: document.getElementById("cp-prof-address").value.trim(),
        emergencyContactName: document.getElementById("cp-prof-emerg-name").value.trim(),
        emergencyContactPhone: document.getElementById("cp-prof-emerg-phone").value.trim(),
        avatar: activeAvatarDraft
      };

      if (activeUser && ["Admin", "Staff"].includes(activeUser.role)) {
        payload.specialization = document.getElementById("cp-prof-spec").value.trim();
        payload.bio = document.getElementById("cp-prof-bio").value.trim();
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";
      if (msgEl) msgEl.className = "cp-prof-msg";

      try {
        const res = await fetch("/api/auth/profile", {
          method: "PUT",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || data.success === false) {
          throw new Error(data.message || "Could not update profile.");
        }

        activeUser = data.data;
        if (typeof onSaveCallback === "function") {
          onSaveCallback(data.data);
        }

        if (msgEl) {
          msgEl.textContent = "Profile saved successfully!";
          msgEl.className = "cp-prof-msg show success";
        }
        setTimeout(() => {
          closeMyProfile();
        }, 650);
      } catch (err) {
        if (msgEl) {
          msgEl.textContent = err.message;
          msgEl.className = "cp-prof-msg show error";
        }
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Profile";
      }
    });
  }

  function openMyProfile(user, onSaved) {
    ensureModalsExist();
    activeUser = user ? { ...user } : {};
    activeAvatarDraft = activeUser.avatar || "";
    onSaveCallback = onSaved;

    document.getElementById("cp-my-prof-title").textContent = activeUser.fullName || "My Profile";
    document.getElementById("cp-my-prof-email").textContent = activeUser.email || "—";

    const badgesEl = document.getElementById("cp-my-prof-badges");
    badgesEl.innerHTML = `
      <span class="cp-prof-chip">${escapeHTML(activeUser.role || "Patient")} Account</span>
      ${activeUser.isGoogleLinked ? '<span class="cp-prof-chip chip-green">Google Linked</span>' : '<span class="cp-prof-chip">Email Account</span>'}
    `;

    document.getElementById("cp-prof-fullname").value = activeUser.fullName || "";
    document.getElementById("cp-prof-phone").value = activeUser.phone || "";
    document.getElementById("cp-prof-dob").value = activeUser.dateOfBirth || "";
    document.getElementById("cp-prof-age").value =
      activeUser.age !== null && activeUser.age !== undefined ? activeUser.age : "";
    document.getElementById("cp-prof-gender").value = activeUser.gender || "";
    document.getElementById("cp-prof-blood").value = activeUser.bloodType || "";
    document.getElementById("cp-prof-address").value = activeUser.address || "";
    document.getElementById("cp-prof-emerg-name").value = activeUser.emergencyContactName || "";
    document.getElementById("cp-prof-emerg-phone").value = activeUser.emergencyContactPhone || "";
    document.getElementById("cp-prof-spec").value = activeUser.specialization || "";
    document.getElementById("cp-prof-bio").value = activeUser.bio || "";

    const staffFields = document.getElementById("cp-prof-staff-fields");
    if (staffFields) {
      staffFields.style.display = ["Admin", "Staff"].includes(activeUser.role) ? "block" : "none";
    }

    const googleBtn = document.getElementById("cp-btn-use-google-photo");
    if (googleBtn) {
      googleBtn.style.display = activeUser.googlePicture ? "inline-flex" : "none";
    }

    const msgEl = document.getElementById("cp-my-prof-msg");
    if (msgEl) msgEl.className = "cp-prof-msg";

    updatePreviewAvatars();
    document.getElementById("cp-my-profile-overlay").classList.add("open");
  }

  async function inspectUser({ userId = "", name = "" }) {
    ensureModalsExist();
    const overlay = document.getElementById("cp-inspect-overlay");
    const nameEl = document.getElementById("cp-inspect-name");
    const emailEl = document.getElementById("cp-inspect-email");
    const badgesEl = document.getElementById("cp-inspect-badges");
    const avatarEl = document.getElementById("cp-inspect-avatar");
    const bodyEl = document.getElementById("cp-inspect-body");

    nameEl.textContent = name || "Loading profile...";
    emailEl.textContent = "Fetching full clinic record...";
    badgesEl.innerHTML = "";
    renderAvatar(avatarEl, { fullName: name || "U" });
    bodyEl.innerHTML = '<p style="text-align:center;color:#64748b;padding:30px;">Loading user profile &amp; clinic history...</p>';
    overlay.classList.add("open");

    try {
      const qs = new URLSearchParams();
      if (userId) qs.set("userId", userId);
      if (name) qs.set("name", name);

      const res = await fetch(`/api/admin/profile-lookup?${qs.toString()}`, {
        credentials: "same-origin",
        headers: { Accept: "application/json" }
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Could not load user profile.");
      }

      if (!data.registered) {
        const walkName = data.walkInName || name || "Walk-In Patient";
        nameEl.textContent = walkName;
        emailEl.textContent = "Walk-In Visitor (No Registered Portal Account)";
        badgesEl.innerHTML = `<span class="cp-prof-chip">Walk-In Queue Entry</span>`;
        renderAvatar(avatarEl, { fullName: walkName });

        const qHist = Array.isArray(data.queueHistory) ? data.queueHistory : [];
        bodyEl.innerHTML = `
          <div class="cp-dossier-grid">
            <div class="cp-dossier-item full">
              <div class="cp-dossier-label">Account Note</div>
              <div class="cp-dossier-val">This patient checked in directly at the reception desk without an online CarePoint portal account.</div>
            </div>
          </div>
          <div class="cp-prof-section-heading" style="margin-top:4px;">Queue History (${qHist.length})</div>
          ${qHist.length ? `<div class="cp-history-list">${qHist.map((q) => `
            <div class="cp-history-row">
              <div><strong>Queue #${escapeHTML(q.queueNumber)}</strong> • Priority ${escapeHTML(q.priority)}</div>
              <div style="color:#64748b;">${escapeHTML(formatDateTimeDisplay(q.createdAt))} • <strong>${escapeHTML(q.status)}</strong></div>
            </div>
          `).join("")}</div>` : '<p style="color:#64748b;font-size:13px;">No queue history found.</p>'}
        `;
        return;
      }

      const u = data.user;
      const appts = Array.isArray(data.appointments) ? data.appointments : [];
      const qHist = Array.isArray(data.queueHistory) ? data.queueHistory : [];

      nameEl.textContent = u.fullName;
      emailEl.textContent = u.email;
      renderAvatar(avatarEl, u);

      badgesEl.innerHTML = `
        <span class="cp-prof-chip">${escapeHTML(u.role)}</span>
        <span class="cp-prof-chip ${u.isActive ? "chip-green" : "chip-red"}">${u.isActive ? "Active" : "Disabled"}</span>
        ${u.isGoogleLinked ? '<span class="cp-prof-chip chip-green">Google Linked</span>' : '<span class="cp-prof-chip">Email Account</span>'}
      `;

      const ageText = u.age !== null && u.age !== undefined ? `${u.age} yrs` : "Not specified";
      const dobText = u.dateOfBirth ? formatDateDisplay(u.dateOfBirth) : "Not specified";

      bodyEl.innerHTML = `
        <div class="cp-prof-section-heading" style="margin-top:0;">Personal &amp; Contact Information</div>
        <div class="cp-dossier-grid">
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Contact Number</div>
            <div class="cp-dossier-val">${escapeHTML(u.phone || "Not provided")}</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Age / Date of Birth</div>
            <div class="cp-dossier-val">${escapeHTML(ageText)} (${escapeHTML(dobText)})</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Gender / Sex</div>
            <div class="cp-dossier-val">${escapeHTML(u.gender || "Not specified")}</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Blood Type</div>
            <div class="cp-dossier-val">${escapeHTML(u.bloodType || "Not specified")}</div>
          </div>
          <div class="cp-dossier-item full">
            <div class="cp-dossier-label">Home Address</div>
            <div class="cp-dossier-val">${escapeHTML(u.address || "Not provided")}</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Emergency Contact</div>
            <div class="cp-dossier-val">${escapeHTML(u.emergencyContactName || "Not provided")}</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Emergency Contact Number</div>
            <div class="cp-dossier-val">${escapeHTML(u.emergencyContactPhone || "Not provided")}</div>
          </div>
          <div class="cp-dossier-item">
            <div class="cp-dossier-label">Account Joined</div>
            <div class="cp-dossier-val">${escapeHTML(formatDateDisplay(u.createdAt))}</div>
          </div>
          ${["Admin", "Staff"].includes(u.role) ? `
            <div class="cp-dossier-item">
              <div class="cp-dossier-label">Position / Specialization</div>
              <div class="cp-dossier-val">${escapeHTML(u.specialization || "General Clinic Personnel")}</div>
            </div>
            <div class="cp-dossier-item full">
              <div class="cp-dossier-label">Bio / Notes</div>
              <div class="cp-dossier-val">${escapeHTML(u.bio || "—")}</div>
            </div>
          ` : `
            <div class="cp-dossier-item">
              <div class="cp-dossier-label">Google Sign-In</div>
              <div class="cp-dossier-val">${u.isGoogleLinked ? "Connected" : "Standard Email"}</div>
            </div>
          `}
        </div>

        <div class="cp-prof-section-heading">Appointment History (${appts.length})</div>
        ${appts.length ? `<div class="cp-history-list">${appts.map((a) => `
          <div class="cp-history-row">
            <div>
              <strong>${escapeHTML(formatDateTimeDisplay(a.appointmentDate))}</strong>
              <div style="font-size:12px;color:#64748b;">${escapeHTML(a.reason || "—")}</div>
            </div>
            <span class="status-pill status-${escapeHTML(String(a.status || "").toLowerCase())}">${escapeHTML(a.status)}</span>
          </div>
        `).join("")}</div>` : '<p style="color:#64748b;font-size:13px;margin-bottom:16px;">No appointments booked yet.</p>'}

        <div class="cp-prof-section-heading">Priority Queue History (${qHist.length})</div>
        ${qHist.length ? `<div class="cp-history-list">${qHist.map((q) => `
          <div class="cp-history-row">
            <div><strong>Queue #${escapeHTML(q.queueNumber)}</strong> • Priority Level ${escapeHTML(q.priority)}</div>
            <div style="font-size:12px;color:#64748b;">${escapeHTML(formatDateTimeDisplay(q.createdAt))} • <strong>${escapeHTML(q.status)}</strong></div>
          </div>
        `).join("")}</div>` : '<p style="color:#64748b;font-size:13px;">No queue entries recorded.</p>'}
      `;
    } catch (err) {
      bodyEl.innerHTML = `<p style="color:#dc2626;text-align:center;padding:24px;">${escapeHTML(err.message)}</p>`;
    }
  }

  // CSP-safe global capture listener for broken avatar image fallback
  document.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      if (target && target.tagName === "IMG" && target.classList.contains("cp-avatar-img")) {
        const initial = target.getAttribute("data-fallback-initial") || "U";
        const span = document.createElement("span");
        span.textContent = initial;
        target.replaceWith(span);
      }
    },
    true
  );

  window.CarePointProfile = {
    renderAvatar,
    avatarHtml,
    isProfileIncomplete,
    openMyProfile,
    inspectUser
  };
})();
