const bodyEl = document.getElementById("admissionsBody");
const statusEl = document.getElementById("adminStatus");
const refreshBtn = document.getElementById("refreshBtn");
const clearBtn = document.getElementById("clearBtn");
const exportBtn = document.getElementById("exportBtn");
const logoutBtn = document.getElementById("logoutBtn");

refreshBtn.addEventListener("click", renderAdmissions);
clearBtn.addEventListener("click", clearAdmissions);
exportBtn.addEventListener("click", exportCsv);
logoutBtn.addEventListener("click", logout);

init();

async function init() {
  const ok = await checkAuth();
  if (!ok) {
    window.location.href = "/admin-login";
    return;
  }

  await renderAdmissions();
}

async function checkAuth() {
  try {
    const res = await fetch("/api/admin/me", { credentials: "include" });
    return res.ok;
  } catch (error) {
    return false;
  }
}

async function renderAdmissions() {
  statusEl.textContent = "Loading...";
  bodyEl.innerHTML = "";

  try {
    const res = await fetch("/api/admin/admissions", { credentials: "include" });

    if (res.status === 401) {
      window.location.href = "/admin-login";
      return;
    }

    const admissions = await res.json();

    if (!res.ok) {
      statusEl.textContent = admissions.error || "Failed to load records.";
      return;
    }

    if (!admissions.length) {
      const row = document.createElement("tr");
      row.innerHTML = `<td colspan="8">No admission requests yet.</td>`;
      bodyEl.appendChild(row);
      statusEl.textContent = "No records found.";
      return;
    }

    admissions.forEach((item) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${escapeHtml(item.submitted_at || "-")}</td>
        <td>${escapeHtml(item.student_name || "-")}</td>
        <td>${escapeHtml(item.father_name || "-")}</td>
        <td>${escapeHtml(item.dob || "-")}</td>
        <td>${escapeHtml(item.applying_class || "-")}</td>
        <td>${escapeHtml(item.phone || "-")}</td>
        <td>${escapeHtml(item.address || "-")}</td>
        <td>${escapeHtml(item.notes || "-")}</td>
      `;
      bodyEl.appendChild(row);
    });

    statusEl.textContent = `${admissions.length} admission request(s) loaded.`;
  } catch (error) {
    statusEl.textContent = "Network error while loading records.";
  }
}

async function clearAdmissions() {
  const confirmClear = confirm("Delete all admission requests?");
  if (!confirmClear) return;

  try {
    const res = await fetch("/api/admin/admissions", {
      method: "DELETE",
      credentials: "include"
    });
    const result = await res.json();

    if (!res.ok) {
      statusEl.textContent = result.error || "Failed to clear records.";
      return;
    }

    await renderAdmissions();
    statusEl.textContent = "All records deleted.";
  } catch (error) {
    statusEl.textContent = "Network error while deleting records.";
  }
}

function exportCsv() {
  window.location.href = "/api/admin/admissions/export.csv";
}

async function logout() {
  try {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include"
    });
  } finally {
    window.location.href = "/admin-login";
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
