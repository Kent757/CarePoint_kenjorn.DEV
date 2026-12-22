/**
 * CarePoint Clinic Management System
 * Information Modal Component — Policy, Privacy, Help & Info
 */
(function () {
  "use strict";

  const MODAL_HTML = `
  <div id="carepoint-info-overlay" class="cp-info-overlay" role="dialog" aria-modal="true" aria-labelledby="cp-modal-main-title">
    <div class="cp-info-card">
      <!-- Modal Header -->
      <header class="cp-info-header">
        <div class="cp-info-brand">
          <div class="cp-info-brand-icon" aria-hidden="true">+</div>
          <div class="cp-info-title-group">
            <h3 id="cp-modal-main-title">CarePoint Information Center</h3>
            <p>Official Policies, Privacy Guidelines, Help & System Details</p>
          </div>
        </div>
        <button type="button" class="cp-info-close-btn" id="cp-info-close-btn" aria-label="Close modal">&times;</button>
      </header>

      <!-- Navigation Tabs -->
      <nav class="cp-info-nav" role="tablist" aria-label="Information categories">
        <button type="button" class="cp-info-tab active" data-tab="policy" role="tab" aria-selected="true" id="tab-btn-policy">
          <span>📜 Clinic Policy</span>
        </button>
        <button type="button" class="cp-info-tab" data-tab="privacy" role="tab" aria-selected="false" id="tab-btn-privacy">
          <span>🔒 Privacy Policy</span>
        </button>
        <button type="button" class="cp-info-tab" data-tab="help" role="tab" aria-selected="false" id="tab-btn-help">
          <span>❓ Help & FAQs</span>
        </button>
        <button type="button" class="cp-info-tab" data-tab="info" role="tab" aria-selected="false" id="tab-btn-info">
          <span>ℹ️ System Info</span>
        </button>
      </nav>

      <!-- Modal Body / Tab Panels -->
      <div class="cp-info-body">

        <!-- ==================== TAB 1: CLINIC POLICY ==================== -->
        <div class="cp-info-panel active" id="cp-panel-policy" role="tabpanel" aria-labelledby="tab-btn-policy">
          
          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">1</span>
              Priority Queue Triage Protocol
            </h4>
            <p>
              CarePoint utilizes an algorithmic <strong>Min-Heap Priority Queue</strong> to ensure fair, transparent, and medically urgent triage for every patient. Priority is assigned as follows:
            </p>

            <table class="cp-table">
              <thead>
                <tr>
                  <th style="width: 15%;">Priority</th>
                  <th style="width: 25%;">Category</th>
                  <th style="width: 35%;">Clinical Criteria</th>
                  <th style="width: 25%;">Triage Order</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong style="color: #dc2626;">Level 1</strong></td>
                  <td><strong>Emergency</strong></td>
                  <td>Chest pain, acute respiratory distress, trauma, severe bleeding</td>
                  <td><span style="color: #dc2626; font-weight: 600;">Immediate / Top Priority</span></td>
                </tr>
                <tr>
                  <td><strong style="color: #ea580c;">Level 2</strong></td>
                  <td><strong>Senior Citizen</strong></td>
                  <td>Patients aged 60 years and above with valid Senior ID</td>
                  <td>Fast-track consultation</td>
                </tr>
                <tr>
                  <td><strong style="color: #2563eb;">Level 3</strong></td>
                  <td><strong>PWD & Pregnant</strong></td>
                  <td>Persons with disability & pregnant mothers</td>
                  <td>Fast-track consultation</td>
                </tr>
                <tr>
                  <td><strong style="color: #64748b;">Level 4</strong></td>
                  <td><strong>Regular</strong></td>
                  <td>General consultation, routine follow-ups, medical check-ups</td>
                  <td>First-Come, First-Served</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">2</span>
              Appointment Scheduling & Check-In Rules
            </h4>
            <div class="cp-card-highlight accent-blue">
              <h4>Lead Time & Arrival Policy</h4>
              <p>
                Appointments must be scheduled through the Patient Portal at least <strong>1 hour</strong> prior to the chosen consultation slot. Patients must check in at the clinic reception or monitor the digital queue at least <strong>15 minutes</strong> before their consultation time.
              </p>
            </div>
            <ul class="cp-list">
              <li><strong>Late Arrivals:</strong> Patients arriving more than 20 minutes past their booked time may forfeit their priority slot and will be transferred to regular walk-in queueing.</li>
              <li><strong>Active Queue Limit:</strong> Each patient may hold only one active queue ticket per consultation day to prevent queue congestion.</li>
              <li><strong>Cancellation Notice:</strong> You may cancel pending appointments directly from your dashboard up to 2 hours before the appointment without penalty.</li>
            </ul>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">3</span>
              Patient Code of Conduct
            </h4>
            <p>
              To maintain a safe, healing environment, all visitors, patients, and guardians are expected to adhere to respectful communication with clinical staff and fellow patients. Verbal abuse, harassment, or queue disruption is strictly prohibited and subject to security intervention.
            </p>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">4</span>
              Prescriptions & Medical Records
            </h4>
            <p>
              Prescriptions, medical certificates, diagnostic laboratory referrals, and fitness clearances are issued exclusively following a completed clinical consultation by an authorized licensed medical practitioner.
            </p>
          </div>

        </div>

        <!-- ==================== TAB 2: PRIVACY POLICY ==================== -->
        <div class="cp-info-panel" id="cp-panel-privacy" role="tabpanel" aria-labelledby="tab-btn-privacy">
          
          <div class="cp-card-highlight accent-emerald">
            <h4>Data Privacy Act of 2012 Compliance</h4>
            <p>
              CarePoint Clinic is fully committed to upholding patient rights under <strong>Republic Act No. 10173</strong> (Philippine Data Privacy Act of 2012) and international medical confidentiality standards. Your health records and personal information are strictly protected.
            </p>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">🔒</span>
              Information We Collect
            </h4>
            <ul class="cp-list">
              <li><strong>Patient Demographics:</strong> Full Name, Email Address, Contact Number, and Account Credentials.</li>
              <li><strong>Triage & Health Classification:</strong> Priority status (Senior, PWD, Emergency, Regular), reason for visit, and consultation history.</li>
              <li><strong>System Access Logs:</strong> Sign-in timestamps, security audit trails, and queue transactional updates.</li>
            </ul>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">🛡️</span>
              How We Protect & Use Your Data
            </h4>
            <p>
              Your data is collected solely for healthcare delivery, patient identification, queue allocation, and appointment management. We implement enterprise-grade security measures:
            </p>
            <ul class="cp-list">
              <li><strong>Encrypted Passwords:</strong> Passwords are cryptographically hashed using salted <code>bcrypt</code> algorithms and cannot be decrypted by anyone, including administrators.</li>
              <li><strong>Role-Based Access Control (RBAC):</strong> Strict authorization boundaries ensure patients can only view their own appointments and records.</li>
              <li><strong>Input Sanitization:</strong> Comprehensive server-side validation and sanitization filters prevent cross-site scripting (XSS) and injection vulnerabilities.</li>
              <li><strong>No Third-Party Sharing:</strong> We do not sell, rent, or trade patient health records or contact information to any external advertisers or commercial entities.</li>
            </ul>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">⚖️</span>
              Your Rights as a Data Subject
            </h4>
            <p>Under RA 10173, you retain the following statutory rights:</p>
            <ul class="cp-list">
              <li><strong>Right to be Informed:</strong> Transparent knowledge of how your health data is gathered and handled.</li>
              <li><strong>Right to Access:</strong> Inspect your appointment history and account profile at any time.</li>
              <li><strong>Right to Rectification:</strong> Request corrections to inaccurate, outdated, or incomplete details.</li>
              <li><strong>Right to Erasure or Blocking:</strong> Request account deactivation or removal of non-statutory medical records.</li>
            </ul>
            <p style="margin-top: 10px; font-size: 13px; color: #64748b;">
              For privacy inquiries or compliance concerns, contact our Data Protection Officer at: <strong style="color: #2563eb;">privacy@carepoint.clinic</strong>.
            </p>
          </div>

        </div>

        <!-- ==================== TAB 3: HELP & FAQS ==================== -->
        <div class="cp-info-panel" id="cp-panel-help" role="tabpanel" aria-labelledby="tab-btn-help">
          
          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">❓</span>
              Frequently Asked Questions (FAQs)
            </h4>

            <div class="cp-faq-item open">
              <div class="cp-faq-question">How does the priority queue work?</div>
              <div class="cp-faq-answer">
                CarePoint's priority queue is driven by a Min-Heap algorithm. When you check in, you are assigned a priority level (Level 1: Emergency, Level 2: Senior, Level 3: PWD/Pregnant, Level 4: Regular). Patients with higher medical urgency are automatically prioritized at the front of the queue, while patients with identical priority are served based on their check-in time.
              </div>
            </div>

            <div class="cp-faq-item">
              <div class="cp-faq-question">How do I book an appointment?</div>
              <div class="cp-faq-answer">
                Log in to your Patient Portal and navigate to <strong>My Appointments</strong>. Click on <strong>Book New Appointment</strong>, select your preferred date and time, state your medical consultation reason, and click <strong>Submit Appointment Request</strong>. Your appointment will appear in your appointment list and will be reviewed by clinic staff.
              </div>
            </div>

            <div class="cp-faq-item">
              <div class="cp-faq-question">Can I cancel an appointment after booking?</div>
              <div class="cp-faq-answer">
                Yes. Go to <strong>My Appointments</strong>, find the booking you wish to cancel, and click the <strong>Cancel</strong> button. You can cancel pending or scheduled appointments up to 2 hours before the appointment time.
              </div>
            </div>

            <div class="cp-faq-item">
              <div class="cp-faq-question">How will I know when my queue number is called?</div>
              <div class="cp-faq-answer">
                The <strong>Queue Status</strong> screen updates in real time to show who is currently being served and your current position in line. Clinic display monitors will call your ticket number, and staff/admin portals trigger automated chime alerts.
              </div>
            </div>

            <div class="cp-faq-item">
              <div class="cp-faq-question">What if I miss my turn in the queue?</div>
              <div class="cp-faq-answer">
                If your number is called multiple times without response, your status will be placed on hold. Please inform the triage front desk immediately upon arrival so the staff can re-activate your ticket.
              </div>
            </div>

            <div class="cp-faq-item">
              <div class="cp-faq-question">What should I bring to my clinic appointment?</div>
              <div class="cp-faq-answer">
                Please bring a government-issued photo ID, your Senior Citizen or PWD identification card (if applicable for priority verification), and any prior medical laboratory results or current medication prescriptions.
              </div>
            </div>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">📞</span>
              Clinic Contact & Emergency Hotlines
            </h4>
            <div class="cp-specs-grid">
              <div class="cp-spec-card">
                <div class="cp-spec-label">🚨 Emergency Hotline</div>
                <div class="cp-spec-val" style="color: #dc2626;">(02) 8911-CARE (2273)</div>
                <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">Available 24/7 for acute emergencies</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">🏥 Reception & Inquiries</div>
                <div class="cp-spec-val">(02) 8800-4357 (HELP)</div>
                <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">Mon – Sat: 8:00 AM – 6:00 PM</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">📱 Mobile Support</div>
                <div class="cp-spec-val">+63 917 800 CARE</div>
                <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">SMS & WhatsApp Support Desk</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">✉️ Email Support</div>
                <div class="cp-spec-val" style="color: #2563eb;">support@carepoint.clinic</div>
                <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">General help & ticket inquiries</div>
              </div>
            </div>
          </div>

        </div>

        <!-- ==================== TAB 4: SYSTEM INFO ==================== -->
        <div class="cp-info-panel" id="cp-panel-info" role="tabpanel" aria-labelledby="tab-btn-info">
          
          <div class="cp-card-highlight accent-blue">
            <h4>CarePoint Clinic Management System</h4>
            <p>
              An integrated healthcare platform designed for high-efficiency patient scheduling, equitable priority queueing, and real-time clinic operations.
            </p>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">⚙️</span>
              Technical Specifications & Architecture
            </h4>
            <div class="cp-specs-grid">
              <div class="cp-spec-card">
                <div class="cp-spec-label">Platform Version</div>
                <div class="cp-spec-val">CarePoint v1.0.0 (Release)</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">Core Runtime</div>
                <div class="cp-spec-val">Node.js v24 · Express 5</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">Database Engine</div>
                <div class="cp-spec-val">MongoDB · Mongoose ODM</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">Triage Algorithm</div>
                <div class="cp-spec-val">Min-Heap Priority Queue O(log n)</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">Audio System</div>
                <div class="cp-spec-val">Web Audio API Sound Engine</div>
              </div>
              <div class="cp-spec-card">
                <div class="cp-spec-label">Authentication</div>
                <div class="cp-spec-val">Role-Based (Admin, Staff, Patient)</div>
              </div>
            </div>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">🎓</span>
              Project & Development Credits
            </h4>
            <p>
              This system was conceptualized and implemented as a comprehensive <strong>Data Structures and Algorithms (DSA)</strong> capstone project, demonstrating algorithmic optimization through priority queues, asynchronous real-time event orchestration, and responsive healthcare UX design.
            </p>
            <ul class="cp-list">
              <li><strong>Lead Developer:</strong> Kent & CarePoint Engineering Team</li>
              <li><strong>Institution / Course:</strong> Computer Science · Data Structures & Algorithms</li>
              <li><strong>License:</strong> Academic & Clinical Demonstration License</li>
              <li><strong>Location:</strong> Metro Manila, Philippines</li>
            </ul>
          </div>

          <div class="cp-section">
            <h4 class="cp-section-title">
              <span class="cp-badge-icon">✨</span>
              Key Capabilities
            </h4>
            <ul class="cp-list">
              <li><strong>Automated Triage:</strong> Immediate recognition of emergency and priority patients.</li>
              <li><strong>Real-time Audio Chimes:</strong> Immediate audio notifications on admissions, cancellations, and logins.</li>
              <li><strong>Single-Page Dashboard Architecture:</strong> Fast tab switching with URL state restoration and no full-page reloads.</li>
              <li><strong>Audit Logging:</strong> Real-time security tracking of staff logins, queue movements, and appointment updates.</li>
            </ul>
          </div>

        </div>

      </div>

      <!-- Modal Footer -->
      <footer class="cp-info-footer">
        <div>
          <span>CarePoint Clinic Management System · Version 1.0.0</span>
        </div>
        <button type="button" class="cp-info-btn-close" id="cp-info-btn-close-bottom">Close</button>
      </footer>
    </div>
  </div>
  `;

  // Helper to ensure modal is in DOM
  function ensureModalInDOM() {
    if (!document.getElementById("carepoint-info-overlay")) {
      const container = document.createElement("div");
      container.innerHTML = MODAL_HTML;
      document.body.appendChild(container.firstElementChild);
      if (document.body.classList.contains("patient-body")) {
        document.getElementById("tab-btn-info")?.remove();
        document.getElementById("cp-panel-info")?.remove();
        const subtitle = document.querySelector("#carepoint-info-overlay .cp-info-title-group p");
        if (subtitle) subtitle.textContent = "Official Policies, Privacy Guidelines & Help";
      }
      bindModalEvents();
    }
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  // Switch to specific tab
  function switchTab(tabKey) {
    const validTabs = document.body.classList.contains("patient-body")
      ? ["policy", "privacy", "help"]
      : ["policy", "privacy", "help", "info"];
    if (!validTabs.includes(tabKey)) tabKey = "policy";

    const overlay = document.getElementById("carepoint-info-overlay");
    if (!overlay) return;

    // Update buttons
    overlay.querySelectorAll(".cp-info-tab").forEach((btn) => {
      const isTarget = btn.dataset.tab === tabKey;
      btn.classList.toggle("active", isTarget);
      btn.setAttribute("aria-selected", isTarget ? "true" : "false");
    });

    // Update panels
    overlay.querySelectorAll(".cp-info-panel").forEach((panel) => {
      const isTarget = panel.id === `cp-panel-${tabKey}`;
      panel.classList.toggle("active", isTarget);
    });

    // Reset scroll to top
    const body = overlay.querySelector(".cp-info-body");
    if (body) body.scrollTop = 0;
  }

  // Open modal
  function openModal(initialTab = "policy") {
    // If mobile sidebar is open in admin, patient, or staff, close it
    const layout = document.querySelector(".admin-layout, .patient-layout, .staff-layout");
    if (layout) {
      layout.classList.remove("mobile-sidebar-open");
    }

    ensureModalInDOM();
    const overlay = document.getElementById("carepoint-info-overlay");
    if (!overlay) return;

    switchTab(initialTab);
    overlay.classList.add("open");
    document.body.style.overflow = "hidden"; // Prevent background scrolling
  }

  // Close modal
  function closeModal() {
    const overlay = document.getElementById("carepoint-info-overlay");
    if (!overlay) return;

    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  // Event bindings
  function bindModalEvents() {
    const overlay = document.getElementById("carepoint-info-overlay");
    if (!overlay) return;

    // Close button (top right)
    const closeBtn = document.getElementById("cp-info-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);

    // Close button (bottom right)
    const bottomCloseBtn = document.getElementById("cp-info-btn-close-bottom");
    if (bottomCloseBtn) bottomCloseBtn.addEventListener("click", closeModal);

    // Backdrop click
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });

    // Tab buttons
    overlay.querySelectorAll(".cp-info-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        if (tab) switchTab(tab);
      });
    });

    // FAQ Accordion clicks
    overlay.querySelectorAll(".cp-faq-question").forEach((q) => {
      q.addEventListener("click", () => {
        const item = q.closest(".cp-faq-item");
        if (item) {
          item.classList.toggle("open");
        }
      });
    });
  }

  // Global Keydown for Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const overlay = document.getElementById("carepoint-info-overlay");
      if (overlay && overlay.classList.contains("open")) {
        closeModal();
      }
    }
  });

  // Global delegation for triggers: e.g. <a href="#policy" data-open-modal="policy"> or data-modal-target="privacy"
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-modal], [data-modal-target]");
    if (trigger) {
      e.preventDefault();
      const tab = trigger.dataset.openModal || trigger.dataset.modalTarget || "policy";
      openModal(tab);
    }
  });

  // Expose global controller
  window.CarePointInfoModal = {
    open: openModal,
    close: closeModal,
    switchTab: switchTab
  };

  // Auto-init when DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureModalInDOM);
  } else {
    ensureModalInDOM();
  }
})();
