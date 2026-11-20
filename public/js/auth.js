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
}

function showSignup() {
  if (signupView) signupView.classList.remove("auth-hidden");
  if (loginView) loginView.classList.add("auth-hidden");

  clearMessages();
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

    if (password.length < 8) {
      showMessage(
        signupMessage,
        "Password must be at least 8 characters.",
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