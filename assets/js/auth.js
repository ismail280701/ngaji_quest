
/* =========================================
   NGAJI QUEST - AUTHENTICATION SYSTEM
========================================= */

const authClient = window.supabaseClient;

if (!authClient) {
  throw new Error("Koneksi Supabase tidak tersedia. Periksa config.js dan supabase.js.");
}

/* ---------- PESAN ---------- */

function displayMessage(elementId, message, type = "info") {
  const element = document.getElementById(elementId);
  if (!element) return;

  element.textContent = message;
  element.className = "auth-message show " + type;
}

function translateAuthError(error) {
  const message = (error?.message || "").toLowerCase();

  if (message.includes("invalid login credentials")) {
    return "Email atau password yang kamu masukkan tidak sesuai.";
  }

  if (message.includes("email not confirmed")) {
    return "Email kamu belum diverifikasi. Silakan periksa email dan tekan tautan verifikasi.";
  }

  if (message.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.";
  }

  if (message.includes("password should be at least")) {
    return "Password belum memenuhi panjang minimum.";
  }

  if (message.includes("rate limit")) {
    return "Terlalu banyak permintaan. Silakan tunggu beberapa saat sebelum mencoba lagi.";
  }

  if (message.includes("network") || message.includes("fetch")) {
    return "Koneksi internet bermasalah. Periksa jaringan lalu coba kembali.";
  }

  return error?.message || "Terjadi kesalahan. Silakan coba kembali.";
}

function setLoading(button, loading, normalText) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "Memproses..." : normalText;
}

/* ---------- LIHAT PASSWORD ---------- */

document.querySelectorAll("[data-password-toggle]").forEach(button => {
  button.addEventListener("click", function() {
    const targetId = this.dataset.passwordToggle;
    const input = document.getElementById(targetId);

    if (!input) return;

    const isVisible = input.type === "text";
    input.type = isVisible ? "password" : "text";

    this.setAttribute("aria-pressed", String(!isVisible));
    this.setAttribute(
      "aria-label",
      isVisible ? "Lihat password" : "Sembunyikan password"
    );

    this.innerHTML = isVisible
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.8"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4.1-.9"/></svg>`;
  });
});

/* ---------- KEKUATAN PASSWORD ---------- */

const passwordInput = document.getElementById("password");
const strengthBar = document.getElementById("passwordStrength");
const strengthText = document.getElementById("passwordStrengthText");

if (passwordInput && strengthBar && strengthText) {
  passwordInput.addEventListener("input", function() {
    const value = this.value;
    let score = 0;

    if (value.length >= 8) score++;
    if (value.length >= 12) score++;
    if (/[a-zA-Z]/.test(value) && /[0-9]/.test(value)) score++;
    if (/[^a-zA-Z0-9]/.test(value)) score++;

    strengthBar.dataset.level = String(score);

    const labels = [
      "Gunakan minimal 8 karakter.",
      "Password masih lemah.",
      "Password cukup baik.",
      "Password kuat.",
      "Password sangat kuat."
    ];

    strengthText.textContent = labels[score];
  });
}

/* ---------- LOGIN ---------- */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const button = document.getElementById("loginButton");

    setLoading(button, true, "Masuk Sekarang");

    try {
      const { error } = await authClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        displayMessage("loginMessage", translateAuthError(error), "error");
        setLoading(button, false, "Masuk Sekarang");
        return;
      }

      displayMessage(
        "loginMessage",
        "Login berhasil. Membuka Ngaji Quest...",
        "success"
      );

      window.location.replace("home.html");

    } catch (error) {
      displayMessage("loginMessage", translateAuthError(error), "error");
      setLoading(button, false, "Masuk Sekarang");
    }
  });
}

/* ---------- REGISTER ---------- */

const registerForm = document.getElementById("registerForm");
let registeredEmail = "";

if (registerForm) {
  registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const button = document.getElementById("registerButton");

    if (fullName.length < 2) {
      displayMessage("authMessage", "Nama lengkap minimal 2 karakter.", "error");
      return;
    }

    if (password.length < 8) {
      displayMessage("authMessage", "Password minimal 8 karakter.", "error");
      return;
    }

    if (password !== confirmPassword) {
      displayMessage("authMessage", "Konfirmasi password tidak sama.", "error");
      return;
    }

    setLoading(button, true, "Buat Akun");

    const redirectUrl = new URL("home.html", window.location.href).href;

    try {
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
        displayMessage("authMessage", translateAuthError(error), "error");
        setLoading(button, false, "Buat Akun");
        return;
      }

      if (data.session) {
        window.location.replace("home.html");
        return;
      }

      registeredEmail = email;

      document.getElementById("registeredEmail").textContent = email;
      registerForm.hidden = true;
      document.getElementById("registerSuccess").hidden = false;

    } catch (error) {
      displayMessage("authMessage", translateAuthError(error), "error");
      setLoading(button, false, "Buat Akun");
    }
  });
}

/* ---------- KIRIM ULANG EMAIL ---------- */

const resendButton = document.getElementById("resendConfirmationButton");

if (resendButton) {
  resendButton.addEventListener("click", async function() {
    if (!registeredEmail) {
      displayMessage(
        "resendMessage",
        "Silakan lakukan pendaftaran terlebih dahulu.",
        "error"
      );
      return;
    }

    setLoading(this, true, "Kirim Ulang Email Verifikasi");

    const redirectUrl = new URL("home.html", window.location.href).href;

    try {
      const { error } = await authClient.auth.resend({
        type: "signup",
        email: registeredEmail,
        options: {
          emailRedirectTo: redirectUrl
        }
      });

      if (error) {
        displayMessage("resendMessage", translateAuthError(error), "error");
      } else {
        displayMessage(
          "resendMessage",
          "Permintaan pengiriman ulang berhasil. Periksa kotak masuk dan folder Spam.",
          "success"
        );
      }

    } catch (error) {
      displayMessage("resendMessage", translateAuthError(error), "error");
    }

    setLoading(this, false, "Kirim Ulang Email Verifikasi");
  });
}
