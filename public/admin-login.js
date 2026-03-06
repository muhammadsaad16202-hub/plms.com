const loginForm = document.getElementById("loginForm");
const loginMsg = document.getElementById("loginMsg");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginMsg.textContent = "Logging in...";

  const formData = new FormData(loginForm);
  const payload = Object.fromEntries(formData.entries());

  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await res.json();

    if (!res.ok) {
      loginMsg.textContent = result.error || "Login failed";
      return;
    }

    loginMsg.textContent = "Login successful. Redirecting...";
    window.location.href = "/admin";
  } catch (error) {
    loginMsg.textContent = "Network error. Please try again.";
  }
});
