
/* NGAJI QUEST - QUIZ & MEETING FRONTEND DEMO */
(function(){
  "use strict";
  const $ = s => document.querySelector(s);
  const KEY = "ngaji-quest-quiz-demo-v1";

  const demoQuizzes = [
    {id:"q1",title:"Hafalan Surat Pendek",category:"Al-Qur'an",duration:10,description:"Latihan hafalan surat Ad-Duha sampai An-Nas, dengan fokus pada ketepatan ayat.",questions:[
      {id:"a1",text:"Surat apakah yang berada setelah surat Al-Lail?",type:"multiple",options:["Ad-Duha","Al-Balad","Asy-Syams","Al-Fajr"],correct:0,points:5,clue:"Perhatikan urutan surat dalam Juz 30.",explanation:"Surat Ad-Duha berada setelah Al-Lail."},
      {id:"a2",text:"Berapa jumlah ayat dalam surat Al-Ikhlas?",type:"multiple",options:["3 ayat","4 ayat","5 ayat","6 ayat"],correct:1,points:5,clue:"Surat ini termasuk surat pendek.",explanation:"Surat Al-Ikhlas terdiri dari empat ayat."},
      {id:"a3",text:"Surat An-Nas merupakan surat terakhir dalam Al-Qur'an.",type:"truefalse",options:["Benar","Salah"],correct:0,points:5,clue:"Ingat urutan mushaf.",explanation:"An-Nas adalah surat ke-114."}
    ]},
    {id:"q2",title:"Tajwid Dasar",category:"Tajwid",duration:10,description:"Mengenal hukum bacaan nun sukun dan tanwin.",questions:[
      {id:"b1",text:"Ada berapa huruf Izhar Halqi?",type:"multiple",options:["4 huruf","5 huruf","6 huruf","7 huruf"],correct:2,points:5,clue:"Huruf-huruf ini keluar dari tenggorokan.",explanation:"Huruf Izhar Halqi ada enam."},
      {id:"b2",text:"Idgham Bighunnah dibaca dengan dengung.",type:"truefalse",options:["Benar","Salah"],correct:0,points:5,clue:"Perhatikan kata bighunnah.",explanation:"Bighunnah berarti dengan dengung."}
    ]},
    {id:"q3",title:"Kisah Nabi Sulaiman",category:"Kisah Nabi",duration:15,description:"Mengenal kisah Nabi Sulaiman, burung Hud-hud, dan Ratu Bilqis.",questions:[
      {id:"c1",text:"Hewan apakah yang membawa berita kepada Nabi Sulaiman tentang negeri Saba?",type:"multiple",options:["Semut","Hud-hud","Unta","Ikan"],correct:1,points:5,clue:"Hewan ini termasuk jenis burung.",explanation:"Burung Hud-hud membawa kabar dari negeri Saba."}
    ]},
    {id:"q4",title:"Kisah Nabi Yunus",category:"Kisah Nabi",duration:10,description:"Mempelajari kisah Nabi Yunus dan doa ketika berada dalam perut ikan.",questions:[
      {id:"d1",text:"Nabi Yunus ditelan oleh hewan laut apa?",type:"multiple",options:["Paus","Ikan besar","Hiu","Lumba-lumba"],correct:1,points:5,clue:"Al-Qur'an menyebutnya sebagai ikan besar.",explanation:"Nabi Yunus ditelan ikan besar atas izin Allah."}
    ]}
  ];

  let quizzes = loadData();
  let selectedId = quizzes[0]?.id || null;
  let currentPresentation = null;
  let currentQuestionIndex = 0;
  let answerVisible = false;
  let history = [
    {title:"Hafalan Surat Pendek",date:"2 Desember 2026",participants:6,status:"Selesai"},
    {title:"Tajwid Dasar",date:"30 November 2026",participants:5,status:"Selesai"},
    {title:"Kisah Nabi Sulaiman",date:"28 November 2026",participants:6,status:"Selesai"}
  ];

  function loadData(){
    try{
      const saved=localStorage.getItem(KEY);
      return saved?JSON.parse(saved):demoQuizzes.map(q=>({...q,questions:q.questions.map(x=>({...x,options:[...x.options]}))}));
    }catch{return demoQuizzes.map(q=>({...q,questions:q.questions.map(x=>({...x,options:[...x.options]}))}));}
  }
  function save(){localStorage.setItem(KEY,JSON.stringify(quizzes));}
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function toast(msg,type="success"){
    const n=document.createElement("div");n.className="quiz-toast "+type;n.textContent=msg;$("#quizToastRegion").appendChild(n);setTimeout(()=>n.remove(),3000);
  }
  function selected(){return quizzes.find(q=>q.id===selectedId)||null;}
  function categoryClass(c){return c==="Tajwid"?"tajwid":c==="Kisah Nabi"?"nabi":c==="Umum"?"umum":"";}
  function categoryIcon(c){return c==="Tajwid"?"۞":c==="Kisah Nabi"?"☾":c==="Umum"?"✧":"۩";}

  function render(){
    const query=$("#quizSearch").value.trim().toLowerCase();
    const category=$("#quizCategoryFilter").value;
    const visible=quizzes.filter(q=>q.title.toLowerCase().includes(query)&&(category==="all"||q.category===category));
    $("#quizCardList").innerHTML=visible.length?visible.map(q=>`
      <button class="quiz-library-card ${q.id===selectedId?"selected":""}" data-quiz="${esc(q.id)}">
        <span class="quiz-card-icon ${categoryClass(q.category)}">${categoryIcon(q.category)}</span>
        <span class="quiz-card-copy"><strong>${esc(q.title)}</strong><small>${esc(q.category)} · ${q.questions.length} pertanyaan · ${q.duration} menit</small></span>
        <span class="quiz-card-arrow">›</span>
      </button>`).join(""):`<div class="quiz-empty"><strong>Kuis tidak ditemukan</strong>Coba kata kunci atau kategori lain.</div>`;

    $("#quizTotalCount").textContent=quizzes.length;
    $("#questionTotalCount").textContent=quizzes.reduce((n,q)=>n+q.questions.length,0);
    renderSelected();
    renderHistory();
  }

  function renderSelected(){
    const q=selected();
    const controls=["startQuizButton","manageQuestionsButton","editQuizButton","addQuestionQuick","quizMoreButton"];
    controls.forEach(id=>$("#"+id).disabled=!q);
    if(!q){
      $("#selectedQuizTitle").textContent="Pilih sebuah kuis";
      $("#selectedQuizMeta").textContent="Pilih kuis di daftar untuk melihat detailnya.";
      $("#selectedQuizDescription").textContent="Detail materi dan pertanyaan akan tampil di sini.";
      $("#selectedQuestionCount").textContent="0";$("#selectedQuizDuration").textContent="-";
      $("#selectedQuizPoints").textContent="5";$("#previewCount").textContent="0 soal";
      $("#questionPreviewList").innerHTML='<div class="quiz-empty-small">Belum ada kuis yang dipilih.</div>';
      return;
    }
    $("#selectedQuizTitle").textContent=q.title;
    $("#selectedQuizMeta").innerHTML=`<span class="category-pill">${esc(q.category)}</span><small>• Dibuat oleh Guru</small>`;
    $("#selectedQuizDescription").textContent=q.description||"Belum ada deskripsi kuis.";
    $("#selectedQuestionCount").textContent=q.questions.length;
    $("#selectedQuizDuration").textContent=q.duration+" mnt";
    $("#selectedQuizPoints").textContent=q.questions[0]?.points??5;
    $("#previewCount").textContent=q.questions.length+" soal";
    $("#questionPreviewList").innerHTML=q.questions.length?q.questions.map((x,i)=>`
      <div class="question-preview-item"><span class="question-preview-number">${i+1}</span><span class="question-preview-copy"><strong>${esc(x.text)}</strong><small>${x.type==="multiple"?"Pilihan ganda":x.type==="truefalse"?"Benar / Salah":"Jawaban singkat"} · ${x.points} poin</small></span></div>
    `).join(""):'<div class="quiz-empty-small">Belum ada pertanyaan. Tambahkan pertanyaan pertama.</div>';
  }

  function renderHistory(){
    $("#sessionHistoryBody").innerHTML=history.length?history.map(h=>`
      <tr><td>${esc(h.title)}</td><td>${esc(h.date)}</td><td>${h.participants} santri</td><td><span class="session-status">${esc(h.status)}</span></td></tr>
    `).join(""):'<tr><td colspan="4">Belum ada riwayat pertemuan.</td></tr>';
  }

  function openModal(id){$("#"+id).classList.add("open");}
  function closeModal(id){$("#"+id).classList.remove("open");}
  function openQuizForm(q){
    $("#quizForm").reset();
    $("#quizEditId").value=q?.id||"";
    $("#quizFormTitle").textContent=q?"Edit Informasi Kuis":"Buat Kuis Baru";
    $("#quizTitleInput").value=q?.title||"";
    $("#quizCategoryInput").value=q?.category||"Al-Qur'an";
    $("#quizDurationInput").value=String(q?.duration||10);
    $("#quizDescriptionInput").value=q?.description||"";
    openModal("quizFormModal");
    setTimeout(()=>$("#quizTitleInput").focus(),100);
  }

  function saveQuiz(e){
    e.preventDefault();
    const id=$("#quizEditId").value;
    const data={title:$("#quizTitleInput").value.trim(),category:$("#quizCategoryInput").value,duration:Number($("#quizDurationInput").value),description:$("#quizDescriptionInput").value.trim()};
    if(!data.title)return toast("Judul kuis wajib diisi.","error");
    if(id){
      const q=quizzes.find(x=>x.id===id);Object.assign(q,data);toast("Informasi kuis diperbarui.");
    }else{
      const q={id:"q"+Date.now(),...data,questions:[]};quizzes.unshift(q);selectedId=q.id;toast("Kuis baru berhasil dibuat.");
    }
    save();render();closeModal("quizFormModal");
  }

  function optionsMarkup(type,existing){
    const opts=type==="truefalse"?["Benar","Salah"]:type==="multiple"?["","","",""]:[];
    const values=existing?.options||opts;
    if(!values.length){$("#questionOptionsArea").style.display="none";return;}
    $("#questionOptionsArea").style.display="block";
    $("#questionOptionsInputs").innerHTML=values.map((v,i)=>`
      <label class="answer-option-field"><input type="radio" name="correctAnswer" value="${i}" ${existing?.correct===i||(!existing&&i===0)?"checked":""}><input type="text" class="option-text" value="${esc(v)}" placeholder="Pilihan ${String.fromCharCode(65+i)}" ${type==="truefalse"?"readonly":""} required><small>${String.fromCharCode(65+i)}</small></label>
    `).join("");
  }

  function openQuestionForm(question){
    const q=selected();if(!q)return;
    $("#questionForm").reset();
    $("#questionEditId").value=question?.id||"";
    $("#questionFormTitle").textContent=question?"Edit Pertanyaan":"Tambah Pertanyaan";
    $("#questionTextInput").value=question?.text||"";
    $("#questionTypeInput").value=question?.type||"multiple";
    $("#questionPointsInput").value=question?.points??5;
    $("#questionClueInput").value=question?.clue||"";
    $("#questionExplanationInput").value=question?.explanation||"";
    optionsMarkup($("#questionTypeInput").value,question);
    openModal("questionFormModal");
  }

  function saveQuestion(e){
    e.preventDefault();
    const q=selected();if(!q)return;
    const type=$("#questionTypeInput").value;
    const fields=[...document.querySelectorAll(".option-text")];
    const options=fields.map(x=>x.value.trim());
    const correct=Number(document.querySelector('input[name="correctAnswer"]:checked')?.value||0);
    if(type!=="short"&&options.some(x=>!x)){toast("Lengkapi semua pilihan jawaban.","error");return;}
    const data={
      id:$("#questionEditId").value||"p"+Date.now(),
      text:$("#questionTextInput").value.trim(),type,
      options:type==="short"?[]:options,
      correct:type==="short"?null:correct,
      points:Math.max(1,Number($("#questionPointsInput").value)||5),
      clue:$("#questionClueInput").value.trim(),
      explanation:$("#questionExplanationInput").value.trim()
    };
    if(!data.text){toast("Pertanyaan wajib diisi.","error");return;}
    const oldIndex=q.questions.findIndex(x=>x.id===data.id);
    if(oldIndex>=0){q.questions[oldIndex]=data;toast("Pertanyaan diperbarui.");}
    else{q.questions.push(data);toast("Pertanyaan berhasil ditambahkan.");}
    save();render();closeModal("questionFormModal");
  }

  function manageQuestions(){
    const q=selected();if(!q)return;
    if(!q.questions.length){openQuestionForm();return;}
    const choice=prompt("Kelola pertanyaan:\nKetik nomor pertanyaan untuk mengedit.\nKetik T untuk tambah pertanyaan.\nKetik H diikuti nomor untuk hapus.\n\n"+q.questions.map((x,i)=>(i+1)+". "+x.text).join("\n"));
    if(choice===null)return;
    const value=choice.trim().toUpperCase();
    if(value==="T"){openQuestionForm();return;}
    if(value.startsWith("H")){
      const n=Number(value.slice(1))-1;
      if(q.questions[n]&&confirm("Hapus pertanyaan ini?")){q.questions.splice(n,1);save();render();toast("Pertanyaan dihapus.");}
      return;
    }
    const n=Number(value)-1;
    if(q.questions[n])openQuestionForm(q.questions[n]);
    else toast("Nomor pertanyaan tidak valid.","error");
  }

  function editSelected(){const q=selected();if(q)openQuizForm(q);}
  function deleteSelected(){
    const q=selected();if(!q)return;
    if(!confirm('Hapus kuis "'+q.title+'" beserta semua pertanyaannya?'))return;
    quizzes=quizzes.filter(x=>x.id!==q.id);selectedId=quizzes[0]?.id||null;save();render();toast("Kuis berhasil dihapus.");
  }

  function setupSession(){
    const q=selected();if(!q)return;
    if(!q.questions.length){toast("Tambahkan pertanyaan sebelum memulai sesi.","error");return;}
    $("#sessionQuizName").textContent=q.title;
    $("#sessionQuizInfo").textContent=q.questions.length+" pertanyaan · "+q.duration+" menit";
    $("#sessionNameInput").value="Pertemuan "+(history.length+1);
    openModal("sessionSetupModal");
  }

  function startPresentation(e){
    e.preventDefault();
    const q=selected();if(!q||!q.questions.length)return;
    currentPresentation={quiz:q,sessionName:$("#sessionNameInput").value.trim()||"Pertemuan"};
    currentQuestionIndex = 0;
    gameState = {attempts: {},solved: {},closed: {},currentStudent: ""
};

closeModal("sessionSetupModal");
$("#presentationScreen").classList.add("active");
renderBoard();
  }


/* =====================================
   NGAJI QUEST - GAMEPLAY ENGINE DEMO
===================================== */

let gameState = {
  attempts: {},
  solved: {},
  closed: {},
  currentStudent: ""
};

let gameAudio = null;

function getGameSettings() {
  try {
    return JSON.parse(
      localStorage.getItem("ngaji-quest-settings-demo-v1")
    ) || {};
  } catch {
    return {};
  }
}

function getStudents() {
  try {
    const data = JSON.parse(
      localStorage.getItem("ngaji-quest-dashboard-demo-v1")
    );
    if (Array.isArray(data) && data.length) return data;
  } catch {}

  return [
    {id:"s1",name:"Ahmad Fauzan",points:0},
    {id:"s2",name:"Muhammad Rizki",points:0},
    {id:"s3",name:"Abdullah",points:0},
    {id:"s4",name:"Faris Al-Fatih",points:0},
    {id:"s5",name:"Raihan Akbar",points:0},
    {id:"s6",name:"Yusuf Hidayat",points:0}
  ];
}

function saveStudents(students) {
  localStorage.setItem(
    "ngaji-quest-dashboard-demo-v1",
    JSON.stringify(students)
  );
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

    const sounds = {
      correct: [660, 880, 1100],
      wrong: [220, 160],
      reveal: [440, 330, 220]
    };

    const notes = sounds[type] || [440];
    let time = gameAudio.currentTime;

    notes.forEach((frequency, index) => {
      oscillator.frequency.setValueAtTime(frequency, time + index * .13);
    });

    gain.gain.setValueAtTime(.12, time);
    gain.gain.exponentialRampToValueAtTime(.001, time + .5);

    oscillator.start(time);
    oscillator.stop(time + .5);
  } catch {}
}

function currentItem() {
  return currentPresentation.quiz.questions[currentQuestionIndex];
}

function questionKey() {
  return currentItem().id;
}

function questionAttempts() {
  return gameState.attempts[questionKey()] || [];
}

function getGameRule() {
  const key = questionKey();

  if (!gameState.rules) {
    gameState.rules = {};
  }

  // Default setiap soal adalah ON
  return gameState.rules[key] !== false;
}

function getPointValues() {
  const settings = getGameSettings();
  return {
    correct: Number(settings.points?.correct ?? 5),
    wrong: Number(settings.points?.wrong ?? 5)
  };
}



function renderBoard() {
  if (!currentPresentation) {
    toast("Sesi permainan tidak ditemukan.", "error");
    return;
  }

  const boardView = $("#gameBoardView");
  const questionView = $("#gameQuestionView");
  const board = $("#gameNumberBoard");

  // Tampilkan papan nomor, sembunyikan tampilan soal
  boardView.hidden = false;
  questionView.hidden = true;

  $("#gameBoardTitle").textContent = currentPresentation.quiz.title;

  // Buat tombol nomor soal
  board.innerHTML = currentPresentation.quiz.questions.map((q, i) => {
    const solved = gameState.solved[q.id];
    const closed = gameState.closed[q.id];

    return `
      <button
        type="button"
        class="game-number ${solved ? "solved" : ""} ${closed ? "closed" : ""}"
        data-question-index="${i}">
        ${String(i + 1).padStart(2, "0")}
        <small>
          ${solved ? "Selesai" : closed ? "Ditutup" : "Belum"}
        </small>
      </button>
    `;
  }).join("");

  // Klik nomor untuk membuka soal
  board.onclick = function(event) {
    const button = event.target.closest("[data-question-index]");

    if (!button) return;

    const index = Number(button.dataset.questionIndex);

    if (
      Number.isInteger(index) &&
      index >= 0 &&
      index < currentPresentation.quiz.questions.length
    ) {
      currentQuestionIndex = index;
      renderPresentation();
    }
  };

  // Tombol keluar permainan
  $("#backToLibrary").onclick = function() {
    if (confirm("Keluar dari permainan?")) {
      finishPresentation();
    }
  };
}




function renderPresentation() {
  $("#gameBoardView").hidden = true;
  $("#gameQuestionView").hidden = false;

  const item = currentItem();
  const total = currentPresentation.quiz.questions.length;
  const attempts = questionAttempts();
  const students = getStudents();
  const key = questionKey();

  const locked = gameState.solved[key] || gameState.closed[key];
  const multipleOn = getGameRule();

  $("#presentationProgressText").textContent =
    "Pertanyaan " + (currentQuestionIndex + 1) + " dari " + total;

  $("#presentationProgressBar").style.width =
    ((currentQuestionIndex + 1) / total * 100) + "%";

  $("#presentationNumber").textContent =
    "PERTANYAAN " + String(currentQuestionIndex + 1).padStart(2, "0");

  $("#presentationQuizTitle").textContent = currentPresentation.quiz.title;
  $("#presentationQuestion").textContent = item.text;
  $("#presentationClue").innerHTML = "";
  $("#presentationAnswer").innerHTML = "";

  $("#presentationOptions").innerHTML =
    item.type === "short"
      ? '<div class="presentation-option">Jawaban singkat — dengarkan jawaban santri.</div>'
      : item.options.map((option, i) => `
          <div class="presentation-option">
            <span class="option-letter">${String.fromCharCode(65 + i)}</span>
            ${esc(option)}
          </div>
        `).join("");

  const attemptSummary = attempts.length
    ? attempts.map(a => {
        const student = students.find(s => s.id === a.studentId);

        return `
          <div class="game-attempt-item">
            <span>${esc(student?.name || "Santri")}</span>
            <strong class="${a.correct ? "correct" : "wrong"}">
              ${a.correct ? "Benar" : "Salah"}
            </strong>
          </div>
        `;
      }).join("")
    : '<p class="game-no-attempt">Belum ada santri yang mencoba soal ini.</p>';

  $("#presentationOptions").insertAdjacentHTML("beforeend", `
    <div class="game-assessment">

      <div class="game-attempt-summary">
        <strong>Riwayat percobaan soal</strong>
        ${attemptSummary}
      </div>

      <div class="game-mode-setting">
        <div>
          <strong>Kesempatan Berganda</strong>
          <small>
            ${multipleOn
              ? "Santri lain boleh mencoba jika jawaban salah."
              : "Soal ditutup setelah satu penilaian."
            }
          </small>
        </div>

        <button
          type="button"
          id="toggleQuestionMode"
          class="game-mode-switch ${multipleOn ? "active" : ""}"
          aria-pressed="${multipleOn}"
          ${locked ? "disabled" : ""}
        >
          <span></span>
          ${multipleOn ? "ON" : "OFF"}
        </button>
      </div>

      <label for="gameStudent">Pilih santri yang akan menjawab</label>

      <select id="gameStudent">
        <option value="">Pilih nama santri</option>
        ${students.map(s => {
          const alreadyTried = attempts.some(a => a.studentId === s.id);

          return `
            <option value="${esc(s.id)}" ${alreadyTried ? "disabled" : ""}>
              ${esc(s.name)} ${alreadyTried ? "(Sudah mencoba)" : ""}
            </option>
          `;
        }).join("")}
      </select>

      <div class="game-assessment-buttons">
        <button type="button" class="quiz-primary-btn" id="markCorrect">
          ✓ Jawaban Benar
        </button>

        <button type="button" class="quiz-outline-btn" id="markWrong">
          ✕ Jawaban Salah
        </button>
      </div>

      <p class="game-attempt-info">
        ${locked
          ? "Soal ini sudah gugur dan tidak dapat dinilai kembali."
          : multipleOn
            ? "Mode ON: santri lain masih boleh mencoba setelah jawaban salah."
            : "Mode OFF: soal langsung gugur setelah satu penilaian."
        }
      </p>
    </div>

    <div class="game-extra-actions">
      <button type="button" class="quiz-outline-btn" id="showClue">
        ✧ Minta Clue
      </button>

      <button type="button" class="quiz-outline-btn" id="showCorrectAnswer">
        Lihat Jawaban
      </button>

      <button type="button" class="quiz-outline-btn" id="backBoard">
        ▦ Papan Soal
      </button>

      <button type="button" class="quiz-outline-btn" id="toggleGameSound">
        ♫ Suara Aktif
      </button>
    </div>
  `);

  $("#presentationMain").classList.add("game-question-main");

  if (gameState.solved[key]) {
    showAnswer("Soal sudah dijawab dengan benar.");
  } else if (gameState.closed[key]) {
    showAnswer("Soal sudah ditutup.");
  }

  $("#toggleQuestionMode").addEventListener("click", () => {
    if (locked) {
      showClosedWarning();
      return;
    }

    gameState.rules[key] = !getGameRule();
    renderPresentation();
  });

  $("#markCorrect").addEventListener("click", () => assessStudent(true));
  $("#markWrong").addEventListener("click", () => assessStudent(false));
  $("#showCorrectAnswer").addEventListener("click", revealAnswer);
  $("#backBoard").addEventListener("click", renderBoard);
  $("#showClue").addEventListener("click", showClue);

  $("#toggleGameSound").addEventListener("click", e => {
    const muted = e.currentTarget.dataset.muted === "true";
    e.currentTarget.dataset.muted = String(!muted);
    e.currentTarget.textContent = muted ? "♫ Suara Aktif" : "🔇 Suara Mati";
  });

  $("#previousQuestion").disabled = currentQuestionIndex === 0;
  $("#nextQuestion").textContent =
    currentQuestionIndex === total - 1
      ? "Selesaikan sesi ✓"
      : "Selanjutnya →";
}

function showClosedWarning() {
  const screen = $("#presentationScreen");

  // Jangan membuat peringatan bertumpuk
  if ($("#closedQuestionWarning")) return;

  const warning = document.createElement("div");
  warning.id = "closedQuestionWarning";
  warning.className = "closed-question-overlay";

  warning.innerHTML = `
    <div class="closed-question-card">
      <div class="closed-question-icon">🔒</div>

      <span class="closed-question-label">STATUS PERTANYAAN</span>

      <h2>Soal Ini Sudah Gugur!</h2>

      <p>
        Pertanyaan ini sudah selesai atau ditutup oleh guru.
        Penilaian tidak bisa dilakukan lagi.
      </p>

      <button type="button" id="closeQuestionWarning">
        Mengerti
      </button>
    </div>
  `;

  screen.appendChild(warning);

  $("#closeQuestionWarning").addEventListener("click", () => {
    warning.remove();
  });
}
function assessStudent(correct) {
  const item = currentItem();
  const key = questionKey();

  if (gameState.solved[key] || gameState.closed[key]) {
    showClosedWarning();
    return;
  }

  const studentId = $("#gameStudent").value;

  if (!studentId) {
    toast("Pilih santri terlebih dahulu.", "error");
    return;
  }

  const attempts = questionAttempts();

  if (attempts.some(a => a.studentId === studentId)) {
    toast("Santri ini sudah mencoba soal tersebut.", "error");
    return;
  }

  const students = getStudents();
  const student = students.find(s => s.id === studentId);

  if (!student) {
    toast("Data santri tidak ditemukan.", "error");
    return;
  }

  const points = getPointValues();
  const amount = correct ? points.correct : -points.wrong;

  student.points = Number(student.points || 0) + amount;
  saveStudents(students);

  if (!gameState.attempts[key]) {
    gameState.attempts[key] = [];
  }

  gameState.attempts[key].push({
    studentId,
    correct,
    points: amount
  });

  if (correct) {
    gameState.solved[key] = true;
    sound("correct");

    renderPresentation();
    showAnswer(
      "✓ " + student.name +
      " menjawab dengan benar. +" +
      points.correct + " poin."
    );

    toast("Jawaban benar! Soal selesai.");
    return;
  }

  sound("wrong");

  if (!getGameRule()) {
    gameState.closed[key] = true;

    renderPresentation();
    showAnswer("Soal gugur setelah satu penilaian.");

    toast("Jawaban salah. Soal sudah gugur.", "error");
  } else {
    renderPresentation();

    toast(
      "Jawaban salah. " + points.wrong +
      " poin dikurangi. Santri lain boleh mencoba.",
      "error"
    );
  }
}

function showAnswer(message) {
  const item = currentItem();
  const answer = item.type === "short"
    ? "Periksa jawaban secara langsung bersama guru."
    : item.options[item.correct];

  $("#presentationAnswer").innerHTML = `
    <div class="game-answer-box">
      <strong>${esc(message || "Jawaban benar: " + answer)}</strong>
      <p>Jawaban: ${esc(answer)}</p>
      ${item.explanation ? `<small>${esc(item.explanation)}</small>` : ""}
    </div>
  `;
}

function revealAnswer() {
  const key = questionKey();

  if (gameState.solved[key] || gameState.closed[key]) {
    showClosedWarning();
    return;
  }

  gameState.closed[key] = true;

  sound("reveal");
  renderPresentation();
  showAnswer("Guru menampilkan jawaban. Soal sudah gugur.");

  toast("Jawaban berhasil ditampilkan.");
}


function showClue() {
  const questionId = questionKey();

  if (gameState.solved[questionId] || gameState.closed[questionId]) {
    showClosedWarning();
    return;
  }

  const item = currentItem();

  if (!item.clue) {
    toast("Soal ini belum memiliki clue.", "error");
    return;
  }

  const studentId = $("#gameStudent").value;

  if (!studentId) {
    toast("Pilih santri terlebih dahulu untuk meminta clue.", "error");
    return;
  }

  const storageKey = "ngaji-quest-clue-demo-v1";
  const today = new Date().toLocaleDateString("en-CA");

  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {}

  const used = saved[studentId]?.date === today
    ? Number(saved[studentId].used || 0)
    : 0;

  if (used >= 3) {
    toast("Jatah clue santri ini sudah habis hari ini.", "error");
    return;
  }

  saved[studentId] = {
    date: today,
    used: used + 1
  };

  localStorage.setItem(storageKey, JSON.stringify(saved));

  $("#presentationClue").textContent =
    "✧ Petunjuk: " + item.clue + " (" + (used + 1) + "/3)";
}


function nextQuestion() {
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

function finishPresentation() {
  if (!currentPresentation) return;

  const q = currentPresentation.quiz;

  history.unshift({
    title:q.title,
    date:new Intl.DateTimeFormat("id-ID", {
      day:"numeric",month:"long",year:"numeric"
    }).format(new Date()),
    participants:getStudents().length,
    status:"Selesai"
  });

  history = history.slice(0,8);

  $("#presentationScreen").classList.remove("active");
  currentPresentation = null;
  gameState = {attempts:{},solved:{},closed:{},currentStudent:""};

  renderHistory();
  toast("Pertemuan selesai.");
}

function setupPresentationDisplay() {
  const screen = $("#presentationScreen");
  const ratioSelect = $("#presentationRatio");
  const fullscreenButton = $("#presentationFullscreen");

  ratioSelect.addEventListener("change", () => {
    screen.classList.remove("ratio-16-9", "ratio-4-3");
    screen.classList.add("ratio-" + ratioSelect.value);
  });

  fullscreenButton.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await screen.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      toast("Mode layar penuh tidak didukung browser ini.", "error");
    }
  });

  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement
      ? "⛶ Keluar Fullscreen"
      : "⛶ Layar Penuh";
  });
}

  function bind(){
    setupPresentationDisplay();
    $("#createQuizTop").addEventListener("click",()=>openQuizForm());
    $("#createQuizLibrary").addEventListener("click",()=>openQuizForm());
    $("#quizForm").addEventListener("submit",saveQuiz);
    $("#quizSearch").addEventListener("input",render);
    $("#quizCategoryFilter").addEventListener("change",render);
    $("#quizCardList").addEventListener("click",e=>{
      const card=e.target.closest("[data-quiz]");if(!card)return;
      selectedId=card.dataset.quiz;render();
    });
    $("#editQuizButton").addEventListener("click",editSelected);
    $("#manageQuestionsButton").addEventListener("click",manageQuestions);
    $("#addQuestionQuick").addEventListener("click",()=>openQuestionForm());
    $("#questionTypeInput").addEventListener("change",()=>optionsMarkup($("#questionTypeInput").value));
    $("#questionForm").addEventListener("submit",saveQuestion);
    $("#startQuizButton").addEventListener("click",setupSession);
    $("#sessionSetupForm").addEventListener("submit",startPresentation);
    $("#revealAnswer").addEventListener("click",revealAnswer);
    $("#nextQuestion").addEventListener("click",nextQuestion);
    $("#previousQuestion").addEventListener("click",previousQuestion);
    $("#exitPresentation").addEventListener("click",()=>{
      if(confirm("Keluar dari mode presentasi?")){$("#presentationScreen").classList.remove("active");currentPresentation=null;}
    });

    $("#quizMoreButton").addEventListener("click",()=>{
      const q=selected();if(!q)return;
      const action=prompt("Pilihan kuis:\n1. Edit informasi\n2. Hapus kuis");
      if(action==="1")editSelected();
      if(action==="2")deleteSelected();
    });

    document.querySelectorAll("[data-close-modal]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.closeModal)));
    document.querySelectorAll(".quiz-modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id);}));

    $("#quizMenuToggle").addEventListener("click",()=>{$("#quizSidebar").classList.add("open");$("#quizMobileOverlay").classList.add("show");});
    $("#quizMobileOverlay").addEventListener("click",()=>{$("#quizSidebar").classList.remove("open");$("#quizMobileOverlay").classList.remove("show");});

    $("#quizAccountButton").addEventListener("click",()=>$("#quizAccountMenu").classList.toggle("open"));
    $("#quizMobileAccount").addEventListener("click",()=>$("#quizAccountMenu").classList.toggle("open"));
    document.addEventListener("click",e=>{
      if(!e.target.closest("#quizAccountMenu")&&!e.target.closest("#quizAccountButton")&&!e.target.closest("#quizMobileAccount"))$("#quizAccountMenu").classList.remove("open");
    });

    $("#quizHelp").addEventListener("click",()=>toast("Pilih kuis, kelola pertanyaan, lalu tekan Mulai Pertemuan."));
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"){
        document.querySelectorAll(".quiz-modal-backdrop.open").forEach(m=>closeModal(m.id));
        $("#quizSidebar").classList.remove("open");$("#quizMobileOverlay").classList.remove("show");
      }
      if($("#presentationScreen").classList.contains("active")){
        if(e.key==="ArrowRight")nextQuestion();
        if(e.key==="ArrowLeft")previousQuestion();
      }
    });

    const client=window.supabaseClient;
    if(client){
      client.auth.getUser().then(({data})=>{
        const user=data?.user;
        const email=user?.email||"Akun aktif";
        const name=user?.user_metadata?.full_name||user?.user_metadata?.name||"Guru Ngaji";
        $("#quizUserEmail").textContent=email;$("#quizMenuEmail").textContent=email;
        $("#quizAccountButton").textContent=(name[0]||"G").toUpperCase();
      });
    }
    $("#quizDate").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
    $("#quizYear").textContent=new Date().getFullYear();
  }

  document.addEventListener("DOMContentLoaded",()=>{bind();render();});
})();
