
document.addEventListener("DOMContentLoaded", function () {

  // Menampilkan tahun secara otomatis
  const yearElement = document.getElementById("current-year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // Memastikan JavaScript berhasil dijalankan
  const statusElement = document.getElementById("app-status");

  if (statusElement) {
    statusElement.textContent = "Frontend berhasil dimuat";
  }

  document.documentElement.classList.add("js-ready");

});
