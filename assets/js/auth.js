
/* =====================================
   NGAJI QUEST - AUTH
===================================== */

const authClient = window.supabaseClient;

if (!authClient) {
  throw new Error("Koneksi Supabase belum tersedia.");
}

function showAuthMessage(message, type) {
  const element = document.getElementById("authMessage") ||
                  document.getElementById("loginMessage");

  if (!element) return;

  element.textContent = message;
  element.className = "auth-message show " + type;
}

function setButtonLoading(button, loading, normalText) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "Mohon tunggu..." : normalText;
}

/* LOGIN */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const button = document.getElementById("loginButton");

    setButtonLoading(button, true, "Masuk Sekarang");

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      showAuthMessage(error.message, "error");
      setButtonLoading(button, false, "Masuk Sekarang");
      return;
    }

    showAuthMessage("Login berhasil. Membuka halaman utama...", "success");

    window.location.href = "home.html";
  });
}

/* REGISTER */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const button = document.getElementById("registerButton");

    if (password.length < 8) {
      showAuthMessage("Password minimal 8 karakter.", "error");
      return;
    }

    if (password !== confirmPassword) {
      showAuthMessage("Konfirmasi password tidak sama.", "error");
      return;
    }

    setButtonLoading(button, true, "Buat Akun");

    const redirectUrl = new URL("home.html", window.location.href).href;

    const { data, error } = await authClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          name: fullName
        }
      }
    });

    if (error) {
      showAuthMessage(error.message, "error");
      setButtonLoading(button, false, "Buat Akun");
      return;
    }

    if (data.session) {
      showAuthMessage("Pendaftaran berhasil. Mengarahkan ke halaman utama...", "success");
      window.location.href = "home.html";
      return;
    }

    showAuthMessage(
      "Pendaftaran berhasil. Silakan buka email untuk mengonfirmasi akun, lalu login.",
      "success"
    );

    registerForm.reset();
    setButtonLoading(button, false, "Buat Akun");
  });
}
