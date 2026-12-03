
/* NGAJI QUEST - DASHBOARD + SUPABASE */
(function () {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const client = window.supabaseClient;

  let students = [];
  let classes = [];
  let institutionId = null;
  let selectedId = null;

  let activities = [];

  function initials(name) {
    return (name || "?").trim().split(/\s+/).slice(0, 2)
      .map(x => x[0]).join("").toUpperCase();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function toast(message, type = "success") {
    const node = document.createElement("div");
    node.className = "toast " + type;
    node.textContent = message;
    $("#toastRegion").appendChild(node);
    setTimeout(() => node.remove(), 3200);
  }

  function addActivity(title) {
    activities.unshift({
      icon: "✦",
      title,
      time: "Baru saja"
    });
    activities = activities.slice(0, 4);
  }

  function render() {
    const query = ($("#studentSearch").value || "").trim().toLowerCase();
    const filter = $("#classFilter").value;

    const filtered = students.filter(s =>
      s.name.toLowerCase().includes(query) &&
      (filter === "all" || s.classId === filter)
    );

    $("#studentList").innerHTML = filtered.length
      ? filtered.map((s, i) => `
        <button class="student-row" type="button"
          data-student="${escapeHtml(s.id)}">
          <span class="student-main">
            <span class="student-avatar tone-${i % 5}">
              ${escapeHtml(initials(s.name))}
            </span>
            <span class="student-info">
              <strong>${escapeHtml(s.name)}</strong>
              <small>${escapeHtml(s.className || "Tanpa kelas")}</small>
            </span>
          </span>
          <span class="student-points">
            ★ ${Number(s.points).toLocaleString("id-ID")} poin
          </span>
          <span class="student-chevron">›</span>
        </button>
      `).join("")
      : `<div class="empty-state">
          <strong>${students.length ? "Santri tidak ditemukan" : "Belum ada santri"}</strong>
          ${students.length
            ? "Coba kata kunci atau filter yang berbeda."
            : "Tambahkan santri pertama lembagamu."}
        </div>`;

    $("#studentCountLabel").textContent =
      `Menampilkan ${filtered.length} dari ${students.length} santri`;

    $("#totalStudents").textContent = students.length;

    $("#totalPoints").textContent = students
      .reduce((sum, s) => sum + (Number(s.points) || 0), 0)
      .toLocaleString("id-ID");

    $("#leaderboardList").innerHTML = [...students]
      .sort((a, b) => b.points - a.points)
      .slice(0, 4)
      .map((s, i) => `
        <div class="leader-row">
          <span class="rank-number ${["first", "second", "third"][i] || ""}">
            ${i + 1}
          </span>
          <span class="leader-name">${escapeHtml(s.name)}</span>
          <span class="leader-points">
            ${Number(s.points).toLocaleString("id-ID")} pts
          </span>
        </div>
      `).join("") || `<div class="empty-state">Belum ada data santri.</div>`;

    $("#activityList").innerHTML = activities.map(a => `
      <div class="activity-row">
        <span class="activity-symbol">${a.icon}</span>
        <span class="activity-copy">
          <strong>${escapeHtml(a.title)}</strong>
          <small>${escapeHtml(a.time)}</small>
        </span>
      </div>
    `).join("") || `<div class="empty-state">Belum ada aktivitas.</div>`;
  }

  // MEMUAT IDENTITAS GURU DAN LEMBAGA
  async function loadTeacherAndInstitution() {
    const { data: userData, error: userError } =
      await client.auth.getUser();

    if (userError || !userData.user) {
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }

    const user = userData.user;
    const email = user.email || "-";

    let name = user.user_metadata?.full_name ||
      user.user_metadata?.name || "Guru Ngaji";

    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileError && profile?.full_name?.trim()) {
      name = profile.full_name.trim();
    }

    $("#sidebarEmail").textContent = email;
    $("#menuEmail").textContent = email;
    $("#teacherName").textContent = name.split(" ")[0];
    $("#topAvatar").textContent = initials(name);

    const { data: membership, error: memberError } = await client
      .from("institution_members")
      .select("institution_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (memberError) throw memberError;

    if (!membership) {
      window.location.href = "setup-institution.html";
      return;
    }

    institutionId = membership.institution_id;

    const { data: institution, error: institutionError } = await client
      .from("institutions")
      .select("name")
      .eq("id", institutionId)
      .maybeSingle();

    if (institutionError) throw institutionError;

    if (!institution) {
      throw new Error("Data lembaga tidak ditemukan.");
    }

    $("#institutionName").textContent = institution.name;
  }

  // MEMUAT DATA KELAS DAN SANTRI DARI SUPABASE
  async function loadStudentsFromSupabase() {
    const [classResult, studentResult] = await Promise.all([
      client
        .from("classes")
        .select("id,name")
        .eq("institution_id", institutionId)
        .eq("status", "active")
        .order("name"),

      client
        .from("students")
        .select("id,class_id,full_name,notes,points_balance,status")
        .eq("institution_id", institutionId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
    ]);

    if (classResult.error) throw classResult.error;
    if (studentResult.error) throw studentResult.error;

    classes = classResult.data || [];

    const classMap = new Map(classes.map(c => [c.id, c.name]));

    students = (studentResult.data || []).map(row => ({
      id: row.id,
      name: row.full_name,
      classId: row.class_id,
      className: classMap.get(row.class_id) || "Tanpa kelas",
      points: Number(row.points_balance) || 0,
      note: row.notes || ""
    }));

    renderClassOptions();
    render();
  }

  // MEMPERBARUI PILIHAN KELAS
  function renderClassOptions() {
    const studentClass = $("#studentClass");
    const classFilter = $("#classFilter");

    studentClass.innerHTML =
      `<option value="">Tanpa kelas</option>` +
      classes.map(c => `
        <option value="${escapeHtml(c.id)}">
          ${escapeHtml(c.name)}
        </option>
      `).join("");

    classFilter.innerHTML =
      `<option value="all">Semua Kelas</option>` +
      classes.map(c => `
        <option value="${escapeHtml(c.id)}">
          ${escapeHtml(c.name)}
        </option>
      `).join("");
  }

  // FORM TAMBAH / EDIT
  function openModal(student) {
    $("#studentForm").reset();
    $("#studentId").value = student?.id || "";
    $("#modalTitle").textContent =
      student ? "Edit Data Santri" : "Tambah Santri";

    $("#studentName").value = student?.name || "";
    $("#studentClass").value = student?.classId || "";

    // Poin hanya ditampilkan, tidak dapat diedit lewat profil.
    $("#studentPoints").value = student?.points ?? 0;
    $("#studentPoints").disabled = true;

    $("#studentNote").value = student?.note || "";

    $("#saveStudent").textContent =
      student ? "Simpan Perubahan" : "Simpan Santri";

    $("#studentModal").classList.add("open");
    $("#studentModal").setAttribute("aria-hidden", "false");

    setTimeout(() => $("#studentName").focus(), 120);
  }

  function closeModal() {
    $("#studentModal").classList.remove("open");
    $("#studentModal").setAttribute("aria-hidden", "true");
  }

  // SIMPAN SANTRI KE SUPABASE
  async function saveStudent(event) {
    event.preventDefault();

    const id = $("#studentId").value;
    const name = $("#studentName").value.trim();
    const classId = $("#studentClass").value || null;
    const note = $("#studentNote").value.trim();

    if (!name) {
      toast("Nama santri wajib diisi.", "error");
      return;
    }

    if (!institutionId) {
      toast("Lembaga belum ditemukan.", "error");
      return;
    }

    const button = $("#saveStudent");
    button.disabled = true;
    button.textContent = "Menyimpan...";

    try {
      if (id) {
        const { error } = await client
          .from("students")
          .update({
            full_name: name,
            class_id: classId,
            notes: note || null
          })
          .eq("id", id)
          .eq("institution_id", institutionId);

        if (error) throw error;

        addActivity(name + " diperbarui");
        toast("Data santri berhasil diperbarui.");
      } else {
        const { error } = await client
          .from("students")
          .insert({
            institution_id: institutionId,
            class_id: classId,
            full_name: name,
            notes: note || null,
            points_balance: 0,
            status: "active"
          });

        if (error) throw error;

        addActivity(name + " ditambahkan ke daftar santri");
        toast("Santri berhasil ditambahkan.");
      }

      await loadStudentsFromSupabase();
      closeModal();
    } catch (error) {
      console.error("Gagal menyimpan santri:", error);
      toast(error.message || "Gagal menyimpan data santri.", "error");
    } finally {
      button.disabled = false;
      button.textContent = id ? "Simpan Perubahan" : "Simpan Santri";
    }
  }

  // HAPUS SANTRI DARI SUPABASE
  async function deleteStudent() {
    const student = students.find(x => x.id === selectedId);
    if (!student) return;

    if (!confirm(
      `Hapus data "${student.name}" dari lembaga ini? Data yang dihapus tidak dapat dikembalikan.`
    )) return;

    const button = $("#deleteStudent");
    button.disabled = true;

    try {
      const { error } = await client
        .from("students")
        .delete()
        .eq("id", student.id)
        .eq("institution_id", institutionId);

      if (error) throw error;

      addActivity(student.name + " dihapus dari daftar santri");
      await loadStudentsFromSupabase();

      closeDetail();
      toast("Data santri berhasil dihapus.");
    } catch (error) {
      console.error("Gagal menghapus santri:", error);
      toast(error.message || "Gagal menghapus santri.", "error");
    } finally {
      button.disabled = false;
    }
  }

  // DATA PENGATURAN HADIAH SEMENTARA MASIH DARI LOCAL STORAGE
  function getRewardData() {
    const fallback = {
      points: { target: 100 },
      rewards: []
    };

    try {
      const saved = JSON.parse(
        localStorage.getItem("ngaji-quest-settings-demo-v1")
      );

      return {
        points: saved?.points || fallback.points,
        rewards: Array.isArray(saved?.rewards)
          ? saved.rewards
          : fallback.rewards
      };
    } catch {
      return fallback;
    }
  }

  function getClueData(studentId) {
    const today = new Date().toLocaleDateString("en-CA");
    const key = "ngaji-quest-clue-demo-v1";

    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      return saved[studentId]?.date === today
        ? Number(saved[studentId].used || 0)
        : 0;
    } catch {
      return 0;
    }
  }

  function renderStudentRewards(student) {
    const settings = getRewardData();
    const target = Math.max(1, Number(settings.points.target) || 100);

    const available = settings.rewards.filter(
      reward => reward.active && Number(reward.stock) > 0
    );

    const percent = Math.min(
      100,
      Math.max(0, Math.round((student.points / target) * 100))
    );

    $("#detailProgressPercent").textContent = percent + "%";
    $("#detailProgressBar").style.width = percent + "%";

    $("#detailProgressText").textContent =
      student.points >= target
        ? "Target poin tercapai! Santri sudah memenuhi target hadiah."
        : `Tersisa ${Math.max(0, target - student.points)} poin untuk mencapai target utama.`;

    const used = getClueData(student.id);
    $("#detailClueCount").textContent =
      `${Math.max(0, 3 - used)} dari 3 clue tersedia`;

    const list = $("#studentRewardList");

    if (!available.length) {
      list.innerHTML = `
        <div class="student-reward-empty">
          <span>🎁</span>
          <strong>Belum ada hadiah tersedia</strong>
          <small>Guru dapat menambahkan hadiah melalui Pengaturan.</small>
        </div>`;
      return;
    }

    list.innerHTML = available.map(reward => {
      const cost = Number(reward.cost) || 0;
      const unlocked = student.points >= cost;
      const progress = Math.min(
        100,
        Math.max(0, Math.round((student.points / Math.max(1, cost)) * 100))
      );

      return `
        <button class="student-reward-card" type="button"
          data-student-reward="${escapeHtml(reward.id)}">
          <span class="student-reward-icon">${escapeHtml(reward.icon)}</span>
          <span class="student-reward-copy">
            <strong>${escapeHtml(reward.name)}</strong>
            <small>${cost.toLocaleString("id-ID")} poin · Stok ${Number(reward.stock)}</small>
            <span class="student-reward-progress">
              <i style="width:${progress}%"></i>
            </span>
            <small class="${unlocked ? "reward-unlocked" : "reward-locked"}">
              ${unlocked ? "✦ Target tercapai · Lihat detail" : `${progress}% · Belum terbuka`}
            </small>
          </span>
          <span class="student-reward-arrow">›</span>
        </button>`;
    }).join("");
  }

  function openRewardDetail(rewardId) {
    const student = students.find(x => x.id === selectedId);
    if (!student) return;

    const settings = getRewardData();
    const reward = settings.rewards.find(x => x.id === rewardId);
    if (!reward) return;

    const cost = Number(reward.cost) || 0;
    const points = Number(student.points) || 0;
    const percent = Math.min(
      100,
      Math.max(0, Math.round(points / Math.max(1, cost) * 100))
    );

    $("#rewardDetailIcon").textContent = reward.icon || "🎁";
    $("#rewardDetailName").textContent = reward.name;
    $("#rewardDetailDescription").textContent =
      points >= cost
        ? `${student.name} sudah mencapai target poin untuk hadiah ini.`
        : `Kumpulkan ${Math.max(0, cost - points)} poin lagi untuk membuka hadiah ini.`;

    $("#rewardDetailCost").textContent =
      cost.toLocaleString("id-ID") + " poin";

    $("#rewardDetailStock").textContent = Number(reward.stock);
    $("#rewardDetailProgressBar").style.width = percent + "%";
    $("#rewardDetailProgressText").textContent =
      `${points.toLocaleString("id-ID")} / ${cost.toLocaleString("id-ID")} poin`;

    $("#rewardDetailBackdrop").classList.add("open");
  }

  // DETAIL SANTRI
  function openDetail(id) {
    const s = students.find(x => x.id === id);
    if (!s) return;

    selectedId = id;

    $("#detailAvatar").textContent = initials(s.name);
    $("#detailName").textContent = s.name;
    $("#detailClass").textContent = s.className || "Tanpa kelas";
    $("#detailPoints").textContent =
      Number(s.points).toLocaleString("id-ID");
    $("#detailNote").textContent = s.note || "Belum ada catatan.";

    renderStudentRewards(s);
    $("#detailBackdrop").classList.add("open");
  }

  function closeDetail() {
    $("#detailBackdrop").classList.remove("open");
  }

  function showAccount() {
    $("#accountMenu").classList.toggle("open");
  }

  function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#mobileOverlay").classList.remove("show");
  }

  // EVENT LISTENERS
  function bind() {
    $("#studentRewardList").addEventListener("click", e => {
      const card = e.target.closest("[data-student-reward]");
      if (card) openRewardDetail(card.dataset.studentReward);
    });

    $("#closeRewardDetail").addEventListener("click", () => {
      $("#rewardDetailBackdrop").classList.remove("open");
    });

    $("#rewardDetailOk").addEventListener("click", () => {
      $("#rewardDetailBackdrop").classList.remove("open");
    });

    $("#rewardDetailBackdrop").addEventListener("click", e => {
      if (e.target === $("#rewardDetailBackdrop")) {
        $("#rewardDetailBackdrop").classList.remove("open");
      }
    });

    $("#addStudentTop").addEventListener("click", () => openModal());
    $("#addStudentPanel").addEventListener("click", () => openModal());

    $("#closeModal").addEventListener("click", closeModal);
    $("#cancelModal").addEventListener("click", closeModal);

    $("#studentModal").addEventListener("click", e => {
      if (e.target === $("#studentModal")) closeModal();
    });

    $("#studentForm").addEventListener("submit", saveStudent);
    $("#studentSearch").addEventListener("input", render);
    $("#classFilter").addEventListener("change", render);

    $("#studentList").addEventListener("click", e => {
      const row = e.target.closest("[data-student]");
      if (row) openDetail(row.dataset.student);
    });

    $("#closeDetail").addEventListener("click", closeDetail);

    $("#detailBackdrop").addEventListener("click", e => {
      if (e.target === $("#detailBackdrop")) closeDetail();
    });

    $("#editStudent").addEventListener("click", () => {
      const student = students.find(x => x.id === selectedId);
      closeDetail();
      if (student) openModal(student);
    });

    $("#deleteStudent").addEventListener("click", deleteStudent);

    // Tombol reset data contoh tidak lagi digunakan.
    $("#resetDemo").hidden = true;

    $("#menuToggle").addEventListener("click", () => {
      $("#sidebar").classList.add("open");
      $("#mobileOverlay").classList.add("show");
    });

    $("#mobileOverlay").addEventListener("click", closeSidebar);

    $("#topAvatar").addEventListener("click", showAccount);
    $("#sidebarProfile").addEventListener("click", showAccount);
    $("#mobileAccount").addEventListener("click", showAccount);

    document.addEventListener("click", e => {
      if (
        !e.target.closest("#accountMenu") &&
        !e.target.closest("#topAvatar") &&
        !e.target.closest("#sidebarProfile") &&
        !e.target.closest("#mobileAccount")
      ) {
        $("#accountMenu").classList.remove("open");
      }
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        closeModal();
        closeDetail();
        closeSidebar();
        $("#accountMenu").classList.remove("open");
        $("#rewardDetailBackdrop").classList.remove("open");
      }
    });

    $("#notificationButton").addEventListener("click", () => {
      toast("Belum ada notifikasi baru.");
    });

    const date = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long"
    }).format(new Date());

    $("#todayLabel").textContent = date;
    $("#currentYear").textContent = new Date().getFullYear();
  }

  // MULAI DASHBOARD
  document.addEventListener("DOMContentLoaded", async () => {
    bind();

    if (!client) {
      toast("Koneksi Supabase tidak ditemukan.", "error");
      return;
    }

    try {
      await loadTeacherAndInstitution();

      if (!institutionId) return;

      await loadStudentsFromSupabase();
    } catch (error) {
      console.error("Dashboard gagal dimuat:", error);
      toast(error.message || "Gagal memuat dashboard.", "error");
    }
  });
})();
