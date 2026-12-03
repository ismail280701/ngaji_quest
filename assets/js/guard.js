
/* =====================================
   NGAJI QUEST - SESSION & INSTITUTION GUARD
===================================== */

(async function () {
  const client = window.supabaseClient;

  if (!client) {
    window.location.replace("login.html");
    return;
  }

  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError || !sessionData.session) {
    window.location.replace("login.html");
    return;
  }

  const user = sessionData.session.user;

  // Periksa apakah akun sudah menjadi anggota lembaga
  const { data: memberships, error: memberError } = await client
    .from("institution_members")
    .select("institution_id, role, status, created_at")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1);

  if (memberError) {
    console.error("Gagal memeriksa lembaga:", memberError);
    document.body.innerHTML = `
      <main style="padding:30px;font-family:Arial,sans-serif">
        <h2>Gagal memuat data akun</h2>
        <p>Periksa koneksi internet, lalu muat ulang halaman.</p>
        <button onclick="location.reload()">Muat ulang</button>
      </main>`;
    return;
  }

  // Belum memiliki lembaga
  if (!memberships || memberships.length === 0) {
    window.location.replace("setup-institution.html");
    return;
  }

  // Akun sudah memiliki lembaga
  window.NGQ_MEMBERSHIP = memberships[0];

  const logoutButton = document.getElementById("logoutButton");

  if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
      logoutButton.disabled = true;
      logoutButton.textContent = "Keluar...";

      const { error } = await client.auth.signOut();

      if (error) {
        alert("Gagal keluar: " + error.message);
        logoutButton.disabled = false;
        logoutButton.textContent = "Keluar dari akun";
        return;
      }

      window.location.replace("login.html");
    });
  }
})();
