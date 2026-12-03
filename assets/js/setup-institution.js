
/* =====================================
   NGAJI QUEST - SETUP INSTITUTION
===================================== */

(async function () {
  const client = window.supabaseClient;

  const form = document.getElementById("institutionForm");
  const input = document.getElementById("institutionName");
  const button = document.getElementById("submitButton");
  const message = document.getElementById("message");

  function showMessage(text, type) {
    message.textContent = text;
    message.className = "message " + type;
  }

  if (!client) {
    window.location.replace("login.html");
    return;
  }

  // Pastikan pengguna sudah login
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError || !sessionData.session) {
    window.location.replace("login.html");
    return;
  }

  const user = sessionData.session.user;

  // Jika ternyata sudah punya lembaga, langsung ke dashboard
  const { data: existing, error: checkError } = await client
    .from("institution_members")
    .select("institution_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1);

  if (checkError) {
    showMessage(
      "Gagal memeriksa keanggotaan: " + checkError.message,
      "error"
    );
    return;
  }

  if (existing && existing.length > 0) {
    window.location.replace("home.html");
    return;
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = input.value.trim();

    if (name.length < 2) {
      showMessage("Nama lembaga minimal 2 karakter.", "error");
      input.focus();
      return;
    }

    button.disabled = true;
    button.textContent = "Sedang membuat lembaga...";
    message.className = "message";

    // Panggil fungsi database yang sudah tersedia
    const { data: institutionId, error } = await client.rpc(
      "create_institution",
      { _name: name }
    );

    if (error) {
      console.error("Gagal membuat lembaga:", error);
      showMessage(
        "Lembaga gagal dibuat: " + error.message,
        "error"
      );
      button.disabled = false;
      button.textContent = "Buat Lembaga & Lanjutkan";
      return;
    }

    if (!institutionId) {
      showMessage(
        "Lembaga belum berhasil dibuat. Silakan coba lagi.",
        "error"
      );
      button.disabled = false;
      button.textContent = "Buat Lembaga & Lanjutkan";
      return;
    }

    showMessage("Lembaga berhasil dibuat. Membuka dashboard...", "success");

    window.location.replace("home.html");
  });
})();
