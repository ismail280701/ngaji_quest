
/* NGAJI QUEST - QUIZ & PERTEMUAN SUPABASE */
(function () {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const client = window.supabaseClient;

  let quizzes = [];
  let students = [];
  let selectedId = null;
  let institutionId = null;
  let currentUserId = null;
  let currentPresentation = null;
  let currentQuestionIndex = 0;
  let gameState = null;
  let gameAudio = null;
  let busy = false;

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));

  function toast(message, type = "success") {
    const region = $("#quizToastRegion");
    if (!region) return;
    const node = document.createElement("div");
    node.className = "quiz-toast " + type;
    node.textContent = message;
    region.appendChild(node);
    setTimeout(() => node.remove(), 3500);
  }

  function fail(error, fallback) {
    console.error(fallback, error);
    toast(error?.message || fallback, "error");
  }

  function openModal(id) {
    $("#" + id).classList.add("open");
  }

  function closeModal(id) {
    $("#" + id).classList.remove("open");
  }

  function selected() {
    return quizzes.find(q => q.id === selectedId) || null;
  }

  function categoryClass(category) {
    return category === "Tajwid" ? "tajwid" :
      category === "Kisah Nabi" ? "nabi" :
      category === "Umum" ? "umum" : "";
  }

  function categoryIcon(category) {
    return category === "Tajwid" ? "۞" :
      category === "Kisah Nabi" ? "☾" :
      category === "Umum" ? "✧" : "۩";
  }

  function typeLabel(type) {
    return type === "multiple_choice" ? "Pilihan ganda" :
      type === "true_false" ? "Benar / Salah" : "Jawaban singkat";
  }

  function toDatabaseType(type) {
    return type === "multiple" ? "multiple_choice" :
      type === "truefalse" ? "true_false" : "short_answer";
  }

  function toFrontendType(type) {
    return type === "multiple_choice" ? "multiple" :
      type === "true_false" ? "truefalse" : "short";
  }

  async function loadInitialData() {
    if (!client) throw new Error("Koneksi Supabase tidak ditemukan.");

    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sesi login tidak ditemukan.");

    currentUserId = userData.user.id;
    const membership = window.NGQ_MEMBERSHIP;

    if (!membership?.institution_id) {
      throw new Error("Data keanggotaan lembaga belum tersedia. Muat ulang halaman.");
    }

    institutionId = membership.institution_id;
    const { data: roleCheck, error: roleError } = await client.rpc(
  "has_institution_role",
  {
    _institution_id: institutionId,
    _roles: ["owner", "admin", "teacher"]
  }
);

alert(
  "DIAGNOSTIK NGAJI QUEST\n\n" +
  "Email: " + userData.user.email + "\n" +
  "User ID: " + currentUserId + "\n" +
  "Institution ID: " + institutionId + "\n" +
  "Role: " + membership.role + "\n" +
  "Status: " + membership.status + "\n" +
  "Pemeriksaan role: " + roleCheck + "\n" +
  "Error: " + (roleError?.message || "Tidak ada")
);

    $("#quizUserEmail").textContent = userData.user.email || "Akun aktif";
    $("#quizMenuEmail").textContent = userData.user.email || "-";

    const name = userData.user.user_metadata?.full_name ||
      userData.user.user_metadata?.name || "Guru Ngaji";
    $("#quizAccountButton").textContent = name.charAt(0).toUpperCase();

    await Promise.all([
      loadQuizzes(),
      loadStudents(),
      loadHistory()
    ]);
  }

  async function loadQuizzes() {
    const { data, error } = await client
      .from("quizzes")
      .select("id,institution_id,title,description,category,status,created_at")
      .eq("institution_id", institutionId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const quizRows = data || [];
    const quizIds = quizRows.map(q => q.id);

    let questionRows = [];
    let optionRows = [];

    if (quizIds.length) {
      const { data: questions, error: questionError } = await client
        .from("questions")
        .select("id,institution_id,quiz_id,question_text,question_type,clue,explanation,sort_order")
        .eq("institution_id", institutionId)
        .in("quiz_id", quizIds)
        .order("sort_order", { ascending: true });

      if (questionError) throw questionError;
      questionRows = questions || [];

      const questionIds = questionRows.map(q => q.id);

      if (questionIds.length) {
        const { data: options, error: optionError } = await client
          .from("question_options")
          .select("id,institution_id,question_id,option_text,is_correct,sort_order")
          .eq("institution_id", institutionId)
          .in("question_id", questionIds)
          .order("sort_order", { ascending: true });

        if (optionError) throw optionError;
        optionRows = options || [];
      }
    }

    quizzes = quizRows.map(row => ({
      id: row.id,
      title: row.title,
      category: row.category || "Umum",
      description: row.description || "",
      duration: 10,
      questions: questionRows
        .filter(q => q.quiz_id === row.id)
        .map(q => {
          const options = optionRows.filter(o => o.question_id === q.id);
          return {
            id: q.id,
            text: q.question_text,
            type: toFrontendType(q.question_type),
            options: options.map(o => ({
              id: o.id,
              text: o.option_text,
              correct: o.is_correct
            })),
            correct: options.findIndex(o => o.is_correct),
            clue: q.clue || "",
            explanation: q.explanation || ""
          };
        })
    }));

    if (!selectedId || !quizzes.some(q => q.id === selectedId)) {
      selectedId = quizzes[0]?.id || null;
    }

    render();
  }

  async function loadStudents() {
    const { data, error } = await client
      .from("students")
      .select("id,full_name,points_balance,class_id")
      .eq("institution_id", institutionId)
      .eq("status", "active")
      .order("full_name");

    if (error) throw error;

    students = (data || []).map(row => ({
      id: row.id,
      name: row.full_name,
      points: Number(row.points_balance) || 0
    }));

    $("#participantTotalCount").textContent = students.length;

    $("#sessionParticipantInput").innerHTML =
      '<option value="all">Semua santri aktif</option>' +
      '<option value="selected">Pilih peserta nanti</option>';
  }

  async function loadHistory() {
    const { data, error } = await client
      .from("quest_sessions")
      .select("id,title,status,created_at")
      .eq("institution_id", institutionId)
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) throw error;

    const rows = data || [];
    const quizIds = [...new Set(rows.map(x => x.quiz_id).filter(Boolean))];

    // Riwayat tetap ditampilkan meskipun nama kuis tidak tersedia.
    const { data: sessions, error: historyError } = await client
      .from("quest_sessions")
      .select("id,quiz_id,title,status,created_at")
      .eq("institution_id", institutionId)
      .order("created_at", { ascending: false })
      .limit(8);

    if (historyError) throw historyError;

    const historyRows = sessions || [];
    const sessionIds = historyRows.map(x => x.id);
    let participantCounts = {};

    if (sessionIds.length) {
      const { data: participants, error: participantError } = await client
        .from("session_participants")
        .select("session_id,student_id")
        .eq("institution_id", institutionId)
        .in("session_id", sessionIds);

      if (participantError) throw participantError;

      (participants || []).forEach(p => {
        participantCounts[p.session_id] =
          (participantCounts[p.session_id] || 0) + 1;
      });
    }

    $("#sessionTotalCount").textContent =
      historyRows.filter(x => x.status === "finished").length;

    $("#sessionHistoryBody").innerHTML = historyRows.length
      ? historyRows.map(row => {
          const quiz = quizzes.find(q => q.id === row.quiz_id);
          const title = row.title || quiz?.title || "Pertemuan";
          const date = new Intl.DateTimeFormat("id-ID", {
            day: "numeric", month: "short", year: "numeric"
          }).format(new Date(row.created_at));

          return `<tr>
            <td>${esc(title)}</td>
            <td>${esc(date)}</td>
            <td>${participantCounts[row.id] || 0} santri</td>
            <td><span class="session-status">${row.status === "finished" ? "Selesai" : row.status === "running" ? "Berlangsung" : "Persiapan"}</span></td>
          </tr>`;
        }).join("")
      : '<tr><td colspan="4">Belum ada riwayat pertemuan.</td></tr>';
  }

  function render() {
    const query = ($("#quizSearch").value || "").trim().toLowerCase();
    const category = $("#quizCategoryFilter").value;

    const visible = quizzes.filter(q =>
      q.title.toLowerCase().includes(query) &&
      (category === "all" || q.category === category)
    );

    $("#quizCardList").innerHTML = visible.length
      ? visible.map(q => `
        <button class="quiz-library-card ${q.id === selectedId ? "selected" : ""}"
          type="button" data-quiz="${esc(q.id)}">
          <span class="quiz-card-icon ${categoryClass(q.category)}">${categoryIcon(q.category)}</span>
          <span class="quiz-card-copy">
            <strong>${esc(q.title)}</strong>
            <small>${esc(q.category)} · ${q.questions.length} pertanyaan</small>
          </span>
          <span class="quiz-card-arrow">›</span>
        </button>`).join("")
      : '<div class="quiz-empty"><strong>Belum ada kuis</strong>Buat kuis pertama lembagamu.</div>';

    $("#quizTotalCount").textContent = quizzes.length;
    $("#questionTotalCount").textContent =
      quizzes.reduce((sum, q) => sum + q.questions.length, 0);

    renderSelected();
  }

  function renderSelected() {
    const q = selected();
    ["startQuizButton", "manageQuestionsButton", "editQuizButton",
      "addQuestionQuick", "quizMoreButton"].forEach(id => {
      $("#" + id).disabled = !q;
    });

    if (!q) {
      $("#selectedQuizTitle").textContent = "Belum ada kuis";
      $("#selectedQuizMeta").textContent = "Buat kuis untuk mulai menyusun pertanyaan.";
      $("#selectedQuizDescription").textContent = "";
      $("#selectedQuestionCount").textContent = "0";
      $("#selectedQuizDuration").textContent = "-";
      $("#selectedQuizPoints").textContent = "5";
      $("#previewCount").textContent = "0 soal";
      $("#questionPreviewList").innerHTML =
        '<div class="quiz-empty-small">Belum ada kuis.</div>';
      return;
    }

    $("#selectedQuizTitle").textContent = q.title;
    $("#selectedQuizMeta").innerHTML =
      `<span class="category-pill">${esc(q.category)}</span><small>• Kuis lembaga</small>`;
    $("#selectedQuizDescription").textContent =
      q.description || "Belum ada deskripsi kuis.";
    $("#selectedQuestionCount").textContent = q.questions.length;
    $("#selectedQuizDuration").textContent = "—";
    $("#selectedQuizPoints").textContent = "5";
    $("#previewCount").textContent = q.questions.length + " soal";

    $("#questionPreviewList").innerHTML = q.questions.length
      ? q.questions.map((question, i) => `
        <div class="question-preview-item">
          <span class="question-preview-number">${i + 1}</span>
          <span class="question-preview-copy">
            <strong>${esc(question.text)}</strong>
            <small>${typeLabel(toDatabaseType(question.type))}</small>
          </span>
        </div>`).join("")
      : '<div class="quiz-empty-small">Belum ada pertanyaan. Tambahkan pertanyaan pertama.</div>';
  }

  function openQuizForm(q) {
    $("#quizForm").reset();
    $("#quizEditId").value = q?.id || "";
    $("#quizFormTitle").textContent = q ? "Edit Informasi Kuis" : "Buat Kuis Baru";
    $("#quizTitleInput").value = q?.title || "";
    $("#quizCategoryInput").value = q?.category || "Al-Qur'an";
    $("#quizDescriptionInput").value = q?.description || "";
    openModal("quizFormModal");
  }

  async function saveQuiz(event) {
    event.preventDefault();
    if (busy) return;

    const id = $("#quizEditId").value;
    const payload = {
      institution_id: institutionId,
      title: $("#quizTitleInput").value.trim(),
      category: $("#quizCategoryInput").value,
      description: $("#quizDescriptionInput").value.trim() || null,
      status: "draft",
      created_by: currentUserId
    };

    if (!payload.title) return toast("Judul kuis wajib diisi.", "error");

    busy = true;
    try {
      if (id) {
        const { error } = await client.from("quizzes")
          .update({
            title: payload.title,
            category: payload.category,
            description: payload.description
          })
          .eq("id", id)
          .eq("institution_id", institutionId);
        if (error) throw error;
        toast("Informasi kuis berhasil diperbarui.");
      } else {
        const { data, error } = await client.from("quizzes")
          .insert(payload).select("id").single();
        if (error) throw error;
        selectedId = data.id;
        toast("Kuis berhasil dibuat.");
      }

      await loadQuizzes();
      closeModal("quizFormModal");
    } catch (error) {
      fail(error, "Gagal menyimpan kuis.");
    } finally {
      busy = false;
    }
  }

  function optionsMarkup(type, existing) {
    const area = $("#questionOptionsArea");
    const values = existing?.options?.map(x => x.text) ||
      (type === "truefalse" ? ["Benar", "Salah"] :
        type === "multiple" ? ["", "", "", ""] : []);

    if (type === "short") {
      area.style.display = "none";
      $("#questionOptionsInputs").innerHTML = "";
      return;
    }

    area.style.display = "block";
    $("#questionOptionsInputs").innerHTML = values.map((value, i) => `
      <label class="answer-option-field">
        <input type="radio" name="correctAnswer" value="${i}"
          ${existing ? (existing.correct === i ? "checked" : "") : (i === 0 ? "checked" : "")}>
        <input type="text" class="option-text" value="${esc(value)}"
          placeholder="Pilihan ${String.fromCharCode(65 + i)}"
          ${type === "truefalse" ? "readonly" : ""} required>
        <small>${String.fromCharCode(65 + i)}</small>
      </label>`).join("");
  }

  function openQuestionForm(question) {
    if (!selected()) return;
    $("#questionForm").reset();
    $("#questionEditId").value = question?.id || "";
    $("#questionFormTitle").textContent =
      question ? "Edit Pertanyaan" : "Tambah Pertanyaan";
    $("#questionTextInput").value = question?.text || "";
    $("#questionTypeInput").value = question?.type || "multiple";
    $("#questionPointsInput").value = 5;
    $("#questionClueInput").value = question?.clue || "";
    $("#questionExplanationInput").value = question?.explanation || "";
    optionsMarkup($("#questionTypeInput").value, question);
    openModal("questionFormModal");
  }

  async function saveQuestion(event) {
    event.preventDefault();
    if (busy) return;

    const quiz = selected();
    if (!quiz) return;

    const editId = $("#questionEditId").value;
    const type = $("#questionTypeInput").value;
    const fields = [...document.querySelectorAll(".option-text")];
    const options = fields.map(x => x.value.trim());
    const correctIndex = Number(
      document.querySelector('input[name="correctAnswer"]:checked')?.value ?? 0
    );

    if (!$("#questionTextInput").value.trim()) {
      return toast("Teks pertanyaan wajib diisi.", "error");
    }

    if (type !== "short" && (options.some(x => !x) || !fields.length)) {
      return toast("Lengkapi semua pilihan jawaban.", "error");
    }

    if (type !== "short" && !document.querySelector('input[name="correctAnswer"]:checked')) {
      return toast("Pilih jawaban yang benar.", "error");
    }

    busy = true;
    try {
      let questionId = editId;

      const questionPayload = {
        institution_id: institutionId,
        quiz_id: quiz.id,
        question_text: $("#questionTextInput").value.trim(),
        question_type: toDatabaseType(type),
        clue: $("#questionClueInput").value.trim() || null,
        explanation: $("#questionExplanationInput").value.trim() || null,
        sort_order: editId
          ? (quiz.questions.findIndex(q => q.id === editId) + 1)
          : quiz.questions.length + 1
      };

      if (editId) {
        const { error } = await client.from("questions")
          .update(questionPayload)
          .eq("id", editId)
          .eq("institution_id", institutionId);
        if (error) throw error;
      } else {
        const { data, error } = await client.from("questions")
          .insert(questionPayload).select("id").single();
        if (error) throw error;
        questionId = data.id;
      }

      // Ganti pilihan jawaban untuk soal objektif.
      if (type !== "short") {
        if (editId) {
          const { error: deleteError } = await client.from("question_options")
            .delete()
            .eq("question_id", questionId)
            .eq("institution_id", institutionId);
          if (deleteError) throw deleteError;
        }

        const optionRows = options.map((option, index) => ({
          institution_id: institutionId,
          question_id: questionId,
          option_text: option,
          is_correct: index === correctIndex,
          sort_order: index + 1
        }));

        const { error: optionError } = await client
          .from("question_options").insert(optionRows);
        if (optionError) throw optionError;
      } else if (editId) {
        const { error } = await client.from("question_options")
          .delete()
          .eq("question_id", questionId)
          .eq("institution_id", institutionId);
        if (error) throw error;
      }

      await loadQuizzes();
      closeModal("questionFormModal");
      toast(editId ? "Pertanyaan diperbarui." : "Pertanyaan ditambahkan.");
    } catch (error) {
      fail(error, "Gagal menyimpan pertanyaan.");
    } finally {
      busy = false;
    }
  }

  async function deleteQuestion(question) {
    if (!confirm("Hapus pertanyaan ini beserta pilihan jawabannya?")) return;

    try {
      const { error: optionError } = await client.from("question_options")
        .delete()
        .eq("question_id", question.id)
        .eq("institution_id", institutionId);
      if (optionError) throw optionError;

      const { error } = await client.from("questions")
        .delete()
        .eq("id", question.id)
        .eq("institution_id", institutionId);
      if (error) throw error;

      await loadQuizzes();
      toast("Pertanyaan berhasil dihapus.");
    } catch (error) {
      fail(error, "Gagal menghapus pertanyaan.");
    }
  }

  function manageQuestions() {
    const quiz = selected();
    if (!quiz) return;

    if (!quiz.questions.length) {
      openQuestionForm();
      return;
    }

    const choice = prompt(
      "Kelola pertanyaan:\nKetik nomor untuk edit.\nKetik T untuk tambah.\nKetik H diikuti nomor untuk hapus.\n\n" +
      quiz.questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n")
    );

    if (choice === null) return;
    const value = choice.trim().toUpperCase();

    if (value === "T") return openQuestionForm();

    if (value.startsWith("H")) {
      const index = Number(value.slice(1)) - 1;
      if (quiz.questions[index]) deleteQuestion(quiz.questions[index]);
      else toast("Nomor pertanyaan tidak valid.", "error");
      return;
    }

    const index = Number(value) - 1;
    if (quiz.questions[index]) openQuestionForm(quiz.questions[index]);
    else toast("Nomor pertanyaan tidak valid.", "error");
  }

  async function deleteSelected() {
    const quiz = selected();
    if (!quiz) return;

    if (!confirm(`Hapus kuis "${quiz.title}" beserta pertanyaannya?`)) return;

    try {
      const questionIds = quiz.questions.map(q => q.id);

      if (questionIds.length) {
        const { error: optionError } = await client.from("question_options")
          .delete()
          .eq("institution_id", institutionId)
          .in("question_id", questionIds);
        if (optionError) throw optionError;

        const { error: questionError } = await client.from("questions")
          .delete()
          .eq("institution_id", institutionId)
          .in("id", questionIds);
        if (questionError) throw questionError;
      }

      const { error } = await client.from("quizzes")
        .delete()
        .eq("id", quiz.id)
        .eq("institution_id", institutionId);
      if (error) throw error;

      selectedId = null;
      await loadQuizzes();
      toast("Kuis berhasil dihapus.");
    } catch (error) {
      fail(error, "Gagal menghapus kuis.");
    }
  }

  function setupSession() {
    const quiz = selected();
    if (!quiz) return;
    if (!quiz.questions.length) {
      toast("Tambahkan pertanyaan sebelum memulai sesi.", "error");
      return;
    }

    if (!students.length) {
      toast("Belum ada santri aktif. Tambahkan santri di Dashboard.", "error");
      return;
    }

    $("#sessionQuizName").textContent = quiz.title;
    $("#sessionQuizInfo").textContent = quiz.questions.length + " pertanyaan";
    $("#sessionNameInput").value = "Pertemuan " + (new Date().toLocaleDateString("id-ID"));
    openModal("sessionSetupModal");
  }

  async function startPresentation(event) {
    event.preventDefault();
    if (busy) return;

    const quiz = selected();
    if (!quiz) return;

    busy = true;
    try {
      const participantRows = students.map(student => ({
        institution_id: institutionId,
        student_id: student.id,
        starting_points: student.points
      }));

      const { data: session, error: sessionError } = await client
        .from("quest_sessions")
        .insert({
          institution_id: institutionId,
          quiz_id: quiz.id,
          title: $("#sessionNameInput").value.trim() || quiz.title,
          status: "ready",
          started_by: currentUserId
        })
        .select("id")
        .single();

      if (sessionError) throw sessionError;

      const participants = participantRows.map(row => ({
        ...row,
        session_id: session.id
      }));

      const { error: participantError } = await client
        .from("session_participants")
        .insert(participants);

      if (participantError) throw participantError;

      const { error: updateError } = await client
        .from("quest_sessions")
        .update({ status: "running", started_at: new Date().toISOString() })
        .eq("id", session.id)
        .eq("institution_id", institutionId);

      if (updateError) throw updateError;

      currentPresentation = {
        quiz,
        sessionId: session.id,
        sessionName: $("#sessionNameInput").value.trim() || quiz.title
      };

      currentQuestionIndex = 0;
      gameState = { attempts: {}, solved: {}, closed: {}, rules: {} };

      closeModal("sessionSetupModal");
      $("#presentationScreen").classList.add("active");
      renderBoard();
      await loadHistory();
    } catch (error) {
      fail(error, "Gagal memulai pertemuan.");
    } finally {
      busy = false;
    }
  }

  function currentItem() {
    return currentPresentation?.quiz.questions[currentQuestionIndex];
  }

  function questionKey() {
    return currentItem()?.id;
  }

  function questionAttempts() {
    return gameState?.attempts[questionKey()] || [];
  }

  function getGameRule() {
    const key = questionKey();
    return gameState.rules[key] !== false;
  }

  function sound(type) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!gameAudio) gameAudio = new Audio();
      if (gameAudio.state === "suspended") gameAudio.resume();

      const oscillator = gameAudio.createOscillator();
      const gain = gameAudio.createGain();
      oscillator.connect(gain);
      gain.connect(gameAudio.destination);

      const notes = type === "correct" ? [660, 880, 1100] :
        type === "wrong" ? [220, 160] : [440, 330, 220];

      notes.forEach((frequency, index) => {
        oscillator.frequency.setValueAtTime(
          frequency, gameAudio.currentTime + index * 0.13
        );
      });

      gain.gain.setValueAtTime(0.12, gameAudio.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001, gameAudio.currentTime + 0.5
      );
      oscillator.start();
      oscillator.stop(gameAudio.currentTime + 0.5);
    } catch {}
  }

  function renderBoard() {
    if (!currentPresentation) return;

    $("#gameBoardView").hidden = false;
    $("#gameQuestionView").hidden = true;
    $("#gameBoardTitle").textContent = currentPresentation.sessionName;

    $("#gameNumberBoard").innerHTML =
      currentPresentation.quiz.questions.map((q, index) => {
        const solved = gameState.solved[q.id];
        const closed = gameState.closed[q.id];

        return `<button type="button"
          class="game-number ${solved ? "solved" : ""} ${closed ? "closed" : ""}"
          data-question-index="${index}">
          ${String(index + 1).padStart(2, "0")}
          <small>${solved ? "Selesai" : closed ? "Ditutup" : "Belum"}</small>
        </button>`;
      }).join("");
  }

  function renderPresentation() {
    const item = currentItem();
    if (!item) return;

    $("#gameBoardView").hidden = true;
    $("#gameQuestionView").hidden = false;

    const total = currentPresentation.quiz.questions.length;
    const attempts = questionAttempts();
    const locked = gameState.solved[item.id] || gameState.closed[item.id];
    const multipleOn = getGameRule();

    $("#presentationProgressText").textContent =
      `Pertanyaan ${currentQuestionIndex + 1} dari ${total}`;
    $("#presentationProgressBar").style.width =
      ((currentQuestionIndex + 1) / total * 100) + "%";
    $("#presentationNumber").textContent =
      "PERTANYAAN " + String(currentQuestionIndex + 1).padStart(2, "0");
    $("#presentationQuizTitle").textContent = currentPresentation.sessionName;
    $("#presentationQuestion").textContent = item.text;
    $("#presentationClue").textContent = "";
    $("#presentationAnswer").innerHTML = "";

    $("#presentationOptions").innerHTML =
      item.type === "short"
        ? '<div class="presentation-option">Jawaban singkat — guru akan menilai jawaban santri.</div>'
        : item.options.map((option, index) => `
          <div class="presentation-option">
            <span class="option-letter">${String.fromCharCode(65 + index)}</span>
            ${esc(option.text)}
          </div>`).join("");

    const summary = attempts.length
      ? attempts.map(attempt => {
          const student = students.find(s => s.id === attempt.studentId);
          return `<div class="game-attempt-item">
            <span>${esc(student?.name || "Santri")}</span>
            <strong class="${attempt.correct ? "correct" : "wrong"}">
              ${attempt.correct ? "Benar" : "Salah"}
            </strong>
          </div>`;
        }).join("")
      : '<p class="game-no-attempt">Belum ada santri yang mencoba soal ini.</p>';

    const answerOptions = item.type === "short" ? "" :
      `<label for="gameSelectedOption">Jawaban yang dipilih santri</label>
       <select id="gameSelectedOption">
         <option value="">Pilih jawaban santri</option>
         ${item.options.map(option =>
           `<option value="${esc(option.id)}">${esc(option.text)}</option>`
         ).join("")}
       </select>`;

    $("#presentationOptions").insertAdjacentHTML("beforeend", `
      <div class="game-assessment">
        <div class="game-attempt-summary">
          <strong>Riwayat penilaian soal</strong>${summary}
        </div>

        <div class="game-mode-setting">
          <div><strong>Kesempatan Berganda</strong>
            <small>${multipleOn
              ? "Santri lain boleh mencoba jika jawaban salah."
              : "Soal ditutup setelah satu penilaian."}</small>
          </div>
          <button type="button" id="toggleQuestionMode"
            class="game-mode-switch ${multipleOn ? "active" : ""}"
            ${locked ? "disabled" : ""}>
            <span></span>${multipleOn ? "ON" : "OFF"}
          </button>
        </div>

        <label for="gameStudent">Pilih santri yang menjawab</label>
        <select id="gameStudent">
          <option value="">Pilih nama santri</option>
          ${students.map(student => {
            const tried = attempts.some(a => a.studentId === student.id);
            return `<option value="${student.id}" ${tried ? "disabled" : ""}>
              ${esc(student.name)} ${tried ? "(Sudah mencoba)" : ""}
            </option>`;
          }).join("")}
        </select>

        ${answerOptions}

        <div class="game-assessment-buttons">
          <button type="button" class="quiz-primary-btn" id="markCorrect">
            ✓ Jawaban Benar
          </button>
          <button type="button" class="quiz-outline-btn" id="markWrong">
            ✕ Jawaban Salah
          </button>
        </div>
        <p class="game-attempt-info">
          ${locked ? "Soal sudah ditutup." :
            multipleOn ? "Santri lain dapat mencoba setelah jawaban salah." :
            "Soal ditutup setelah satu penilaian."}
        </p>
      </div>

      <div class="game-extra-actions">
        <button type="button" class="quiz-outline-btn" id="showClue">✧ Minta Clue</button>
        <button type="button" class="quiz-outline-btn" id="showCorrectAnswer">Lihat Jawaban</button>
        <button type="button" class="quiz-outline-btn" id="backBoard">▦ Papan Soal</button>
        <button type="button" class="quiz-outline-btn" id="toggleGameSound">♫ Suara Aktif</button>
      </div>
    `);

    $("#presentationMain").classList.add("game-question-main");

    $("#toggleQuestionMode").addEventListener("click", () => {
      gameState.rules[item.id] = !getGameRule();
      renderPresentation();
    });

    $("#markCorrect").addEventListener("click", () => assessStudent(true));
    $("#markWrong").addEventListener("click", () => assessStudent(false));
    $("#showCorrectAnswer").addEventListener("click", revealAnswer);
    $("#backBoard").addEventListener("click", renderBoard);
    $("#showClue").addEventListener("click", showClue);

    $("#toggleGameSound").addEventListener("click", event => {
      const muted = event.currentTarget.dataset.muted === "true";
      event.currentTarget.dataset.muted = String(!muted);
      event.currentTarget.textContent = muted ? "♫ Suara Aktif" : "🔇 Suara Mati";
    });

    $("#previousQuestion").disabled = currentQuestionIndex === 0;
    $("#nextQuestion").textContent = currentQuestionIndex === total - 1
      ? "Selesaikan sesi ✓" : "Selanjutnya →";

    if (locked) showAnswer("Soal sudah ditutup.");
  }

  async function assessStudent(correct) {
    if (busy) return;

    const item = currentItem();
    const key = questionKey();

    if (gameState.solved[key] || gameState.closed[key]) {
      return toast("Soal ini sudah ditutup.", "error");
    }

    const studentId = $("#gameStudent").value;
    if (!studentId) return toast("Pilih santri terlebih dahulu.", "error");

    if (questionAttempts().some(a => a.studentId === studentId)) {
      return toast("Santri ini sudah mencoba soal tersebut.", "error");
    }

    const selectedOptionId = item.type === "short"
      ? null : $("#gameSelectedOption").value;

    if (item.type !== "short" && !selectedOptionId) {
      return toast("Pilih jawaban santri terlebih dahulu.", "error");
    }

    busy = true;
    try {
      const { data: attemptId, error } = await client.rpc("record_assessment", {
        _institution_id: institutionId,
        _session_id: currentPresentation.sessionId,
        _student_id: studentId,
        _question_id: item.id,
        _selected_option_id: selectedOptionId,
        _answer_text: null,
        _is_correct: item.type === "short" ? correct : null
      });

      if (error) throw error;

      // Untuk soal objektif, hasil penilaian yang benar berasal dari database.
      let actualCorrect = correct;
      if (item.type !== "short") {
        actualCorrect = item.options.find(o => o.id === selectedOptionId)?.correct === true;
      }

      gameState.attempts[key] ||= [];
      gameState.attempts[key].push({
        studentId,
        correct: actualCorrect,
        attemptId
      });

      if (actualCorrect) {
        gameState.solved[key] = true;
        sound("correct");
      } else {
        sound("wrong");
        if (!getGameRule()) gameState.closed[key] = true;
      }

      const { data: updatedStudent, error: studentError } = await client
        .from("students")
        .select("points_balance")
        .eq("id", studentId)
        .eq("institution_id", institutionId)
        .single();

      if (studentError) throw studentError;

      const student = students.find(s => s.id === studentId);
      if (student) student.points = Number(updatedStudent.points_balance) || 0;

      renderPresentation();

      if (actualCorrect) {
        showAnswer("✓ Jawaban benar. Poin santri berhasil diperbarui.");
        toast("Jawaban benar! Penilaian tersimpan.");
      } else {
        toast(getGameRule()
          ? "Jawaban salah. Poin telah diperbarui."
          : "Jawaban salah. Soal ditutup.", "error");
      }
    } catch (error) {
      fail(error, "Penilaian gagal disimpan.");
    } finally {
      busy = false;
    }
  }

  function showAnswer(message) {
    const item = currentItem();
    if (!item) return;

    const answer = item.type === "short"
      ? "Periksa jawaban secara langsung bersama guru."
      : item.options.find(o => o.correct)?.text || "Jawaban belum ditentukan";

    $("#presentationAnswer").innerHTML = `
      <div class="game-answer-box">
        <strong>${esc(message || "Jawaban ditampilkan.")}</strong>
        <p>Jawaban: ${esc(answer)}</p>
        ${item.explanation ? `<small>${esc(item.explanation)}</small>` : ""}
      </div>`;
  }

  function revealAnswer() {
    const item = currentItem();
    if (!item) return;

    gameState.closed[item.id] = true;
    sound("reveal");
    renderPresentation();
    showAnswer("Guru menampilkan jawaban. Soal ditutup.");
    toast("Jawaban ditampilkan.");
  }

  function showClue() {
    const item = currentItem();
    if (!item?.clue) return toast("Soal ini belum memiliki clue.", "error");

    const studentId = $("#gameStudent").value;
    if (!studentId) return toast("Pilih santri terlebih dahulu.", "error");

    const key = "ngaji-quest-clue-v1";
    const today = new Date().toLocaleDateString("en-CA");
    let saved = {};

    try {
      saved = JSON.parse(localStorage.getItem(key) || "{}");
    } catch {}

    const used = saved[studentId]?.date === today
      ? Number(saved[studentId].used || 0) : 0;

    if (used >= 3) {
      return toast("Jatah clue santri ini sudah habis hari ini.", "error");
    }

    saved[studentId] = { date: today, used: used + 1 };
    localStorage.setItem(key, JSON.stringify(saved));

    $("#presentationClue").textContent =
      `✧ Petunjuk: ${item.clue} (${used + 1}/3)`;
  }

  function nextQuestion() {
    if (!currentPresentation) return;
    if (currentQuestionIndex < currentPresentation.quiz.questions.length - 1) {
      currentQuestionIndex++;
      renderPresentation();
    } else {
      finishPresentation();
    }
  }

  function previousQuestion() {
    if (currentQuestionIndex > 0) {
      currentQuestionIndex--;
      renderPresentation();
    }
  }

  async function finishPresentation() {
    if (!currentPresentation || busy) return;
    busy = true;

    try {
      const { error } = await client.from("quest_sessions")
        .update({ status: "finished", finished_at: new Date().toISOString() })
        .eq("id", currentPresentation.sessionId)
        .eq("institution_id", institutionId);

      if (error) throw error;

      $("#presentationScreen").classList.remove("active");
      currentPresentation = null;
      gameState = null;

      await loadHistory();
      toast("Pertemuan selesai dan tersimpan.");
    } catch (error) {
      fail(error, "Gagal menyelesaikan pertemuan.");
    } finally {
      busy = false;
    }
  }

  function setupPresentationDisplay() {
    const screen = $("#presentationScreen");
    const ratio = $("#presentationRatio");
    const fullscreen = $("#presentationFullscreen");

    ratio.addEventListener("change", () => {
      screen.classList.remove("ratio-16-9", "ratio-4-3");
      screen.classList.add("ratio-" + ratio.value);
    });

    fullscreen.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) await screen.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
        toast("Mode layar penuh tidak didukung browser ini.", "error");
      }
    });

    document.addEventListener("fullscreenchange", () => {
      fullscreen.textContent = document.fullscreenElement
        ? "⛶ Keluar Fullscreen" : "⛶ Layar Penuh";
    });
  }

  function bind() {
    setupPresentationDisplay();

    $("#createQuizTop").addEventListener("click", () => openQuizForm());
    $("#createQuizLibrary").addEventListener("click", () => openQuizForm());
    $("#quizForm").addEventListener("submit", saveQuiz);
    $("#quizSearch").addEventListener("input", render);
    $("#quizCategoryFilter").addEventListener("change", render);

    $("#quizCardList").addEventListener("click", event => {
      const card = event.target.closest("[data-quiz]");
      if (!card) return;
      selectedId = card.dataset.quiz;
      render();
    });

    $("#editQuizButton").addEventListener("click", () => {
      if (selected()) openQuizForm(selected());
    });

    $("#manageQuestionsButton").addEventListener("click", manageQuestions);
    $("#addQuestionQuick").addEventListener("click", () => openQuestionForm());
    $("#questionTypeInput").addEventListener("change", () => {
      optionsMarkup($("#questionTypeInput").value);
    });
    $("#questionForm").addEventListener("submit", saveQuestion);
    $("#startQuizButton").addEventListener("click", setupSession);
    $("#sessionSetupForm").addEventListener("submit", startPresentation);

    $("#revealAnswer").addEventListener("click", revealAnswer);
    $("#nextQuestion").addEventListener("click", nextQuestion);
    $("#previousQuestion").addEventListener("click", previousQuestion);

    $("#exitPresentation").addEventListener("click", () => {
      if (confirm("Keluar dari mode presentasi dan akhiri sesi?")) {
        finishPresentation();
      }
    });

    $("#gameNumberBoard").addEventListener("click", event => {
      const button = event.target.closest("[data-question-index]");
      if (!button) return;
      currentQuestionIndex = Number(button.dataset.questionIndex);
      renderPresentation();
    });

    $("#backToLibrary").addEventListener("click", () => {
      if (confirm("Keluar dari permainan dan akhiri sesi?")) finishPresentation();
    });

    $("#quizMoreButton").addEventListener("click", () => {
      const action = prompt("Pilihan kuis:\n1. Edit informasi\n2. Hapus kuis");
      if (action === "1" && selected()) openQuizForm(selected());
      if (action === "2") deleteSelected();
    });

    document.querySelectorAll("[data-close-modal]").forEach(button => {
      button.addEventListener("click", () => closeModal(button.dataset.closeModal));
    });

    document.querySelectorAll(".quiz-modal-backdrop").forEach(modal => {
      modal.addEventListener("click", event => {
        if (event.target === modal) closeModal(modal.id);
      });
    });

    $("#quizMenuToggle").addEventListener("click", () => {
      $("#quizSidebar").classList.add("open");
      $("#quizMobileOverlay").classList.add("show");
    });

    $("#quizMobileOverlay").addEventListener("click", () => {
      $("#quizSidebar").classList.remove("open");
      $("#quizMobileOverlay").classList.remove("show");
    });

    $("#quizAccountButton").addEventListener("click", () => {
      $("#quizAccountMenu").classList.toggle("open");
    });

    $("#quizMobileAccount").addEventListener("click", () => {
      $("#quizAccountMenu").classList.toggle("open");
    });

    $("#quizHelp").addEventListener("click", () => {
      toast("Pilih kuis, kelola pertanyaan, lalu mulai pertemuan.");
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        document.querySelectorAll(".quiz-modal-backdrop.open")
          .forEach(modal => closeModal(modal.id));
        $("#quizSidebar").classList.remove("open");
        $("#quizMobileOverlay").classList.remove("show");
      }

      if ($("#presentationScreen").classList.contains("active")) {
        if (event.key === "ArrowRight") nextQuestion();
        if (event.key === "ArrowLeft") previousQuestion();
      }
    });

    $("#quizDate").textContent = new Intl.DateTimeFormat("id-ID", {
      weekday: "long", day: "numeric", month: "long"
    }).format(new Date());

    $("#quizYear").textContent = new Date().getFullYear();

    // Keterangan demo diubah karena data sekarang berasal dari Supabase.
    const participantNote = $("#sessionParticipantInput").closest(".quiz-field");
    if (participantNote) {
      const note = participantNote.querySelector("option");
      if (note) note.textContent = "Semua santri aktif";
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    bind();

    try {
      await loadInitialData();
      await loadHistory();
    } catch (error) {
      fail(error, "Gagal memuat data Quiz & Pertemuan.");
    }
  });
})();
