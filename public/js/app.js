const API_URL = "/api/queue";

const patientForm = document.getElementById("patient-form");
const patientNameInput = document.getElementById("patientName");
const priorityInput = document.getElementById("priority");
const queueTable = document.getElementById("queue-table");
const formMessage = document.getElementById("form-message");
const registerButton = document.getElementById("register-button");
const refreshButton = document.getElementById("refresh-button");
const callNextButton = document.getElementById("call-next-button");
const completeButton = document.getElementById("complete-button");

let currentServingPatient = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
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

function getCategory(priority) {
  const categories = {
    1: { label: "Emergency", className: "priority-emergency" },
    2: { label: "Senior Citizen", className: "priority-senior" },
    3: { label: "PWD", className: "priority-pwd" },
    4: { label: "Regular", className: "priority-regular" }
  };

  return categories[priority] || categories[4];
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
}

function showMessage(message, type = "success") {
  formMessage.textContent = message;
  formMessage.className = `message ${type}`;
}

async function loadQueue() {
  queueTable.innerHTML = `
    <tr>
      <td colspan="4" class="empty-state">Loading queue...</td>
    </tr>
  `;

  try {
    const result = await apiRequest(API_URL);
    const patients = result.data || [];

    document.getElementById("waiting-count").textContent =
      patients.length;

    if (patients.length === 0) {
      queueTable.innerHTML = `
        <tr>
          <td colspan="4" class="empty-state">
            No waiting patients. Register a patient to begin.
          </td>
        </tr>
      `;
      return;
    }

    queueTable.innerHTML = patients.map((patient) => {
      const category = getCategory(patient.priority);

      return `
        <tr>
          <td>#${escapeHTML(patient.queueNumber)}</td>
          <td>${escapeHTML(patient.patientName)}</td>
          <td>
            <span class="priority-badge ${category.className}">
              ${category.label}
            </span>
          </td>
          <td>
            <span class="status-badge status-waiting">
              Waiting
            </span>
          </td>
        </tr>
      `;
    }).join("");
  } catch (error) {
    queueTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          ${escapeHTML(error.message)}
        </td>
      </tr>
    `;
  }
}

async function loadServingPatient() {
  try {
    const result = await apiRequest(`${API_URL}/all-statuses`);
    const patients = result.data || [];

    currentServingPatient = patients.find(
      (patient) => patient.status === "Serving"
    ) || null;

    document.getElementById("serving-count").textContent =
      currentServingPatient ? "1" : "0";

    document.getElementById("completed-count").textContent =
      patients.filter((patient) => patient.status === "Completed").length;

    renderServingPatient();
  } catch (error) {
    // The current-serving display will be refreshed after the backend
    // adds the all-statuses endpoint in the next step.
    console.warn("Serving information is not available yet:", error.message);
  }
}

function renderServingPatient() {
  const servingContainer = document.getElementById("serving-patient");
  const servingActions = document.getElementById("serving-actions");

  if (!currentServingPatient) {
    servingContainer.innerHTML = `
      <div class="empty-serving">
        No patient is currently being served.
      </div>
    `;

    servingActions.hidden = true;
    return;
  }

  const category = getCategory(currentServingPatient.priority);

  servingContainer.innerHTML = `
    <div class="serving-patient-name">
      ${escapeHTML(currentServingPatient.patientName)}
    </div>
    <div class="serving-details">
      <span>Queue No. #${escapeHTML(currentServingPatient.queueNumber)}</span>
      <span class="priority-badge ${category.className}">
        ${category.label}
      </span>
      <span class="status-badge status-serving">Serving</span>
    </div>
  `;

  servingActions.hidden = false;
}

patientForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const patientName = patientNameInput.value.trim();
  const priority = Number(priorityInput.value);

  if (!patientName) {
    showMessage("Please enter the patient's name.", "error");
    return;
  }

  registerButton.disabled = true;
  registerButton.textContent = "Registering...";

  try {
    const result = await apiRequest(API_URL, {
      method: "POST",
      body: JSON.stringify({ patientName, priority })
    });

    showMessage(
      `${result.message}. Queue number: #${result.data.queueNumber}`,
      "success"
    );

    patientForm.reset();

    await loadQueue();
    await loadServingPatient();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Register Patient";
  }
});

refreshButton.addEventListener("click", async () => {
  await Promise.all([loadQueue(), loadServingPatient()]);
});

callNextButton.addEventListener("click", async () => {
  callNextButton.disabled = true;
  callNextButton.textContent = "Calling patient...";

  try {
    const result = await apiRequest(`${API_URL}/call-next`, {
      method: "POST"
    });

    currentServingPatient = result.data;
    showMessage(
      `Now serving ${result.data.patientName}.`,
      "success"
    );

    await Promise.all([loadQueue(), loadServingPatient()]);
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    callNextButton.disabled = false;
    callNextButton.textContent = "Call Next Patient →";
  }
});

completeButton.addEventListener("click", async () => {
  if (!currentServingPatient) return;

  completeButton.disabled = true;
  completeButton.textContent = "Updating...";

  try {
    const result = await apiRequest(
      `${API_URL}/${currentServingPatient._id}/complete`,
      { method: "PATCH" }
    );

    currentServingPatient = null;

    showMessage(result.message, "success");

    await Promise.all([loadQueue(), loadServingPatient()]);
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    completeButton.disabled = false;
    completeButton.textContent = "Mark Consultation Completed";
  }
});

async function initializeDashboard() {
  await Promise.all([loadQueue(), loadServingPatient()]);
}

initializeDashboard();