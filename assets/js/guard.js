
/* =====================================
   NGAJI QUEST - SESSION GUARD
===================================== */

(async function() {
  const client = window.supabaseClient;

  if (!client) {
    window.location.replace("login.html");
    return;
  }

  const { data, error } = await client.auth.getSession();

  if (error || !data.session) {
    window.location.replace("login.html");
    return;
  }

  const user = data.session.user;

  const emailElement = document.getElementById("accountEmail");

  if (emailElement) {
    emailElement.textContent = user.email || "-";
  }

  const logoutButton = document.getElementById("logoutButton");

  if (logoutButton) {
    logoutButton.addEventListener("click", async function() {
      logoutButton.disabled = true;
      logoutButton.textContent = "Keluar...";

      const { error: logoutError } = await client.auth.signOut();

      if (logoutError) {
        alert("Gagal keluar: " + logoutError.message);
        logoutButton.disabled = false;
        logoutButton.textContent = "Keluar";
        return;
      }

      window.location.replace("login.html");
    });
  }
})();
