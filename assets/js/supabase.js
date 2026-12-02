
/* =====================================
   NGAJI QUEST - SUPABASE CONNECTION
===================================== */

// Pastikan konfigurasi tersedia
if (!window.NGQ_CONFIG) {
  throw new Error("Konfigurasi Supabase tidak ditemukan.");
}

const SUPABASE_URL = window.NGQ_CONFIG.SUPABASE_URL;
const SUPABASE_ANON_KEY = window.NGQ_CONFIG.SUPABASE_ANON_KEY;

// Periksa kelengkapan konfigurasi
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Project URL atau Publishable Key belum diisi.");
}

// Buat koneksi Supabase
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// Simpan agar dapat digunakan oleh file JavaScript lainnya
window.supabaseClient = supabaseClient;

console.log("Ngaji Quest berhasil terhubung dengan Supabase.");
