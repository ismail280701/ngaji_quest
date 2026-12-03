
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = "ngaji-quest-settings-demo-v1";

  
const defaultData = {
  institution: {
    name: "Lembaga Ngaji",
    owner: "Guru Ngaji",
    contact: "",
    address: ""
  },
  points: {
    correct: 5,
    wrong: 5,
    target: 100
  },
  gameplay: {
    allowMultipleAttempts: true
  },
  rewards: [
    { id:"r1", name:"Paket Jajanan", icon:"🍔", cost:100, stock:5, active:true },
    { id:"r2", name:"Cokelat Favorit", icon:"🍫", cost:100, stock:8, active:true },
    { id:"r3", name:"Buku Cerita Islami", icon:"📚", cost:150, stock:3, active:false }
  ]
};


  const demoClaims = [
    { student: "Ahmad Fauzan", reward: "Paket Jajanan", points: 100, date: "02 Des 2026", status: "Berhasil" },
    { student: "Muhammad Rizki", reward: "Cokelat Favorit", points: 100, date: "30 Nov 2026", status: "Berhasil" },
    { student: "Ali Akbar", reward: "Paket Jajanan", points: 100, date: "28 Nov 2026", status: "Berhasil" }
  ];

  let data = loadData();

  function cloneDefault() {
    return JSON.parse(JSON.stringify(defaultData));
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return cloneDefault();

      const parsed = JSON.parse(saved);

return {
  institution: { ...defaultData.institution, ...(parsed.institution || {}) },
  points: { ...defaultData.points, ...(parsed.points || {}) },
  gameplay: {
    ...defaultData.gameplay,
    ...(parsed.gameplay || {})
  },
  rewards: Array.isArray(parsed.rewards)
    ? parsed.rewards
    : cloneDefault().rewards
};

    } catch (error) {
      return cloneDefault();
    }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function toast(message, type = "success") {
    const region = $("#settingsToast");
    const item = document.createElement("div");
    item.className = "settings-toast" + (type === "error" ? " error" : "");
    item.textContent = message;
    region.appendChild(item);
    setTimeout(() => item.remove(), 3000);
  }

  function renderInstitution() {
    $("#institutionName").value = data.institution.name;
    $("#institutionOwner").value = data.institution.owner;
    $("#institutionContact").value = data.institution.contact;
    $("#institutionAddress").value = data.institution.address;
    $("#institutionPreviewName").textContent = data.institution.name || "Lembaga Ngaji";
    $("#institutionLogo").textContent = (data.institution.name || "NQ").trim().slice(0, 2).toUpperCase();
  }

  function renderPoints() {
    $("#correctPoints").value = data.points.correct;
    $("#wrongPoints").value = data.points.wrong;
    $("#targetPoints").value = data.points.target;
    $("#overviewTarget").textContent = data.points.target + " Poin";
    $("#allowMultipleAttempts").checked = data.gameplay?.allowMultipleAttempts !== false;
  }

  function renderRewards() {
    const list = $("#rewardList");
    const activeCount = data.rewards.filter(reward => reward.active).length;

    $("#overviewRewards").textContent = activeCount + " Hadiah";

    if (!data.rewards.length) {
      list.innerHTML = `
        <div class="reward-empty">
          <strong>Belum ada hadiah</strong>
          <p>Tambahkan hadiah pertama untuk santri.</p>
        </div>`;
      return;
    }

    list.innerHTML = data.rewards.map(reward => `
      <article class="reward-card">
        <div class="reward-emoji">${escapeHTML(reward.icon)}</div>
        <div class="reward-card-info">
          <strong>${escapeHTML(reward.name)}</strong>
          <small>${Number(reward.cost)} poin · Stok ${Number(reward.stock)}</small>
          <span class="reward-status ${reward.active ? "" : "off"}">
            ${reward.active ? "● AKTIF" : "○ NONAKTIF"}
          </span>
        </div>
        <div class="reward-card-actions">
          <button class="reward-action" type="button" data-edit-reward="${escapeHTML(reward.id)}">Edit</button>
          <button class="reward-action" type="button" data-toggle-reward="${escapeHTML(reward.id)}">
            ${reward.active ? "Nonaktifkan" : "Aktifkan"}
          </button>
          <button class="reward-action delete" type="button" data-delete-reward="${escapeHTML(reward.id)}">Hapus</button>
        </div>
      </article>
    `).join("");
  }

  function renderClaims() {
    $("#claimsTableBody").innerHTML = demoClaims.map(claim => `
      <tr>
        <td>${escapeHTML(claim.student)}</td>
        <td>${escapeHTML(claim.reward)}</td>
        <td>${claim.points} poin</td>
        <td>${escapeHTML(claim.date)}</td>
        <td><span class="claim-status">${escapeHTML(claim.status)}</span></td>
      </tr>
    `).join("");
  }

  function openRewardModal(reward = null) {
    $("#rewardForm").reset();
    $("#rewardEditId").value = reward?.id || "";
    $("#rewardModalTitle").textContent = reward ? "Edit Hadiah" : "Tambah Hadiah";
    $("#rewardName").value = reward?.name || "";
    $("#rewardIcon").value = reward?.icon || "🎁";
    $("#rewardCost").value = reward?.cost ?? data.points.target;
    $("#rewardStock").value = reward?.stock ?? 5;
    $("#rewardActive").checked = reward ? reward.active : true;
    $("#rewardModal").classList.add("open");
    setTimeout(() => $("#rewardName").focus(), 100);
  }

  function closeRewardModal() {
    $("#rewardModal").classList.remove("open");
  }

  function saveInstitution(event) {
    event.preventDefault();

    data.institution = {
      name: $("#institutionName").value.trim() || "Lembaga Ngaji",
      owner: $("#institutionOwner").value.trim(),
      contact: $("#institutionContact").value.trim(),
      address: $("#institutionAddress").value.trim()
    };

    saveData();
    renderInstitution();
    toast("Profil contoh berhasil disimpan.");
  }

  function savePoints(event) {
    event.preventDefault();

    const correct = Number($("#correctPoints").value);
    const wrong = Number($("#wrongPoints").value);
    const target = Number($("#targetPoints").value);

    if (!Number.isInteger(correct) || correct < 0 || correct > 1000 ||
        !Number.isInteger(wrong) || wrong < 0 || wrong > 1000 ||
        !Number.isInteger(target) || target < 1 || target > 100000) {
      toast("Periksa kembali nilai poin yang dimasukkan.", "error");
      return;
    }

    data.points = { correct, wrong, target };
    data.gameplay = {
  allowMultipleAttempts: $("#allowMultipleAttempts").checked};
    saveData();
    renderPoints();
    toast("Pengaturan poin contoh berhasil disimpan.");
  }

  function saveReward(event) {
    event.preventDefault();

    const id = $("#rewardEditId").value;
    const rewardData = {
      id: id || "r" + Date.now(),
      name: $("#rewardName").value.trim(),
      icon: $("#rewardIcon").value,
      cost: Number($("#rewardCost").value),
      stock: Number($("#rewardStock").value),
      active: $("#rewardActive").checked
    };

    if (!rewardData.name || !Number.isInteger(rewardData.cost) ||
        rewardData.cost < 1 || !Number.isInteger(rewardData.stock) ||
        rewardData.stock < 0) {
      toast("Nama, harga poin, atau stok hadiah tidak valid.", "error");
      return;
    }

    if (id) {
      const index = data.rewards.findIndex(reward => reward.id === id);
      if (index !== -1) data.rewards[index] = rewardData;
      toast("Hadiah berhasil diperbarui.");
    } else {
      data.rewards.push(rewardData);
      toast("Hadiah baru berhasil ditambahkan.");
    }

    saveData();
    renderRewards();
    closeRewardModal();
  }

  function handleRewardActions(event) {
    const editButton = event.target.closest("[data-edit-reward]");
    const toggleButton = event.target.closest("[data-toggle-reward]");
    const deleteButton = event.target.closest("[data-delete-reward]");

    if (editButton) {
      const reward = data.rewards.find(item => item.id === editButton.dataset.editReward);
      if (reward) openRewardModal(reward);
      return;
    }

    if (toggleButton) {
      const reward = data.rewards.find(item => item.id === toggleButton.dataset.toggleReward);
      if (!reward) return;

      reward.active = !reward.active;
      saveData();
      renderRewards();
      toast(reward.active ? "Hadiah diaktifkan." : "Hadiah dinonaktifkan.");
      return;
    }

    if (deleteButton) {
      const reward = data.rewards.find(item => item.id === deleteButton.dataset.deleteReward);
      if (!reward) return;

      if (!confirm(`Hapus hadiah "${reward.name}" dari data demo?`)) return;

      data.rewards = data.rewards.filter(item => item.id !== reward.id);
      saveData();
      renderRewards();
      toast("Hadiah berhasil dihapus.");
    }
  }

  function setupNavigation() {
    const sidebar = $("#settingsSidebar");
    const overlay = $("#settingsMobileOverlay");

    $("#settingsMenuToggle").addEventListener("click", () => {
      sidebar.classList.add("open");
      overlay.classList.add("show");
    });

    overlay.addEventListener("click", () => {
      sidebar.classList.remove("open");
      overlay.classList.remove("show");
    });

    document.querySelectorAll(".section-menu-link").forEach(link => {
      link.addEventListener("click", () => {
        document.querySelectorAll(".section-menu-link").forEach(item => item.classList.remove("active"));
        link.classList.add("active");
      });
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeRewardModal();
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
        $("#settingsAccountMenu").classList.remove("open");
      }
    });
  }

  function setupAccount() {
    const menu = $("#settingsAccountMenu");
    const toggle = () => menu.classList.toggle("open");

    $("#settingsAccountButton").addEventListener("click", toggle);
    $("#settingsMobileAccount").addEventListener("click", toggle);

    document.addEventListener("click", event => {
      if (!event.target.closest("#settingsAccountMenu") &&
          !event.target.closest("#settingsAccountButton") &&
          !event.target.closest("#settingsMobileAccount")) {
        menu.classList.remove("open");
      }
    });

    const client = window.supabaseClient;
    if (client?.auth) {
      client.auth.getUser().then(({ data }) => {
        const user = data?.user;
        if (!user) return;

        const email = user.email || "Akun aktif";
        const name = user.user_metadata?.full_name ||
                     user.user_metadata?.name || "Guru Ngaji";

        $("#settingsUserEmail").textContent = email;
        $("#settingsMenuEmail").textContent = email;
        $(".settings-user strong").textContent = name;
        $(".settings-account-head strong").textContent = name;
        $(".settings-avatar").textContent = name.charAt(0).toUpperCase();
        $("#settingsTopAvatar")?.textContent;
        $("#settingsAccountButton").textContent = name.charAt(0).toUpperCase();
      }).catch(() => {});
    }
    $("#settingsHelpButton").addEventListener("click", () => {
  toast("Halaman bantuan Ngaji Quest akan tersedia pada pengembangan berikutnya.");
});
  }

  function setupModal() {
    $("#addRewardButton").addEventListener("click", () => openRewardModal());
    $("#rewardForm").addEventListener("submit", saveReward);
    $("#rewardList").addEventListener("click", handleRewardActions);

    document.querySelectorAll("[data-close-reward]").forEach(button => {
      button.addEventListener("click", closeRewardModal);
    });

    $("#rewardModal").addEventListener("click", event => {
      if (event.target === $("#rewardModal")) closeRewardModal();
    });

    $("#inviteMemberButton").addEventListener("click", () => {
      toast("Fitur undang anggota akan dibuat pada tahap integrasi.");
    });
  }

  function init() {
    renderInstitution();
    renderPoints();
    renderRewards();
    renderClaims();

    $("#institutionForm").addEventListener("submit", saveInstitution);
    $("#pointsForm").addEventListener("submit", savePoints);

    $("#settingsDate").textContent = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long"
    }).format(new Date());

    $("#settingsYear").textContent = new Date().getFullYear();

    setupNavigation();
    setupAccount();
    setupModal();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
