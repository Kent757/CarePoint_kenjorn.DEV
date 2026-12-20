const API = {
  me: "/api/auth/me",
  logout: "/api/auth/logout"
};

const patientName = document.getElementById("patient-name");
const messageBox = document.getElementById("dashboard-message");
const logoutButton = document.getElementById("logout-button");

function showMessage(message, type = "error") {
  messageBox.textContent = message;
  messageBox.className = `auth-message ${type}`;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin"
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Request failed.");
  }

  return result;
}

function redirectToLogin() {
  window.location.replace("/index.html");
}

async function loadPatientProfile() {
  try {
    const result = await apiRequest(API.me);
    const user = result.data;

    if (user.role !== "Patient") {
      if (user.role === "Admin") {
        window.location.replace("/admin.html");
      } else {
        window.location.replace("/dashboard.html");
      }

      return false;
    }

    patientName.textContent = user.fullName || "Patient";

    return true;
  } catch (error) {
    redirectToLogin();
    return false;
  }
}

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = "Signing out...";

  try {
    await apiRequest(API.logout, {
      method: "POST"
    });

    redirectToLogin();
  } catch (error) {
    showMessage(error.message);
    logoutButton.disabled = false;
    logoutButton.textContent = "Sign Out";
  }
});

async function initializePatientDashboard() {
  const isPatient = await loadPatientProfile();

  if (!isPatient) return;

  showMessage("Your patient dashboard is ready.", "success");
}

initializePatientDashboard();