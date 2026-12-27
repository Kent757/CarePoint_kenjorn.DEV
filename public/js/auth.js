const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

const loginView = document.getElementById("login-view");
const signupView = document.getElementById("signup-view");

const loginMessage = document.getElementById("login-message");
const signupMessage = document.getElementById("signup-message");

const loginButton = document.getElementById("login-button");
const signupButton = document.getElementById("signup-button");

const showSignupLink = document.getElementById("show-signup");
const showLoginLink = document.getElementById("show-login");
const showPasswordCheckbox = document.getElementById("show-password");
const signupPasswordInput = document.getElementById("signup-password");
const signupPasswordFeedback = document.getElementById("signup-password-feedback");
const signupPasswordMeter = document.getElementById("signup-password-meter");
const signupPasswordStrength = document.getElementById("signup-password-strength");

function evaluatePasswordStrength(password) {
  const types = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ];
  const typeCount = types.filter(Boolean).length;
  const hasMinimumLength = password.length >= 12;

  return {
    typeCount,
    score: Number(hasMinimumLength) + typeCount,
    isStrong: hasMinimumLength && typeCount >= 3
  };
}

function updateSignupPasswordStrength() {
  if (!signupPasswordInput || !signupPasswordFeedback || !signupPasswordMeter || !signupPasswordStrength) return;

  const password = signupPasswordInput.value;
  const result = evaluatePasswordStrength(password);
  const score = password ? result.score : 0;
  const strength = !password ? "empty" : result.isStrong ? "strong" : score >= 3 ? "fair" : "weak";

  signupPasswordFeedback.dataset.strength = strength;
  signupPasswordMeter.style.width = `${Math.min(score, 5) * 20}%`;
  signupPasswordFeedback.querySelector(".auth-password-meter").setAttribute("aria-valuenow", String(Math.min(score, 5)));

  if (!password) {
    signupPasswordStrength.textContent = "Use 12+ characters and at least 3 types: uppercase, lowercase, number, or symbol.";
  } else if (result.isStrong) {
    signupPasswordStrength.textContent = "Strong password";
  } else if (!password || password.length < 12) {
    signupPasswordStrength.textContent = `Add ${12 - password.length} more character${12 - password.length === 1 ? "" : "s"}.`;
  } else {
    signupPasswordStrength.textContent = `Add ${3 - result.typeCount} more character type${3 - result.typeCount === 1 ? "" : "s"}.`;
  }
}

if (signupPasswordInput) {
  signupPasswordInput.addEventListener("input", updateSignupPasswordStrength);
}

// Use the current website's origin.
// For the real application, open http://localhost:3000.
const API_BASE = window.location.origin;

function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.className = `auth-message ${type}`;
}

function clearMessages() {
  showMessage(loginMessage, "");
  showMessage(signupMessage, "");
}

function showLogin() {
  if (loginView) loginView.classList.remove("auth-hidden");
  if (signupView) signupView.classList.add("auth-hidden");

  clearMessages();
  setTimeout(() => renderGoogleButton("google-login-btn"), 50);
}

function showSignup() {
  if (signupView) signupView.classList.remove("auth-hidden");
  if (loginView) loginView.classList.add("auth-hidden");

  clearMessages();
  setTimeout(() => renderGoogleButton("google-signup-btn"), 50);
}

// Switch between login and signup.
if (showSignupLink) {
  showSignupLink.addEventListener("click", (event) => {
    event.preventDefault();
    showSignup();
    window.location.hash = "signup";
  });
}

if (showLoginLink) {
  showLoginLink.addEventListener("click", (event) => {
    event.preventDefault();
    showLogin();
    window.location.hash = "login";
  });
}

window.addEventListener("hashchange", () => {
  if (window.location.hash === "#signup") {
    showSignup();
  } else {
    showLogin();
  }
});

// Show or hide the login password.
if (showPasswordCheckbox) {
  showPasswordCheckbox.addEventListener("change", () => {
    const passwordInput = document.getElementById("login-password");

    if (passwordInput) {
      passwordInput.type = showPasswordCheckbox.checked
        ? "text"
        : "password";
    }
  });
}

// Safely read JSON responses and report unexpected HTML responses.
async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.toLowerCase().includes("application/json")) {
    const page = window.location.href;

    throw new Error(
      `The server returned HTML instead of JSON. ` +
      `Open CarePoint using http://localhost:3000, not VS Code Live Preview. ` +
      `Current page: ${page}`
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid JSON response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || `Request failed (HTTP ${response.status}).`
    );
  }

  return result;
}

// Send an API request.
async function sendRequest(endpoint, data) {
  let response;

  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      credentials: "same-origin",
      body: JSON.stringify(data)
    });
  } catch {
    throw new Error(
      "Cannot connect to the server. Make sure Node.js is running at http://localhost:3000."
    );
  }

  return await readResponse(response);
}

// ==================== LOGIN ====================

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document
      .getElementById("login-email")
      .value.trim();

    const password = document
      .getElementById("login-password")
      .value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    showMessage(loginMessage, "");

    try {
      const result = await sendRequest("/api/auth/login", {
        email,
        password
      });

      const role = result.data?.role;

      const destinations = {
        Admin: "/admin.html",
        Staff: "/staff.html",
        Patient: "/patient.html"
      };

      if (!destinations[role]) {
        throw new Error(
          "Your account role is missing or not recognized. Please contact the administrator."
        );
      }

      showMessage(
        loginMessage,
        "Login successful! Redirecting...",
        "success"
      );

      window.location.assign(destinations[role]);
    } catch (error) {
      showMessage(
        loginMessage,
        error.message || "Unable to sign in. Please try again.",
        "error"
      );
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  });
}

// ==================== SIGNUP ====================

if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = document
      .getElementById("signup-name")
      .value.trim();

    const email = document
      .getElementById("signup-email")
      .value.trim();

    const phone = document
      .getElementById("signup-phone")
      .value.trim();

    const password = document
      .getElementById("signup-password")
      .value;

    const confirmPassword = document
      .getElementById("signup-confirm-password")
      .value;

    const terms = document.getElementById("signup-terms");

    if (!evaluatePasswordStrength(password).isStrong) {
      showMessage(
        signupMessage,
        "Use at least 12 characters and at least 3 types: uppercase, lowercase, number, or symbol.",
        "error"
      );
      return;
    }

    if (password !== confirmPassword) {
      showMessage(
        signupMessage,
        "Passwords do not match.",
        "error"
      );
      return;
    }

    if (!terms || !terms.checked) {
      showMessage(
        signupMessage,
        "Please confirm your registration information.",
        "error"
      );
      return;
    }

    signupButton.disabled = true;
    signupButton.textContent = "Creating account...";

    showMessage(signupMessage, "");

    try {
      await sendRequest("/api/auth/register", {
        fullName,
        email,
        phone,
        password
      });

      signupForm.reset();
      updateSignupPasswordStrength();

      showLogin();
      window.location.hash = "login";

      document.getElementById("login-email").value = email;

      showMessage(
        loginMessage,
        "Account created successfully! You can now sign in.",
        "success"
      );
    } catch (error) {
      showMessage(
        signupMessage,
        error.message || "Unable to create your account.",
        "error"
      );
    } finally {
      signupButton.disabled = false;
      signupButton.textContent = "Create Patient Account";
    }
  });
}

// Display the selected view on page load.
if (window.location.hash === "#signup") {
  showSignup();
} else {
  showLogin();
}

// ==================== EXISTING SESSION ====================

async function checkExistingSession() {
  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      method: "GET",
      headers: {
        "Accept": "application/json"
      },
      credentials: "same-origin"
    });

    // A 401 is expected when nobody is logged in.
    if (response.status === 401) return;

    const result = await readResponse(response);

    if (result.success && result.data) {
      const destinations = {
        Admin: "/admin.html",
        Staff: "/staff.html",
        Patient: "/patient.html"
      };

      const destination = destinations[result.data.role];

      if (destination) {
        window.location.replace(destination);
      }
    }
  } catch (error) {
    console.error("Session check:", error.message);
  }
}

checkExistingSession();

// ==================== GOOGLE SIGN-IN ====================

let googleClientId =
  "780113516506-j3rcp9ig6amovmmbfoikjkvb2gko5v79.apps.googleusercontent.com";

async function fetchGoogleClientId() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/google-config`, {
      headers: { Accept: "application/json" }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.clientId) {
        googleClientId = data.clientId;
      }
    }
  } catch (err) {
    console.warn("Could not fetch remote Google Client ID:", err.message);
  }
}

async function handleGoogleCredentialResponse(response) {
  if (!response || !response.credential) {
    showMessage(loginMessage, "Google Sign-In was cancelled or failed.", "error");
    return;
  }

  clearMessages();
  showMessage(loginMessage, "Verifying Google Account...", "success");
  showMessage(signupMessage, "Verifying Google Account...", "success");

  try {
    const result = await sendRequest("/api/auth/google", {
      credential: response.credential
    });

    const role = result.data?.role;
    const destinations = {
      Admin: "/admin.html",
      Staff: "/staff.html",
      Patient: "/patient.html"
    };

    if (!destinations[role]) {
      throw new Error(
        "Your account role is missing or not recognized. Please contact the administrator."
      );
    }

    showMessage(
      loginMessage,
      "Google Sign-In successful! Redirecting...",
      "success"
    );
    showMessage(
      signupMessage,
      "Google Sign-In successful! Redirecting...",
      "success"
    );

    window.location.assign(destinations[role]);
  } catch (error) {
    showMessage(
      loginMessage,
      error.message || "Google Sign-In failed. Please try again.",
      "error"
    );
    showMessage(
      signupMessage,
      error.message || "Google Sign-In failed. Please try again.",
      "error"
    );
  }
}

function renderGoogleButton(containerId) {
  const container = document.getElementById(containerId);
  if (
    !container ||
    typeof google === "undefined" ||
    !google.accounts ||
    !google.accounts.id
  ) {
    return;
  }

  container.innerHTML = "";

  google.accounts.id.renderButton(container, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: containerId.includes("signup") ? "signup_with" : "signin_with",
    shape: "rectangular",
    logo_alignment: "left",
    width: 320
  });
}

function initGoogleSignIn() {
  if (
    typeof google === "undefined" ||
    !google.accounts ||
    !google.accounts.id
  ) {
    // Retry when Google client script has loaded
    setTimeout(initGoogleSignIn, 200);
    return;
  }

  try {
    google.accounts.id.initialize({
      client_id: googleClientId,
      callback: handleGoogleCredentialResponse,
      auto_select: false,
      cancel_on_tap_outside: true
    });

    renderGoogleButton("google-login-btn");
    renderGoogleButton("google-signup-btn");
  } catch (err) {
    console.error("Google accounts initialize error:", err.message);
  }
}

fetchGoogleClientId().finally(() => {
  initGoogleSignIn();
});

// ==================== BRAND PANEL BACKGROUND CAROUSEL (DESKTOP) ====================

const AUTH_BG_SLIDES = [
  {
    src: "./images/clinic-login-doctor.jpg",
    position: "center 32%"
  },
  {
    src: "./images/clinic-login-booking.jpg",
    position: "42% 38%"
  },
  {
    src: "./images/clinic-login-reception.jpg",
    position: "34% center"
  }
];

function initAuthBackgroundCarousel() {
  const slidesContainer = document.getElementById("auth-bg-slides");
  const dotsContainer = document.getElementById("auth-bg-dots");
  if (!slidesContainer || !dotsContainer || AUTH_BG_SLIDES.length === 0) return;

  if (AUTH_BG_SLIDES.length === 1) {
    dotsContainer.hidden = true;
    return;
  }

  const desktopQuery = window.matchMedia("(min-width: 769px)");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SLIDE_INTERVAL_MS = 5500;

  let activeIndex = 0;
  let timerId = null;

  const firstSlide = slidesContainer.querySelector(".auth-bg-slide");
  const slideElements = AUTH_BG_SLIDES.map((slide, index) => {
    const el = index === 0 && firstSlide ? firstSlide : document.createElement("div");
    el.className = `auth-bg-slide${index === 0 ? " is-active" : ""}`;
    el.style.backgroundImage = `url("${slide.src}")`;
    el.style.backgroundPosition = slide.position || "center center";
    if (!el.parentNode) {
      slidesContainer.appendChild(el);
    }
    return el;
  });

  dotsContainer.innerHTML = "";
  dotsContainer.hidden = false;

  const dotElements = slideElements.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `auth-bg-dot${index === 0 ? " is-active" : ""}`;
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-selected", String(index === 0));
    dot.setAttribute("aria-label", `Show background slide ${index + 1}`);
    dot.addEventListener("click", () => {
      goToSlide(index);
      startAutoAdvance();
    });
    dotsContainer.appendChild(dot);
    return dot;
  });

  function goToSlide(nextIndex) {
    const normalizedIndex = (nextIndex + slideElements.length) % slideElements.length;
    if (normalizedIndex === activeIndex) return;

    slideElements[activeIndex].classList.remove("is-active");
    dotElements[activeIndex].classList.remove("is-active");
    dotElements[activeIndex].setAttribute("aria-selected", "false");

    activeIndex = normalizedIndex;
    slideElements[activeIndex].classList.add("is-active");
    dotElements[activeIndex].classList.add("is-active");
    dotElements[activeIndex].setAttribute("aria-selected", "true");
  }

  function stopAutoAdvance() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startAutoAdvance() {
    stopAutoAdvance();
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;
    timerId = setInterval(() => {
      goToSlide(activeIndex + 1);
    }, SLIDE_INTERVAL_MS);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoAdvance();
    } else {
      startAutoAdvance();
    }
  });

  if (typeof desktopQuery.addEventListener === "function") {
    desktopQuery.addEventListener("change", startAutoAdvance);
  }
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", startAutoAdvance);
  }

  startAutoAdvance();
}

initAuthBackgroundCarousel();
