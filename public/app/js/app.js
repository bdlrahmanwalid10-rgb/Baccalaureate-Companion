/* ===== رفيق البكالوريا — app v2 ===== */
(function () {
  "use strict";

  /* مفتاح الأسبوع — نفس الدالة المشتركة اللي الموديول بيستخدمها (window.RAFIQ_WEEK) */
  var weekKey = window.RAFIQ_WEEK.weekKey;

  /* رقم واتساب طلبات الشهادات متعرّف فوق في أول الملف — سطر CERT_WHATSAPP */
  var CERT_WHATSAPP = String(window.CERT_WHATSAPP || "").replace(/[^\d]/g, "");

  var CONTENT = window.__CONTENT__ || {};
  var LS = "rafiq.bacalorya.v1";
  var ROUTES = ["home", "plan", "teachers", "cards", "study", "exams", "team", "leaderboard", "lectures", "lecture", "summaries", "questions", "mistakes", "certificate", "profile", "admin"];
  var SESSION_GOAL = 25 * 60; // 25 دقيقة
  var PASS_POINTS = 50;

  /* ---------- state ---------- */
  var DEFAULT = {
    theme: "dark", points: 0, minutes: 0, sessions: 0,
    exams: {}, done: {}, timerSecs: 0,
    mistakes: [], scores: {}, task: null, doneWeek: null
  };

  var S = load();

  function load() {
    var out = {};
    for (var k in DEFAULT) out[k] = DEFAULT[k];
    try {
      var raw = localStorage.getItem(LS);
      if (raw) {
        var d = JSON.parse(raw);
        for (var k2 in DEFAULT) if (d[k2] !== undefined && d[k2] !== null) out[k2] = d[k2];
      }
    } catch (e) {}
    return out;
  }

  function save() {
    try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
  }

  /* ---------- المسار والمواد (بييجوا من الحساب) ---------- */
  var TRACK_KEY = "rafiq.track.v1";
  var TRACK = null;
  try { var rawTrack = localStorage.getItem(TRACK_KEY); if (rawTrack) TRACK = JSON.parse(rawTrack); } catch (e) { TRACK = null; }

  function trackSubjects() {
    return (TRACK && TRACK.subjects && TRACK.subjects.length) ? TRACK.subjects : null;
  }
  function subjAllowed(id) {
    var t = trackSubjects();
    if (!t || !id) return true;
    return t.indexOf(id) !== -1;
  }
  function subjectsList() {
    return (CONTENT.subjects || []).filter(function (s) { return subjAllowed(s.id); });
  }
  /* ---------- المحتوى الجاي من لوحة التحكم (Firestore) ---------- */
  var BASE_CONTENT = null;
  function applyRemoteContent() {
    if (!BASE_CONTENT) return;
    CONTENT.lectures = BASE_CONTENT.lectures.slice();
    CONTENT.summaries = BASE_CONTENT.summaries.slice();
    CONTENT.files = BASE_CONTENT.files.slice();
    CONTENT.exams = BASE_CONTENT.exams.slice();
    CONTENT.questions = BASE_CONTENT.questions.slice();
    CONTENT.teachers = (BASE_CONTENT.teachers || []).slice();
    CONTENT.cards = (BASE_CONTENT.cards || []).slice();
    CONTENT.reviews = (BASE_CONTENT.reviews || []).slice();
    var raw = null;
    try { raw = localStorage.getItem("rafiq.content.v1"); } catch (e) {}
    if (!raw) return;
    var d = null;
    try { d = JSON.parse(raw); } catch (e) { return; }
    ["lectures", "summaries", "files", "exams", "questions", "teachers", "cards", "reviews"].forEach(function (k) {
      if (d && d[k] && d[k].length) CONTENT[k] = CONTENT[k].concat(d[k]);
    });
  }

  function setTrackCache(t) {
    TRACK = t || null;
    try {
      if (t) localStorage.setItem(TRACK_KEY, JSON.stringify(t));
      else localStorage.removeItem(TRACK_KEY);
    } catch (e) {}
  }

  /* ---------- icons ---------- */
  var ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    lectures: '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10v16H5.5A2.5 2.5 0 0 1 3 17.5z"/><path d="M21 6.5A2.5 2.5 0 0 0 18.5 4H14v16h4.5A2.5 2.5 0 0 0 21 17.5z"/>',
    files: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    questions: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.1 1-1.1 1.9"/><path d="M12 17h.01"/>',
    certificate: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.2 7 21l5-2.4L17 21l-1.5-7.8"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/><path d="M19 6l1.5-1.5"/>',
    exam: '<path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l1.8 2.2h8A2.5 2.5 0 0 1 21 9.7v7.8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    whatsapp: '<path d="M20.6 11.6a8.6 8.6 0 0 1-12.8 7.5L3.4 20.6l1.6-4.3a8.6 8.6 0 1 1 15.6-4.7z"/><path d="M9.2 9.9c.2-.4.4-.4.6-.4h.4c.2 0 .3 0 .5.4l.5 1.1c.1.2 0 .3 0 .4l-.3.4c-.1.2-.1.3 0 .4.4.6.9 1 1.5 1.3.2.1.3.1.4 0l.4-.5c.1-.1.3-.2.4-.1l1.1.5c.2.1.3.2.3.3 0 .2 0 .6-.2.9-.3.4-.8.6-1.4.6-.7 0-1.6-.3-2.5-1-1-.8-1.6-1.7-1.9-2.4-.3-.7-.3-1.2-.1-1.6z"/>',
    trophy: '<path d="M8 4h8v3.2a4 4 0 0 1-8 0z"/><path d="M8 5.6H5.4a2.6 2.6 0 0 0 2.6 4.2"/><path d="M16 5.6h2.6a2.6 2.6 0 0 1-2.6 4.2"/><path d="M12 11.4v3.6"/><path d="M9.6 20h4.8"/><path d="M10 15h4l.7 5H9.3z"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0"/><path d="M16.5 5.4a3.2 3.2 0 0 1 0 5.2"/><path d="M18 14.2a6 6 0 0 1 3 5.3"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6.5A2.5 2.5 0 0 0 4 5.5v6A2.5 2.5 0 0 0 6.5 14"/>',
    trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3"/><path d="M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 12v5"/><path d="M9 21h6"/><path d="M10 17h4l.5 4h-5z"/>'
  };

  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  function fillIcons(root) {
    var nodes = (root || document).querySelectorAll("[data-icon]");
    for (var i = 0; i < nodes.length; i++) nodes[i].innerHTML = svg(nodes[i].getAttribute("data-icon"));
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function norm(s) {
    return String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^\w\u0600-\u06FF\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    try {
      return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) { return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear(); }
  }

  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function subjectName(id) {
    var list = CONTENT.subjects || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return id || "";
  }

  function bySubject(list, sid) {
    if (sid === "all") return list.filter(function (it) { return subjAllowed(it.subject); });
    return list.filter(function (it) { return it.subject === sid; });
  }

  function levelOf(points) { return Math.floor(points / 100) + 1; }

  var toastId = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    if (toastId) clearTimeout(toastId);
    toastId = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    S.theme = t;
    document.documentElement.setAttribute("data-theme", t);
    var meta = document.getElementById("theme-color");
    if (meta) meta.setAttribute("content", t === "light" ? "#f7f3e8" : "#0a0a0b");
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.innerHTML = svg(t === "dark" ? "sun" : "moon");
      btn.setAttribute("aria-label", t === "dark" ? "الوضع النهاري" : "الوضع الليلي");
      btn.setAttribute("title", t === "dark" ? "الوضع النهاري" : "الوضع الليلي");
    }
    save();
  }

  /* ---------- router ---------- */
  var current = "home";

  function route() {
    var h = (location.hash || "").replace("#", "");
    var view = ROUTES.indexOf(h) === -1 ? "home" : h;
    current = view;
    ROUTES.forEach(function (r) {
      var el = document.getElementById("view-" + r);
      if (el) el.hidden = r !== view;
    });
    document.querySelectorAll("[data-route]").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-route") === view);
    });
    if (view === "study") { paintTimer(); paintTask(); }
    if (view === "cards") renderCards();
    if (view === "summaries") renderSummaries();
    if (view === "plan") renderPlan();
    if (view === "teachers") renderTeachers();
    if (view === "mistakes") renderMistakes();
    if (view === "lecture") renderLecture(); else stopMarkMove();
    if (view === "home") renderTodayPlan();
    if (view === "exams") examRoute();
    if (view === "profile") paintProfile();
    if (window.RAFIQ && typeof window.RAFIQ.onRoute === "function") window.RAFIQ.onRoute(view);
    window.scrollTo(0, 0);
  }

  /* ---------- home ---------- */
  function renderStats() {
    var box = document.getElementById("stats");
    var items = [
      [S.points, "نقطة"],
      [S.minutes, "دقيقة مذاكرة"],
      [S.sessions, "جلسة"]
    ];
    box.innerHTML = items.map(function (it) {
      return '<div class="stat"><b>' + it[0] + "</b><span>" + esc(it[1]) + "</span></div>";
    }).join("");
  }

  function renderLatest() {
    var all = [];
    (CONTENT.lectures || []).forEach(function (l) {
      all.push({ icon: "lectures", title: l.title, subject: l.subject, date: l.date || "", href: "#lectures" });
    });
    all.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    all = all.slice(0, 5);
    var box = document.getElementById("latest");
    if (!all.length) { box.innerHTML = '<div class="empty">لسه مفيش محتوى.</div>'; return; }
    box.innerHTML = all.map(function (it) {
      return '<a class="row" href="' + it.href + '">' +
        '<span class="row-ico">' + svg(it.icon) + "</span>" +
        '<span class="row-main"><b dir="auto">' + esc(it.title) + "</b><span>" + esc(subjectName(it.subject)) + "</span></span>" +
        '<span class="row-end">' + esc(it.date ? fmtDate(it.date) : "") + "</span></a>";
    }).join("");
  }

  /* ---------- study timer ---------- */
  var T = { secs: 0, running: false, id: null, bonus: false };

  function timerStart() {
    if (T.running) { timerPause(); return; }
    T.running = true;
    T.id = setInterval(tick, 1000);
    paintTimer();
    save();
  }

  function timerPause() {
    T.running = false;
    if (T.id) { clearInterval(T.id); T.id = null; }
    S.timerSecs = T.secs;
    save();
    paintTimer();
  }

  function timerReset() {
    if (T.id) { clearInterval(T.id); T.id = null; }
    T.running = false;
    T.secs = 0;
    T.bonus = false;
    S.timerSecs = 0;
    save();
    paintTimer();
    toast("اتقفلت الجلسة — الوقت اللي فات محفوظ في الإجمالي");
  }

  function tick() {
    T.secs++;
    if (T.secs % 60 === 0) {
      S.minutes++;
      S.points++;
      save();
      if (T.secs === SESSION_GOAL && !T.bonus) {
        T.bonus = true;
        S.sessions++;
        S.points += 10;
        save();
        toast("خلصت ٢٥ دقيقة مذاكرة — +10 نقاط 🎉");
      }
    }
    if (T.secs % 5 === 0) { S.timerSecs = T.secs; save(); }
    paintTimer();
    if (current === "home") renderStats();
  }

  function paintTimer() {
    var clock = document.getElementById("timer-clock");
    if (!clock) return;
    clock.textContent = mmss(T.secs);
    var st = document.getElementById("timer-state");
    st.textContent = T.running ? "العداد شغال — ركّز في اللي بين إيديك" :
      (T.secs > 0 ? "العداد واقف — كمّل من غير ما تبدأ من الأول" : "العداد واقف");

    var startBtn = document.getElementById("timer-start");
    startBtn.innerHTML = (T.running ? svg("timer") + " إيقاف مؤقت" : svg("play") + " ابدأ المذاكرة");
    startBtn.className = T.running ? "btn btn-ghost" : "btn btn-gold";

    var pct = Math.min(100, Math.round((T.secs / SESSION_GOAL) * 100));
    document.getElementById("timer-fill").style.width = pct + "%";
    document.getElementById("timer-left").textContent = T.secs >= SESSION_GOAL ?
      "خلصت الهدف ✓" : "فاضل " + mmss(SESSION_GOAL - T.secs);

    document.getElementById("st-points").textContent = S.points;
    document.getElementById("st-minutes").textContent = S.minutes;
    document.getElementById("st-sessions").textContent = S.sessions;

    var lv = levelOf(S.points), rest = 100 - (S.points % 100);
    document.getElementById("level-name").textContent = "المستوى " + lv;
    document.getElementById("level-next").textContent = "فاضل " + rest + " نقطة للمستوى " + (lv + 1);
    document.getElementById("level-fill").style.width = (S.points % 100) + "%";
  }

  function setupTimer() {
    document.getElementById("timer-start").addEventListener("click", timerStart);
    document.getElementById("timer-reset").addEventListener("click", timerReset);
    var rule = document.getElementById("points-rule");
    if (rule) rule.textContent = (CONTENT.ui && CONTENT.ui.pointsRule) || "";
    T.secs = S.timerSecs || 0;
    T.bonus = T.secs >= SESSION_GOAL;
    paintTimer();
  }

  /* ---------- exams ---------- */
  var EX = { run: null, id: null };

  function examList() {
    var l = (CONTENT.exams || []).slice();
    if (MOCKEX) l.unshift(MOCKEX);
    return l;
  }

  /* ---------- متوسط المواد + سجل الغلطات ---------- */
  var MIST_MAX = 60;

  function subjectAvg(sid) {
    var r = (S.scores || {})[sid];
    if (!r || !r.n) return null;
    return Math.round(r.s / r.n);
  }

  function recordScore(sid, pct) {
    if (!sid || pct == null || isNaN(pct)) return;
    if (!S.scores) S.scores = {};
    var r = S.scores[sid] || { s: 0, n: 0 };
    r.s += Math.max(0, Math.min(100, Math.round(pct)));
    r.n += 1;
    S.scores[sid] = r;
  }

  function recordMistake(m) {
    if (!m || !m.q) return;
    if (!S.mistakes) S.mistakes = [];
    m.at = m.at || Date.now();
    m.id = m.id || (m.at.toString(36) + Math.random().toString(36).slice(2, 6));
    if (!m.due) { m.due = m.at + 3 * 86400000; m.stage = 1; }
    S.mistakes.unshift(m);
    if (S.mistakes.length > MIST_MAX) S.mistakes.length = MIST_MAX;
  }

  function weakSubject() {
    var best = null;
    Object.keys(S.scores || {}).forEach(function (sid) {
      var r = S.scores[sid];
      if (!r || !r.n) return;
      var avg = Math.round(r.s / r.n);
      if (!best || avg < best.avg) best = { id: sid, avg: avg, n: r.n };
    });
    return best;
  }

  function commitResults() {
    save();
    renderSumProgress();
    if (current === "mistakes") renderMistakes();
    if (window.RAFIQ && window.RAFIQ.onResults) window.RAFIQ.onResults();
  }

  function examRoute() {
    if (EX.run && !EX.run.done) { startExamClock(); renderRunner(); }
    else renderExamList();
  }

  function renderExamList() {
    var stage = document.getElementById("exam-stage");
    var chips = document.getElementById("exams-chips");
    var state = EX.filter || "all";
    if (chips) chips.parentNode.style.display = examList().length ? "" : "none";

    function draw() {
      var items = bySubject(examList(), state);
      if (!items.length) {
        stage.innerHTML = '<div class="empty">مفيش امتحانات لسه.<br><span class="small">أول ما تضيف امتحان من ملف المحتوى هيظهر هنا.</span></div>';
        return;
      }
      stage.innerHTML = '<div class="cards">' + items.map(function (ex) {
        var rec = S.exams[ex.id] || {};
        var best = rec.best != null ? '<span class="tag soft">أحسن نتيجة: ' + rec.best + "%</span>" : "";
        var passed = rec.passed ? '<span class="tag">نجحت ✓</span>' : "";
        return '<article class="card">' +
          '<div class="card-top"><span class="tag">' + esc(subjectName(ex.subject)) + "</span>" + passed + best + "</div>" +
          "<h3>" + esc(ex.title) + "</h3>" +
          "<p>" + ex.questions.length + " أسئلة · " + ex.duration + " دقيقة · النجاح من " + ex.pass + "%</p>" +
          '<div class="card-actions">' + ((ex.questions && ex.questions.length)
            ? '<button type="button" class="btn btn-gold" data-exam="' + esc(ex.id) + '">' + svg("exam") + " ابدأ الامتحان</button>"
            : '<span class="tag soft">مفيش أسئلة في الامتحان ده لسه</span>') + "</div>" +
          "</article>";
      }).join("") + "</div>";

      stage.querySelectorAll("[data-exam]").forEach(function (b) {
        b.addEventListener("click", function () { startExam(b.getAttribute("data-exam")); });
      });
    }

    function rebuild() {
      buildChips(chips, state, function (s) { state = s; EX.filter = s; rebuild(); });
      draw();
    }
    rebuild();
  }

  function startExam(id) {
    var ex = null;
    examList().forEach(function (e) { if (e.id === id) ex = e; });
    if (!ex || !ex.questions || !ex.questions.length) return;
    EX.run = {
      exam: ex, i: 0, answers: ex.questions.map(function () { return -1; }),
      endsAt: Date.now() + ex.duration * 60000, done: false
    };
    startExamClock();
    renderRunner();
  }

  function startExamClock() {
    if (EX.id) clearInterval(EX.id);
    EX.id = setInterval(function () {
      if (!EX.run || EX.run.done) { clearInterval(EX.id); EX.id = null; return; }
      var left = Math.round((EX.run.endsAt - Date.now()) / 1000);
      var el = document.getElementById("exam-clock");
      if (el) {
        el.textContent = "الوقت: " + mmss(left);
        el.classList.toggle("low", left <= 60);
      }
      if (left <= 0) submitExam();
    }, 500);
  }

  function renderRunner() {
    var stage = document.getElementById("exam-stage");
    var r = EX.run;
    if (!r) return;
    if (r.done) return;
    var q = r.exam.questions[r.i];
    var left = Math.max(0, Math.round((r.endsAt - Date.now()) / 1000));
    var pct = Math.round((r.i / r.exam.questions.length) * 100);

    var opts = q.options.map(function (o, idx) {
      var cls = "opt" + (r.answers[r.i] === idx ? " picked" : "");
      return '<button type="button" class="' + cls + '" data-opt="' + idx + '">' +
        '<span class="opt-key">' + "أبجد"[idx] + '</span><span dir="auto">' + esc(o) + "</span></button>";
    }).join("");

    stage.innerHTML =
      '<div class="exam-run">' +
        '<div class="exam-top">' +
          '<span class="exam-title">' + esc(r.exam.title) + "</span>" +
          '<span class="exam-clock' + (left <= 60 ? " low" : "") + '" id="exam-clock">الوقت: ' + mmss(left) + "</span>" +
        "</div>" +
        '<div class="bar" style="margin-bottom:12px"><i style="width:' + pct + '%"></i></div>' +
        '<div class="exam-progress">سؤال ' + (r.i + 1) + " من " + r.exam.questions.length + "</div>" +
        '<p class="exam-q" dir="auto">' + esc(q.q) + "</p>" +
        '<div class="opts">' + opts + "</div>" +
        '<div class="quiz-foot">' +
          '<button type="button" class="btn btn-ghost" id="ex-prev"' + (r.i === 0 ? " disabled" : "") + ">السابق</button>" +
          '<div style="display:flex;gap:8px">' +
            '<button type="button" class="btn btn-ghost" id="ex-submit">سلّم الامتحان</button>' +
            '<button type="button" class="btn btn-gold" id="ex-next">' +
              (r.i === r.exam.questions.length - 1 ? "آخر سؤال" : "التالي") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";

    stage.querySelectorAll("[data-opt]").forEach(function (b) {
      b.addEventListener("click", function () {
        r.answers[r.i] = parseInt(b.getAttribute("data-opt"), 10);
        renderRunner();
      });
    });
    var prev = document.getElementById("ex-prev");
    if (prev) prev.addEventListener("click", function () { if (r.i > 0) { r.i--; renderRunner(); } });
    document.getElementById("ex-next").addEventListener("click", function () {
      if (r.i < r.exam.questions.length - 1) { r.i++; renderRunner(); }
      else submitExam();
    });
    document.getElementById("ex-submit").addEventListener("click", function () {
      if (window.confirm("تسلّم الامتحان دلوقتي؟")) submitExam();
    });
  }

  function submitExam() {
    var r = EX.run;
    if (!r || r.done) return;
    r.done = true;
    if (EX.id) { clearInterval(EX.id); EX.id = null; }

    var correct = 0;
    r.exam.questions.forEach(function (q, i) { if (r.answers[i] === q.answer) correct++; });
    var total = r.exam.questions.length;
    var score = Math.round((correct / total) * 100);
    var passed = score >= r.exam.pass;

    recordScore(r.exam.subject, score);
    r.exam.questions.forEach(function (q, i) {
      if (r.answers[i] === q.answer) return;
      recordMistake({
        q: q.q, subj: r.exam.subject, src: r.exam.title, examId: r.exam.id,
        mine: (r.answers[i] >= 0 && q.options[r.answers[i]] != null) ? q.options[r.answers[i]] : "ماسيبتش إجابة",
        right: q.options[q.answer] || ""
      });
    });
    commitResults();

    var rec = S.exams[r.exam.id] || { best: 0, passed: false };
    var firstPass = passed && !rec.passed;
    rec.best = Math.max(rec.best || 0, score);
    rec.passed = rec.passed || passed;
    S.exams[r.exam.id] = rec;
    if (firstPass) S.points += PASS_POINTS;
    save();
    renderStats();
    paintProfile();
    if (window.RAFIQ && window.RAFIQ.onExamResult) window.RAFIQ.onExamResult(r.exam.id, S.exams[r.exam.id]);

    var stage = document.getElementById("exam-stage");
    stage.innerHTML =
      '<div class="exam-run">' +
        '<div class="result">' +
          '<div class="big' + (passed ? "" : " fail") + '">' + score + "%</div>" +
          '<div class="verdict">' + (passed ? "نجحت ✓" : "لسه محتاج تحاول تاني") + "</div>" +
          '<div class="sub">' + correct + " صح من " + total + " · النجاح من " + r.exam.pass + "%" +
            (firstPass ? " · +" + PASS_POINTS + " نقطة" : (passed ? " · النقاط بتتحسب أول نجاح بس" : "")) + "</div>" +
        "</div>" +
        '<div class="result-actions">' +
          (passed ? '<a class="btn btn-gold" href="' +
            esc(certRequestURL("نجحت في " + r.exam.title + " بنتيجة " + score + "%، وعايز أطلب شهادة تقدير.")) +
            '" target="_blank" rel="noopener">' + svg("certificate") + " اطلب شهادة</a>" : "") +
          '<button type="button" class="btn btn-ghost" id="ex-again">حل تاني</button>' +
          '<button type="button" class="btn btn-ghost" id="ex-back">كل الامتحانات</button>' +
        "</div>" +
        (passed ? "" : '<p class="rule" style="text-align:center">راجع الأسئلة والملفات وحاول تاني — مفيش حاجة اتضاعت.</p>') +
        '<h2 class="step-label" style="font-size:15px">تصحيح الأسئلة</h2>' +
        '<div class="review">' + r.exam.questions.map(function (q, i) {
          var ok = r.answers[i] === q.answer;
          var mine = r.answers[i] >= 0 && q.options[r.answers[i]] != null ? q.options[r.answers[i]] : "ماسيبتش إجابة";
          return '<div class="rev-row' + (ok ? " ok" : " bad") + '">' +
            '<span class="rev-mark">' + (ok ? "✓" : "✗") + '</span>' +
            '<div class="rev-body">' +
              '<b dir="auto">' + esc(q.q) + '</b>' +
              '<span>إجابتك: ' + esc(mine) + '</span>' +
              (ok ? "" : '<span>الصح: ' + esc(q.options[q.answer]) + '</span>') +
              (q.explain ? '<button type="button" class="btn btn-ghost rev-explain" data-explain="x' + i + '">اشرحلي</button>' +
                '<div class="rev-exp" id="exp-x' + i + '" hidden><em dir="auto">' + esc(q.explain) + '</em></div>' : "") +
            '</div></div>';
        }).join("") + "</div>" +
      "</div>";

    document.getElementById("ex-again").addEventListener("click", function () { startExam(r.exam.id); });
    document.getElementById("ex-back").addEventListener("click", function () { EX.run = null; renderExamList(); });
  }

  /* ---------- chips + cards ---------- */
  function buildChips(container, currentVal, onPick) {
    if (!container) return;
    var chips = [{ id: "all", name: "الكل" }].concat(subjectsList());
    container.innerHTML = chips.map(function (c) {
      return '<button type="button" class="chip' + (c.id === currentVal ? " active" : "") +
        '" data-subject="' + esc(c.id) + '">' + esc(c.name) + "</button>";
    }).join("");
    container.querySelectorAll(".chip").forEach(function (b) {
      b.addEventListener("click", function () { onPick(b.getAttribute("data-subject")); });
    });
  }

  /* ---------- فولدرات الملفات (عرض الطالب) ---------- */
  var FOLD = {};

  function foldKey(name) { return "f:" + name; }

  function fileCountText(n) {
    if (n === 1) return "ملف واحد";
    if (n === 2) return "ملفين";
    if (n >= 3 && n <= 10) return n + " ملفات";
    return n + " ملف";
  }

  function foldSection(key, items, label, openByDefault) {
    var stored = FOLD[foldKey(key)];
    var open = stored === undefined ? !!openByDefault : !!stored;
    return '<section class="fold' + (open ? " open" : "") + '">' +
      '<button type="button" class="fold-head" data-fold="' + esc(key) + '" aria-expanded="' + (open ? "true" : "false") + '">' +
        '<span class="fold-ico">' + svg("folder") + "</span>" +
        '<b dir="auto">' + esc(label) + "</b>" +
        '<span class="fold-count">' + fileCountText(items.length) + "</span>" +
        '<span class="fold-arrow" aria-hidden="true">' + svg("chevron") + "</span>" +
      "</button>" +
      '<div class="fold-body"' + (open ? "" : " hidden") + ">" +
        items.map(function (it) { return cardHTML(it, { type: it.type }); }).join("") +
      "</div></section>";
  }

  function folderGroupsHTML(items) {
    var groups = {}, order = [], plain = [];
    items.forEach(function (it) {
      var f = String(it.folder || "").trim();
      if (!f) { plain.push(it); return; }
      if (!groups[f]) { groups[f] = []; order.push(f); }
      groups[f].push(it);
    });
    if (!order.length) return items.map(function (it) { return cardHTML(it, { type: it.type }); }).join("");
    order.sort(function (a, b) { return a.localeCompare(b, "ar"); });
    var single = (order.length === 1 && !plain.length);
    var h = "";
    if (plain.length) h += foldSection("", plain, "من غير فولدر", single && !order.length);
    order.forEach(function (f) { h += foldSection(f, groups[f], f, single); });
    return h;
  }

  function bindFolders(root) {
    (root || document).querySelectorAll("[data-fold]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = foldKey(b.getAttribute("data-fold"));
        FOLD[k] = !FOLD[k];
        var sec = b.closest(".fold");
        var body = sec && sec.querySelector(".fold-body");
        if (sec) sec.classList.toggle("open", FOLD[k]);
        if (body) body.hidden = !FOLD[k];
        b.setAttribute("aria-expanded", FOLD[k] ? "true" : "false");
      });
    });
  }

  function cardHTML(item, opts) {
    var hasFile = !!item.file;
    var demo = item.demo ? '<span class="tag soft">نموذج</span>' : "";
    var actions;
    if (item.video) {
      actions = '<div class="card-actions">' +
          '<button type="button" class="btn btn-gold" data-video-open="' + esc(item.id || "") + '">' + svg("play") + " شوف الفيديو</button>" +
          (hasFile ? '<a class="btn btn-ghost" href="' + esc(item.file) + '" target="_blank" rel="noopener">' + svg("download") + " ملف الـPDF</a>" : "") +
        "</div>";
    } else {
      actions = hasFile
        ? '<div class="card-actions">' +
            '<button type="button" class="btn btn-gold" data-pdf="' + esc(item.file) + '" data-pdf-title="' + esc(item.title || "") + '">' + svg("play") + " افتح الملف</button>" +
            '<a class="btn btn-ghost" href="' + esc(dlUrl(item.file)) + '" target="_blank" rel="noopener">' + svg("download") + " تحميل</a>" +
          "</div>"
        : '<div class="card-actions"><span class="tag soft">الملف هيتضاف قريب</span></div>';
    }
    return '<article class="card">' +
      '<div class="card-top"><span class="tag">' + esc(subjectName(item.subject)) + "</span>" +
        (opts && opts.type ? '<span class="tag soft">' + esc(opts.type) + "</span>" : "") + demo + "</div>" +
      '<h3 dir="auto">' + esc(item.title) + "</h3>" +
      (item.desc ? '<p dir="auto">' + esc(item.desc) + "</p>" : "") +
      actions +
      '<div class="card-meta">' + esc(item.date ? fmtDate(item.date) : "") + "</div>" +
      "</article>";
  }

  var LISTS = {};

  function setupList(opts) {
    var state = { subject: "all", q: "" };
    var list = document.getElementById(opts.listId);
    if (!list) return;
    var chips = document.getElementById(opts.chipsId);
    var input = opts.searchId ? document.getElementById(opts.searchId) : null;

    function draw() {
      var items = bySubject(opts.items(), state.subject);
      if (state.q) {
        var q = norm(state.q);
        items = items.filter(function (it) {
          return norm(it.title + " " + (it.desc || "") + " " + (it.type || "") + " " + (it.folder || "") + " " + subjectName(it.subject)).indexOf(q) !== -1;
        });
      }
      if (!items.length) { list.innerHTML = '<div class="empty">' + opts.emptyText + "</div>"; return; }
      if (opts.folders && !state.q) {
        list.innerHTML = folderGroupsHTML(items);
        bindFolders(list);
        return;
      }
      list.innerHTML = items.map(function (it) { return cardHTML(it, { type: it.type }); }).join("");
    }

    function rebuild() {
      buildChips(chips, state.subject, function (s) { state.subject = s; rebuild(); });
      draw();
    }
    rebuild();
    if (input) input.addEventListener("input", function () { state.q = input.value; draw(); });
    LISTS[opts.listId] = { setSubject: function (sid) { state.subject = sid; rebuild(); }, rebuild: rebuild };
  }

  /* ---------- subjects on the home page ---------- */
  function focusSubject(listId, sid) {
    var c = LISTS[listId];
    if (c) c.setSubject(sid);
    location.hash = "#summaries";
  }

  function setupHomeSubjects() {
    var box = document.getElementById("home-subjects");
    if (!box) return;
    box.innerHTML = subjectsList().map(function (s) {
      return '<button type="button" class="chip" data-home-subject="' + esc(s.id) + '">' + esc(s.name) + "</button>";
    }).join("");
    box.querySelectorAll("[data-home-subject]").forEach(function (b) {
      b.addEventListener("click", function () { focusSubject("lectures-list", b.getAttribute("data-home-subject")); });
    });
    var all = document.getElementById("home-all-lectures");
    if (all) all.addEventListener("click", function () { focusSubject("lectures-list", "all"); });
  }

  /* ---------- quiz ---------- */
  function setupQuiz() {
    var box = document.getElementById("quiz");
    var chips = document.getElementById("questions-chips");
    var st = { subject: "all", order: [], i: 0, score: 0, picked: -1, done: false, ans: [] };

    function reset() {
      var chipsBox = chips && chips.parentNode;
      if (chipsBox) chipsBox.style.display = (CONTENT.questions || []).length ? "" : "none";
      st.order = bySubject(CONTENT.questions || [], st.subject);
      st.i = 0; st.score = 0; st.picked = -1; st.done = false; st.ans = [];
      draw();
    }

    function finish() {
      var by = {};
      st.ans.forEach(function (a) {
        if (!a.subj) return;
        var b = by[a.subj] || { ok: 0, n: 0 };
        b.n++; if (a.ok) b.ok++;
        by[a.subj] = b;
      });
      Object.keys(by).forEach(function (sid) {
        recordScore(sid, Math.round((by[sid].ok / by[sid].n) * 100));
      });
      commitResults();
      st.done = true;
      draw();
    }

    function draw() {
      if (!st.order.length) {
        box.innerHTML = '<div class="empty">مفيش أسئلة لسه.<br><span class="small">أول ما تضيف أسئلة من ملف المحتوى هتظهر هنا.</span></div>';
        return;
      }
      if (st.done) {
        var total = st.order.length;
        var msg = st.score === total ? "كامل! كل الأسئلة صح." :
          st.score >= total / 2 ? "تمام، كمّل مراجعة وارجع تاني." : "راجع الدرس وارجع تحل تاني.";
        box.innerHTML = '<div class="quiz-done"><b>' + st.score + " / " + total + "</b><p>" + esc(msg) + "</p>" +
          '<div class="quiz-foot" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="btn btn-gold" id="quiz-again">حل تاني</button>' +
          '<a class="btn btn-ghost" href="#exams">جرّب امتحان</a></div></div>';
        document.getElementById("quiz-again").addEventListener("click", reset);
        return;
      }
      var q = st.order[st.i], total2 = st.order.length;
      var pct = Math.round((st.i / total2) * 100);
      var opts = q.options.map(function (o, idx) {
        var cls = "opt";
        if (st.picked !== -1) {
          if (idx === q.answer) cls += " correct";
          else if (idx === st.picked) cls += " wrong";
        }
        return '<button type="button" class="' + cls + '" data-idx="' + idx + '"' + (st.picked !== -1 ? " disabled" : "") + ">" +
          '<span class="opt-key">' + "أبجد"[idx] + '</span><span dir="auto">' + esc(o) + "</span></button>";
      }).join("");

      box.innerHTML =
        '<div class="quiz-head"><span class="quiz-count">سؤال ' + (st.i + 1) + " من " + total2 +
          (q.subject ? " · " + esc(subjectName(q.subject)) : "") + "</span>" +
          '<span class="quiz-score">نتيجتك: ' + st.score + "</span></div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<p class="quiz-q" dir="auto">' + esc(q.q) + "</p>" +
        '<div class="opts">' + opts + "</div>" +
        (st.picked !== -1 && q.explain ? '<div class="explain" dir="auto">' + esc(q.explain) + "</div>" : "") +
        '<div class="quiz-foot">' +
          '<button type="button" class="btn btn-ghost" id="quiz-skip">تخطي</button>' +
          '<button type="button" class="btn btn-gold" id="quiz-next"' + (st.picked === -1 ? ' disabled style="opacity:.45"' : "") + ">" +
          (st.i + 1 === total2 ? "النتيجة" : "السؤال اللي بعده") + "</button></div>";

      box.querySelectorAll(".opt").forEach(function (b) {
        b.addEventListener("click", function () {
          if (st.picked !== -1) return;
          var idx = parseInt(b.getAttribute("data-idx"), 10);
          st.picked = idx;
          var ok = (idx === q.answer);
          if (ok) st.score++;
          st.ans.push({ subj: q.subject, ok: ok });
          if (!ok) recordMistake({
            q: q.q, subj: q.subject, src: "أسئلة ومراجعة",
            mine: q.options[idx] || "", right: q.options[q.answer] || ""
          });
          draw();
        });
      });
      document.getElementById("quiz-next").addEventListener("click", function () {
        if (st.picked === -1) return;
        if (st.i + 1 >= total2) { finish(); return; }
        st.i++; st.picked = -1; draw();
      });
      document.getElementById("quiz-skip").addEventListener("click", function () {
        if (st.i + 1 >= total2) { finish(); return; }
        st.i++; st.picked = -1; draw();
      });
    }

    function rebuild() {
      buildChips(chips, st.subject, function (s) { st.subject = s; rebuild(); });
      reset();
    }
    window.__QUIZ_REBUILD = rebuild;
    rebuild();
  }

  /* ---------- certificate request (بيتبعت على واتساب) ---------- */
  function certRequestURL(extra) {
    var msg = "السلام عليكم،\nأنا من منصة رفيق البكالوريا وعايز أطلب شهادة تقدير.";
    if (extra) msg += "\n" + extra;
    if (location.protocol === "http:" || location.protocol === "https:") {
      msg += "\nرابط المنصة: " + location.href.split("#")[0];
    }
    var enc = "?text=" + encodeURIComponent(msg);
    return CERT_WHATSAPP ? "https://wa.me/" + CERT_WHATSAPP + enc : "https://wa.me/" + enc;
  }

  function setupCertificateRequest() {
    ["cert-request", "pf-cert"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute("href", certRequestURL(""));
    });
  }

  /* ---------- profile ---------- */
  function paintProfile() {
    var lv = levelOf(S.points), rest = 100 - (S.points % 100);
    var av = document.getElementById("pf-avatar");
    if (av) av.textContent = lv;
    var line = document.getElementById("pf-level-line");
    if (line) line.textContent = "المستوى " + lv;
    var sub = document.getElementById("pf-level-sub");
    if (sub) sub.textContent = "فاضل " + rest + " نقطة للمستوى " + (lv + 1);
    document.getElementById("pf-points").textContent = S.points;
    document.getElementById("pf-minutes").textContent = S.minutes;
    document.getElementById("pf-sessions").textContent = S.sessions;
    var passes = 0;
    for (var k in S.exams) if (S.exams[k] && S.exams[k].passed) passes++;
    document.getElementById("pf-passes").textContent = passes;
    var note = document.getElementById("storage-note");
    if (note) note.textContent = (CONTENT.ui && CONTENT.ui.storageNote) || "";
  }

  function setupProfile() {
    document.getElementById("pf-reset").addEventListener("click", function () {
      if (!window.confirm("هتمسح النقاط والوقت من الجهاز. متأكد؟")) return;
      if (T.id) { clearInterval(T.id); T.id = null; }
      try { localStorage.removeItem(LS); } catch (e) {}
      S = load();
      T.secs = 0; T.bonus = false; T.running = false;
      applyTheme(S.theme);
      renderStats(); paintTimer(); paintProfile();
      toast("اتمسحت البيانات");
    });
  }

  /* ---------- promo video (بيختفي لو promo.mp4 مش موجود) ---------- */
  function setupPromoVideo() {
    var block = document.getElementById("video-block");
    var v = document.getElementById("promo-video");
    if (!block || !v) return;
    var src = v.querySelector("source");
    function ok() { block.hidden = false; }
    function no() { block.hidden = true; }
    v.addEventListener("loadedmetadata", ok);
    v.addEventListener("loadeddata", ok);
    v.addEventListener("error", no);
    if (src) src.addEventListener("error", no);
    setTimeout(function () {
      if (v.readyState >= 1) ok();
      else if (v.networkState === 3 || v.error) no();
    }, 3000);
    try { v.load(); } catch (e) {}
  }

  /* ---------- bridge for the accounts/teams module ---------- */
  window.RAFIQ = {
    get: function () { return { points: S.points, minutes: S.minutes, sessions: S.sessions }; },
    mergePoints: function (p) {
      var v = Math.max(0, parseInt(p, 10) || 0);
      if (v > S.points) { S.points = v; save(); }
      renderStats(); paintTimer(); paintProfile();
      return S.points;
    },
    refresh: function () { renderStats(); paintTimer(); paintProfile(); },
    getDone: function () { return S.done || {}; },
    mergeDone: function (map) {
      Object.keys(map || {}).forEach(function (id) { if (map[id]) S.done[id] = 1; });
      save();
      renderSummaries(); renderTodayPlan();
    },
    reloadContent: function () {
      applyRemoteContent();
      renderLatest();
      renderTeachers();
      renderSummaries();
      renderTodayPlan();
      renderExamList();
      Object.keys(LISTS).forEach(function (k) { if (LISTS[k].rebuild) LISTS[k].rebuild(); });
      if (window.__QUIZ_REBUILD) window.__QUIZ_REBUILD();
    },
    getTrack: function () { return TRACK; },
    getExams: function () { return S.exams; },
    mergeExams: function (map) {
      Object.keys(map || {}).forEach(function (id) {
        var remote = map[id] || {}, loc = S.exams[id] || {};
        S.exams[id] = {
          best: Math.max(loc.best || 0, remote.best || 0),
          passed: !!(loc.passed || remote.passed)
        };
      });
      save();
      paintProfile();
    },
    getMistakes: function () { return S.mistakes || []; },
    mergeMistakes: function (arr) {
      var seen = {}, out = [];
      (S.mistakes || []).concat(arr || []).forEach(function (m) {
        if (!m || !m.q) return;
        var k = String(m.at || 0) + "|" + String(m.q).slice(0, 40);
        if (seen[k]) return;
        seen[k] = 1;
        out.push(m);
      });
      out.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      S.mistakes = out.slice(0, MIST_MAX);
      save();
      renderSumProgress();
      if (current === "mistakes") renderMistakes();
    },
    getScores: function () { return S.scores || {}; },
    mergeScores: function (map) {
      var changed = false;
      Object.keys(map || {}).forEach(function (sid) {
        var r = map[sid] || {}, l = (S.scores || {})[sid];
        if (!r || !r.n) return;
        if (!l || !l.n || r.n > l.n) { S.scores[sid] = { s: r.s || 0, n: r.n }; changed = true; }
      });
      if (changed) { save(); renderSummaries(); }
    },
    getWeekDone: function () {
      var d = S.doneWeek || {};
      return d.key === weekKey(new Date()) ? (d.n || 0) : 0;
    },
    getTeachers: function () { return TCH.sel || {}; },
    mergeTeachers: function (map) {
      if (!map || typeof map !== "object") return;
      Object.keys(map).forEach(function (k) {
        if (!map[k] || !map[k].tid) return;
        if (!TCH.sel[k]) TCH.sel[k] = { tid: map[k].tid, at: parseInt(map[k].at, 10) || 0 };
      });
      tchStore();
      renderTeachers();
      renderPlan();
      renderTodayPlan();
    },
    onTeachersChange: null,
    /* أساتذة الطالب نفسه */
    getMyTeachers: function () { return MT.list || []; },
    mergeMyTeachers: function (list, stamp) {
      if (!(list instanceof Array)) return;
      var remote = mtClean(list), rs = mtNum(stamp, 0);
      if (rs > (MT.stamp || 0) || (!MT.list.length && remote.length)) {
        MT.list = remote;
        MT.stamp = rs;
        mtWriteLocal();
        renderTeachers();
      } else if (MT.list.length && rs < (MT.stamp || 0) && window.RAFIQ.onMyTeachersChange) {
        window.RAFIQ.onMyTeachersChange(MT.list, MT.stamp);
      }
    },
    onMyTeachersChange: null,
    getPlan: function () { return PLAN.data || null; },
    mergePlan: function (p) {
      if (!p || !(p.days instanceof Array)) return;
      if (PLAN.data && (PLAN.data.updated || 0) > (p.updated || 0)) return;
      PLAN.data = p;
      PLAN.data.fixed = p.fixed instanceof Array ? p.fixed : [];
      PLAN.hydrated = false;
      planStore();
      renderPlan();
      renderTodayPlan();
    },
    onPlanChange: null,
    setTrack: setTrackCache,
    toast: toast,
    icon: svg,
    esc: esc
  };




  /* ---------- عارض الـPDF جوه المنصة ---------- */
  var PDFV = { url: "", title: "", doc: null, pages: 0, libTried: false, mode: "" };

  function cloudDownload(url) {
    var u = String(url || "");
    if (u.indexOf("res.cloudinary.com") !== -1 && u.indexOf("/upload/") !== -1 && u.indexOf("fl_attachment") === -1) {
      return u.replace("/upload/", "/upload/fl_attachment/");
    }
    return u;
  }
  function dlUrl(url) { return cloudDownload(url); }

  function drivePreviewUrl(url) {
    var u = String(url || "");
    var m = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/) || u.match(/drive\.google\.com\/open\?id=([^&]+)/) || u.match(/[?&]id=([\w-]{12,})/);
    if (!m) return "";
    return "https://drive.google.com/file/d/" + m[1] + "/preview";
  }

  function pdfBody() { return document.getElementById("pdf-body"); }
  function pdfMsg(text) {
    var b = pdfBody();
    if (b) b.innerHTML = '<div class="pdf-msg">' + text + "</div>";
  }

  function pdfFail() {
    var b = pdfBody();
    if (!b) return;
    var info = document.getElementById("pdf-pages");
    if (info) info.textContent = "";
    b.innerHTML = '<div class="pdf-msg">' +
      "مش قادرين نعرض الملف ده جوه المنصة — يمكن الرابط غلط أو الملف مش متاح دلوقتي." +
      '<span class="pdf-msg-sub">نزّله من زرار «تحميل الملف» اللي تحت وتفتحه من جهازك.</span>' +
      "</div>";
  }

  function closePdf() {
    var m = document.getElementById("pdf-modal");
    if (!m) return;
    m.hidden = true;
    document.body.classList.remove("pdf-open");
    var b = pdfBody();
    if (b) b.innerHTML = "";
    PDFV = { url: "", title: "", doc: null, pages: 0, libTried: true, mode: "" };
  }

  function openPdf(url, title) {
    if (!url) return;
    var m = document.getElementById("pdf-modal");
    if (!m) return;
    PDFV.url = url; PDFV.title = title || "الملف"; PDFV.doc = null; PDFV.pages = 0; PDFV.mode = "";
    var t = document.getElementById("pdf-title");
    if (t) t.textContent = PDFV.title;
    var dl = document.getElementById("pdf-dl");
    if (dl) dl.setAttribute("href", cloudDownload(url));
    var pg = document.getElementById("pdf-pages");
    if (pg) pg.textContent = "";
    m.hidden = false;
    document.body.classList.add("pdf-open");
    pdfMsg("بنجهّز الملف…");

    var drive = drivePreviewUrl(url);
    if (drive) { renderPdfFrame(drive); return; }

    loadPdfJs(function (err) {
      if (err) return renderPdfFrame(url);
      window.pdfjsLib.getDocument(url).promise.then(function (doc) {
        PDFV.doc = doc; PDFV.pages = doc.numPages; PDFV.mode = "canvas";
        var info = document.getElementById("pdf-pages");
        if (info) info.textContent = doc.numPages === 1 ? "صفحة واحدة" : doc.numPages + " صفحات";
        var b = pdfBody();
        if (b) b.innerHTML = "";
        // رسمة تمهيدية صغيرة بتخلّي خطوط الملف تتحمّل، بعدها بنرسم الصفحات بجودة كاملة
        doc.getPage(1).then(function (pg) {
          var vp = pg.getViewport({ scale: 0.35 });
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(vp.width));
          c.height = Math.max(1, Math.round(vp.height));
          return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
        }).catch(function () {}).then(function () {
          return (document.fonts && document.fonts.ready) ? document.fonts.ready : null;
        }).then(function () {
          renderPage(1, doc);
        });
      }).catch(function () { pdfFail(); });
    });
  }

  var PDF_MAX_PAGES = 40;

  function renderPage(n, doc) {
    var d = doc || PDFV.doc;
    if (!d) return;
    if (n > d.numPages) return;
    if (n > PDF_MAX_PAGES) {
      var bb = pdfBody();
      if (bb && !bb.querySelector(".pdf-more")) {
        var more = document.createElement("div");
        more.className = "pdf-msg pdf-more";
        more.textContent = "الملف طويل (" + d.numPages + " صفحة) — بنعرض أول " + PDF_MAX_PAGES +
          " صفحة. نزّل الملف تشوف الباقي.";
        bb.appendChild(more);
      }
      return;
    }
    d.getPage(n).then(function (page) {
      var b = pdfBody();
      if (!b || PDFV.doc !== d) return;
      var base = page.getViewport({ scale: 1 });
      var cssW = Math.max(280, b.clientWidth - 16);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var vp = page.getViewport({ scale: (cssW / base.width) * dpr });
      var cv = document.createElement("canvas");
      cv.width = Math.round(vp.width);
      cv.height = Math.round(vp.height);
      cv.style.width = cssW + "px";
      cv.style.height = Math.round(vp.height / dpr) + "px";
      cv.setAttribute("data-page", n);
      var ctx = cv.getContext("2d");
      // الصفحة RTL، وcanvas بيورث الاتجاه ده فيقلب ترتيب الحروف اللاتينية
      ctx.direction = "ltr";
      b.appendChild(cv);
      // بنستنى تحميل خطوط الملف قبل الرسم، وإلا النص بيطلع بمسافات غلط
      page.getOperatorList().catch(function () {}).then(function () {
        return (document.fonts && document.fonts.ready) ? document.fonts.ready : null;
      }).then(function () {
        return page.render({ canvasContext: ctx, viewport: vp }).promise;
      }).then(function () {
        renderPage(n + 1, d);
      }).catch(function () {});
    }).catch(function () {});
  }

  function renderPdfFrame(url) {
    var b = pdfBody();
    if (!b) return;
    PDFV.mode = "frame";
    var info = document.getElementById("pdf-pages");
    if (info) info.textContent = "";
    b.innerHTML = '<iframe src="' + esc(url) + '#view=FitH" title="' + esc(PDFV.title) + '"></iframe>';
  }

  function loadPdfJs(cb) {
    if (window.pdfjsLib) return cb(null);
    var s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = function () {
      try {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      } catch (e) {}
      cb(null);
    };
    s.onerror = function () { cb(new Error("pdfjs")); };
    document.head.appendChild(s);
  }

  document.addEventListener("click", function (e) {
    var ab = e.target && e.target.closest ? e.target.closest("[data-audio]") : null;
    if (ab) {
      e.preventDefault();
      playAudio(ab.getAttribute("data-audio"), ab.getAttribute("data-audio-title"));
      return;
    }
    var lb = e.target && e.target.closest ? e.target.closest("[data-lrev-opt]") : null;
    if (lb) { lrevPick(parseInt(lb.getAttribute("data-lrev-opt"), 10)); return; }
    var nb = e.target && e.target.closest ? e.target.closest("[data-lrev-next]") : null;
    if (nb) {
      LREV.i++;
      var qb = document.getElementById("sum-quiz");
      if (LREV.i >= LREV.list.length) { LREV.list = []; if (qb) qb.innerHTML = ""; toast("خلصت مراجعة الحصة ✓"); }
      else if (qb) qb.innerHTML = lrevHTML();
      return;
    }
    var eb = e.target && e.target.closest ? e.target.closest("[data-explain]") : null;
    if (eb) { explainToggle(eb); return; }
    var cs = e.target && e.target.closest ? e.target.closest("[data-card-subj]") : null;
    if (cs) { CARD.subj = cs.getAttribute("data-card-subj"); CARD.i = 0; CARD.back = false; renderCards(); return; }
    var cp = e.target && e.target.closest ? e.target.closest("[data-card-prev]") : null;
    if (cp) { CARD.i = Math.max(0, CARD.i - 1); CARD.back = false; renderCards(); return; }
    var cn = e.target && e.target.closest ? e.target.closest("[data-card-next]") : null;
    if (cn) { CARD.i++; CARD.back = false; renderCards(); return; }
    var el = e.target && e.target.closest ? e.target.closest("[data-pdf]") : null;
    if (el) {
      e.preventDefault();
      openPdf(el.getAttribute("data-pdf"), el.getAttribute("data-pdf-title") || "");
      return;
    }
    if (e.target && e.target.id === "pdf-close") { closePdf(); return; }
    var modal = document.getElementById("pdf-modal");
    if (modal && !modal.hidden && e.target === modal) { closePdf(); return; }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var modal = document.getElementById("pdf-modal");
      if (modal && !modal.hidden) closePdf();
    }
  });

  /* ---------- محاضرة بفيديو يوتيوب + علامة مائية ---------- */
  var LEC = { id: null, markTimer: null, corner: 0 };

  function stopMarkMove() {
    if (LEC.markTimer) { clearInterval(LEC.markTimer); LEC.markTimer = null; }
  }

  function startMarkMove() {
    stopMarkMove();
    var el = document.getElementById("yt-mark");
    if (!el) return;
    var corners = ["p1", "p2", "p3", "p4"];
    LEC.corner = 0;
    LEC.markTimer = setInterval(function () {
      LEC.corner = (LEC.corner + 1) % corners.length;
      el.className = "yt-mark " + corners[LEC.corner];
    }, 7000);
  }

  function findLecture(id) {
    var out = null;
    (CONTENT.lectures || []).forEach(function (l) { if (String(l.id) === String(id)) out = l; });
    return out;
  }

  function renderLecture() {
    var stage = document.getElementById("lecture-stage");
    if (!stage) return;
    var it = findLecture(LEC.id);
    var titleEl = document.getElementById("lec-title"), subEl = document.getElementById("lec-sub");
    if (!it) {
      if (titleEl) titleEl.textContent = "المحاضرة";
      if (subEl) subEl.textContent = "";
      stage.innerHTML = '<div class="empty">المحاضرة مش موجودة.</div>';
      return;
    }
    if (titleEl) titleEl.textContent = it.title || "محاضرة";
    if (subEl) subEl.textContent = subjectName(it.subject) + (it.desc ? " · " + it.desc : "");
    var h = "";
    if (it.video) {
      h += '<div class="yt-wrap">' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(it.video) +
          '?rel=0&modestbranding=1&playsinline=1" title="' + esc(it.title || "محاضرة") +
          '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>' +
        '<div class="yt-mark p1" id="yt-mark">' +
          '<svg viewBox="0 0 512 512" aria-hidden="true"><use href="#logoMark" xlink:href="#logoMark"></use></svg>' +
          "<span>رفيق البكالوريا</span></div>" +
        "</div>";
    } else {
      h += '<div class="empty">مفيش فيديو للمحاضرة دي لسه.</div>';
    }
    if (it.file) {
      h += '<div class="card-actions" style="margin-top:12px">' +
        '<button type="button" class="btn btn-gold" data-pdf="' + esc(it.file) + '" data-pdf-title="' + esc(it.title || "") + '">' +
        svg("files") + " ملف المحاضرة (PDF)</button></div>";
    }
    var lecDone = !!S.done["lec:" + (it.id || "")];
    h += '<div class="card-actions" style="margin-top:10px">' +
      '<button type="button" class="btn ' + (lecDone ? "btn-ghost" : "btn-gold") + '" data-lec-done="lec:' + esc(it.id || "") + '">' +
      (lecDone ? "✓ خلصت المحاضرة" : "خلصت المحاضرة") + "</button></div>";
    h += '<p class="rule" style="margin-top:14px">الفيديو من يوتيوب مباشرة، وعلامة المنصة ظاهرة عليه.</p>';
    stage.innerHTML = h;
    startMarkMove();
  }

  document.addEventListener("click", function (e) {
    var lb = e.target && e.target.closest ? e.target.closest("[data-lec-done]") : null;
    if (lb) {
      toggleDone(lb.getAttribute("data-lec-done"));
      renderLecture();
      return;
    }
    var b = e.target && e.target.closest ? e.target.closest("[data-video-open]") : null;
    if (!b) return;
    LEC.id = b.getAttribute("data-video-open");
    if ((location.hash || "") === "#lecture") renderLecture();
    else location.hash = "#lecture";
  });

  /* ---------- الملخصات: مادة ← وحدة ← درس ---------- */
  var SUM = { open: null, q: "", quiz: null };

  function sumList() { return (CONTENT.summaries || []).filter(function (it) { return subjAllowed(it.subject || ""); }); }
  function sumId(it) { return it.id || (String(it.subject) + "|" + String(it.unit) + "|" + String(it.lesson || it.title || "")); }
  function sumIsDone(it) { return !!S.done[sumId(it)]; }
  function sumLessonTitle(it) { return it.lesson || it.title || "درس"; }

  function unitSort(a, b) {
    var na = parseFloat(String(a).replace(/[^\d.]/g, "")), nb = parseFloat(String(b).replace(/[^\d.]/g, ""));
    var aNum = !isNaN(na), bNum = !isNaN(nb);
    if (aNum && bNum && na !== nb) return na - nb;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return String(a).localeCompare(String(b), "ar");
  }

  function sumSubjectsWithCounts() {
    var seen = {}, out = [];
    sumList().forEach(function (it) {
      var sid = it.subject || "";
      if (seen[sid]) return;
      seen[sid] = 1;
      var items = sumList().filter(function (x) { return (x.subject || "") === sid; });
      out.push({
        id: sid, name: subjectName(sid), total: items.length,
        done: items.filter(sumIsDone).length, avg: subjectAvg(sid)
      });
    });
    var order = {};
    subjectsList().forEach(function (s, i) { order[s.id] = i; });
    out.sort(function (a, b) {
      var oa = order[a.id] === undefined ? 999 : order[a.id];
      var ob = order[b.id] === undefined ? 999 : order[b.id];
      return oa - ob;
    });
    return out;
  }

  function barHTML(done, total) {
    var pct = total ? Math.round((done / total) * 100) : 0;
    return '<span class="bar sum-bar"><i style="width:' + pct + '%"></i></span>';
  }

  /* ---------- كارت التقدم: أضعف مادة ---------- */
  function renderSumProgress() {
    var box = document.getElementById("sum-progress");
    if (!box) return;
    var weak = weakSubject();
    var nMis = (S.mistakes || []).length;
    var misLink = nMis ? '<a class="btn btn-ghost" href="#mistakes">غلطاتك (' + nMis + ")</a>" : "";
    var h = '<div class="prog-card">';
    if (weak) {
      h += '<div class="prog-top"><span class="tag">تقدمك</span>' +
        '<span class="small">من ' + weak.n + (weak.n === 1 ? " محاولة" : " محاولات") + "</span></div>" +
        '<b class="prog-line" dir="auto">أضعف مادة عندك: ' + esc(subjectName(weak.id)) + " — متوسط " + weak.avg + "%</b>" +
        '<div class="prog-actions"><button type="button" class="btn btn-gold" data-go-weak="' + esc(weak.id) + '">راجع المادة دي</button>' + misLink + "</div>";
    } else {
      h += '<div class="prog-top"><span class="tag">تقدمك</span></div>' +
        '<b class="prog-line">لسه مفيش نتايج امتحانات.</b>' +
        '<span class="small">أول ما تحل امتحان أو اختبار سريع، هنحسب متوسطك في كل مادة ونقولك أضعف واحدة فين.</span>' +
        (misLink ? '<div class="prog-actions">' + misLink + "</div>" : "");
    }
    h += "</div>";
    box.innerHTML = h;
    var b = box.querySelector("[data-go-weak]");
    if (b) b.addEventListener("click", function () {
      SUM.open = b.getAttribute("data-go-weak"); SUM.q = "";
      var inp = document.getElementById("sum-search");
      if (inp) inp.value = "";
      renderSummaries();
      window.scrollTo(0, 0);
    });
  }

  /* ---------- صفحة غلطاتك ---------- */
  var MIST = { subj: "all" };

  function mistDate(ts) {
    var d = new Date(ts || 0);
    if (isNaN(d.getTime())) return "";
    return d.getDate() + "/" + (d.getMonth() + 1);
  }

  function renderMistakes() {
    var root = document.getElementById("mist-root");
    if (!root) return;
    var chips = document.getElementById("mist-chips");
    var all = (S.mistakes || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var subs = [];
    all.forEach(function (m) { if (m.subj && subs.indexOf(m.subj) === -1) subs.push(m.subj); });
    if (chips) {
      chips.innerHTML = all.length
        ? [{ id: "all", name: "الكل" }].concat(subs.map(function (x) { return { id: x, name: subjectName(x) }; }))
          .map(function (c) {
            return '<button type="button" class="chip' + (c.id === MIST.subj ? " active" : "") +
              '" data-mist-subj="' + esc(c.id) + '">' + esc(c.name) + "</button>";
          }).join("")
        : "";
      chips.querySelectorAll("[data-mist-subj]").forEach(function (b) {
        b.addEventListener("click", function () {
          MIST.subj = b.getAttribute("data-mist-subj");
          renderMistakes();
        });
      });
    }
    if (!all.length) {
      root.innerHTML = '<div class="empty">مفيش غلطات مسجلة.<br><span class="small">أول ما تحل امتحان أو اختبار وتغلط في سؤال، السؤال هيظهر هنا مع الإجابة الصح.</span></div>';
      return;
    }
    var list = MIST.subj === "all" ? all : all.filter(function (m) { return m.subj === MIST.subj; });
    if (!list.length) { root.innerHTML = '<div class="empty">مفيش غلطات في المادة دي.</div>'; return; }

    var dueN = dueMistakes().length;
    var dueHTML = "";
    if (MREV.list.length) {
      dueHTML = mrevHTML();
    } else if (dueN) {
      dueHTML = '<div class="rev-card"><div class="rev-top"><span class="tag">مستنية مراجعة</span>' +
        '<span class="small">' + dueN + ' سؤال</span></div>' +
        '<p class="rule" style="margin:0 0 12px">الأسئلة دي عدّى عليها ٣ أيام أو أسبوع — راجعها قبل ما تنسى.</p>' +
        '<button type="button" class="btn btn-gold" id="mist-review-start">راجعهم دلوقتي</button></div>';
    }
    root.innerHTML = dueHTML + '<p class="rule" style="text-align:start">' + list.length + " غلطة — الأحدث الأول</p>" +
      '<div class="mist-list">' + list.map(function (m) {
        return '<article class="mist">' +
          '<div class="mist-top"><span class="tag">' + esc(subjectName(m.subj)) + "</span>" +
            (m.src ? '<span class="tag soft" dir="auto">' + esc(m.src) + "</span>" : "") +
            '<span class="mist-date">' + esc(mistDate(m.at)) + "</span></div>" +
          '<p class="mist-q" dir="auto">' + esc(m.q) + "</p>" +
          '<div class="mist-ans">' +
            '<span class="mist-bad">إجابتك: ' + esc(m.mine || "—") + "</span>" +
            '<span class="mist-ok">الصح: ' + esc(m.right || "—") + "</span>" +
          "</div>" +
          '<div class="mist-actions">' +
            (m.lessonUrl
              ? '<button type="button" class="btn btn-gold" data-mist-lesson="' + esc(m.subj) + '" data-mist-url="' + esc(m.lessonUrl) + '" data-mist-title="' + esc(m.lessonTitle || "") + '">افتح الدرس</button>'
              : "") +
            (m.examId ? '<button type="button" class="btn btn-ghost" data-mist-exam="' + esc(m.examId) + '">حل الامتحان تاني</button>' : "") +
            (!m.lessonUrl && !m.examId ? '<button type="button" class="btn btn-ghost" data-mist-go="' + esc(m.subj) + '">روح للملخصات</button>' : "") +
          "</div></article>";
      }).join("") + "</div>" +
      '<p style="margin-top:14px"><button type="button" class="btn btn-ghost" id="mist-clear">امسح سجل الغلطات</button></p>';

    var mrs = document.getElementById("mist-review-start");
    if (mrs) mrs.addEventListener("click", startMistakeReview);
    root.querySelectorAll("[data-mrev-show]").forEach(function (b) {
      b.addEventListener("click", function () { MREV.show = true; renderMistakes(); });
    });
    root.querySelectorAll("[data-mrev-ok]").forEach(function (b) {
      b.addEventListener("click", function () { mrevAnswer(true); });
    });
    root.querySelectorAll("[data-mrev-no]").forEach(function (b) {
      b.addEventListener("click", function () { mrevAnswer(false); });
    });
    root.querySelectorAll("[data-mrev-skip]").forEach(function (b) {
      b.addEventListener("click", function () { MREV.show = true; renderMistakes(); });
    });
    root.querySelectorAll("[data-mist-lesson]").forEach(function (b) {
      b.addEventListener("click", function () {
        var sid = b.getAttribute("data-mist-lesson");
        var url = b.getAttribute("data-mist-url");
        var title = b.getAttribute("data-mist-title");
        SUM.open = sid; SUM.q = "";
        location.hash = "#summaries";
        renderSummaries();
        if (url) setTimeout(function () { openPdf(url, title || "الدرس"); }, 80);
      });
    });
    root.querySelectorAll("[data-mist-exam]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-mist-exam");
        location.hash = "#exams";
        setTimeout(function () { startExam(id); }, 80);
      });
    });
    root.querySelectorAll("[data-mist-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        SUM.open = b.getAttribute("data-mist-go"); SUM.q = "";
        location.hash = "#summaries";
        renderSummaries();
      });
    });
    var clr = document.getElementById("mist-clear");
    if (clr) clr.addEventListener("click", function () {
      if (!window.confirm("هتمسح كل الغلطات المسجلة. متأكد؟")) return;
      S.mistakes = [];
      MIST.subj = "all";
      save();
      renderMistakes();
      renderSumProgress();
      if (window.RAFIQ && window.RAFIQ.onResults) window.RAFIQ.onResults();
      toast("اتمسح سجل الغلطات");
    });
  }

  function renderSummaries() {
    var root = document.getElementById("sum-root");
    if (!root) return;
    renderSumProgress();
    if (SUM.q) { root.innerHTML = searchHTML(SUM.q); bindSearch(root); return; }
    if (SUM.open) { root.innerHTML = subjectHTML(SUM.open); bindSubject(root); return; }
    var subs = sumSubjectsWithCounts();
    if (!sumList().length) {
      root.innerHTML = '<div class="empty">مفيش ملخصات لسه.<br><span class="small">أول ما ترفع ملخصات من لوحة التحكم هتظهر هنا مرتبة: مادة ← وحدة ← درس.</span></div>';
      return;
    }
    root.innerHTML = '<div class="sum-grid">' + subs.map(function (s) {
      return '<button type="button" class="sum-card" data-sum-open="' + esc(s.id) + '">' +
        '<span class="sum-name">' + esc(s.name) + "</span>" +
        '<span class="sum-count">' + s.done + " من " + s.total + " درس" +
          (s.avg != null ? ' · متوسطك ' + s.avg + "%" : "") + "</span>" +
        barHTML(s.done, s.total) +
        "</button>";
    }).join("") + "</div>";
    root.querySelectorAll("[data-sum-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        SUM.open = b.getAttribute("data-sum-open");
        SUM.q = "";
        var inp = document.getElementById("sum-search");
        if (inp) inp.value = "";
        renderSummaries();
        window.scrollTo(0, 0);
      });
    });
  }

  function sumLessonHTML(it) {
    var id = sumId(it), isDone = sumIsDone(it);
    return '<div class="sum-lesson' + (isDone ? " done" : "") + '">' +
      '<span class="sum-mark">' + (isDone ? "✓" : "•") + "</span>" +
      '<span class="sum-title" dir="auto">' + esc(sumLessonTitle(it)) + "</span>" +
      '<span class="sum-actions">' +
        (it.url
          ? '<button type="button" class="btn btn-gold" data-pdf="' + esc(it.url) + '" data-pdf-title="' + esc(sumLessonTitle(it)) + '">افتح الدرس</button>'
          : '<span class="tag soft">الملف هيتضاف قريب</span>') +
        '<button type="button" class="btn btn-ghost" data-sum-done="' + esc(id) + '">' +
          (isDone ? "شيل العلامة" : "خلصت الدرس") + "</button>" +
        (it.audio ? '<button type="button" class="btn btn-ghost" data-audio="' + esc(it.audio) + '" data-audio-title="' + esc(sumLessonTitle(it)) + '">صوت الدرس</button>' : "") +
        (reviewFor(it) ? '<button type="button" class="btn btn-ghost" data-lesson-review="' + esc(id) + '">مراجعة الحصة اللي فاتت</button>' : "") +
        '<button type="button" class="btn btn-ghost" data-sum-quiz="' + esc(id) + '">اختبر نفسك</button>' +
      "</span></div>";
  }

  function sumSubHead(label, n) {
    var txt = n === 1 ? "درس واحد" : (n === 2 ? "درسين" : (n >= 3 && n <= 10 ? n + " دروس" : n + " درس"));
    return '<div class="sum-sub"><b dir="auto">' + esc(label) + "</b>" +
      '<span class="small">' + txt + "</span></div>";
  }

  function sumLessonsHTML(list) {
    var anyFolder = list.some(function (x) { return String(x.folder || "").trim(); });
    if (!anyFolder) return list.map(sumLessonHTML).join("");
    var groups = {}, order = [], plain = [];
    list.forEach(function (it) {
      var f = String(it.folder || "").trim();
      if (!f) { plain.push(it); return; }
      if (!groups[f]) { groups[f] = []; order.push(f); }
      groups[f].push(it);
    });
    order.sort(function (a, b) { return a.localeCompare(b, "ar"); });
    var h = "";
    if (plain.length) h += sumSubHead("من غير فولدر", plain.length) + plain.map(sumLessonHTML).join("");
    order.forEach(function (f) { h += sumSubHead(f, groups[f].length) + groups[f].map(sumLessonHTML).join(""); });
    return h;
  }

  function subjectHTML(sid) {
    var items = sumList().filter(function (it) { return (it.subject || "") === sid; });
    var units = {};
    items.forEach(function (it) {
      var u = String(it.unit == null || it.unit === "" ? "بدون وحدة" : it.unit);
      (units[u] = units[u] || []).push(it);
    });
    var keys = Object.keys(units).sort(unitSort);
    var done = items.filter(sumIsDone).length;
    var h = '<button type="button" class="btn btn-ghost sum-back" id="sum-back">‹ كل المواد</button>';
    h += '<div class="sum-head"><h2>' + esc(subjectName(sid)) + "</h2>" +
      '<span class="small">خلصت ' + done + " من " + items.length + " درس</span>" + barHTML(done, items.length) + "</div>";
    keys.forEach(function (u) {
      var list = units[u].slice().sort(function (a, b) { return String(sumLessonTitle(a)).localeCompare(String(sumLessonTitle(b)), "ar"); });
      var uDone = list.filter(sumIsDone).length;
      h += '<div class="sum-unit"><div class="sum-unit-head"><b>الوحدة ' + esc(u) + "</b>" +
        '<span class="small">خلصت ' + uDone + " من " + list.length + "</span></div>";
      h += sumLessonsHTML(list);
      h += "</div>";
    });
    return h;
  }

  function bindSubject(root) {
    var back = document.getElementById("sum-back");
    if (back) back.addEventListener("click", function () { SUM.open = null; closeQuickQuiz(); renderSummaries(); });
    root.querySelectorAll("[data-sum-done]").forEach(function (b) {
      b.addEventListener("click", function () { toggleDone(b.getAttribute("data-sum-done")); });
    });
    root.querySelectorAll("[data-lesson-review]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-lesson-review");
        var it = null;
        sumList().forEach(function (x) { if (sumId(x) === id) it = x; });
        if (it) startLessonReview(it);
      });
    });
    root.querySelectorAll("[data-sum-quiz]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-sum-quiz");
        var it = null;
        sumList().forEach(function (x) { if (sumId(x) === id) it = x; });
        if (it) startQuickQuiz(it.subject, sumLessonTitle(it), it);
      });
    });
  }

  function toggleDone(id) {
    var wasDone = !!S.done[id];
    if (wasDone) delete S.done[id];
    else {
      S.done[id] = 1;
      var wk = weekKey(new Date());
      if (!S.doneWeek || S.doneWeek.key !== wk) S.doneWeek = { key: wk, n: 0 };
      S.doneWeek.n = (S.doneWeek.n || 0) + 1;
    }
    save();
    if (window.RAFIQ && window.RAFIQ.onDoneChange) window.RAFIQ.onDoneChange(S.done);
    var open = SUM.open;
    renderSummaries();
    renderPlan();
    renderTodayPlan();
    SUM.open = open;
  }

  /* ---------- اختبار سريع ٥ أسئلة ---------- */
  function quickQuestions(sid, n) {
    var pool = (CONTENT.questions || []).filter(function (q) {
      return (!sid || q.subject === sid) && q.options && q.options.length > 1;
    }).slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, n || 5);
  }

  function closeQuickQuiz() {
    SUM.quiz = null;
    var box = document.getElementById("sum-quiz");
    if (box) box.innerHTML = "";
  }

  function startQuickQuiz(sid, label, lesson) {
    var box = document.getElementById("sum-quiz");
    if (!box) return;
    var qs = quickQuestions(sid, 5);
    if (!qs.length) {
      box.innerHTML = '<div class="quiz"><div class="quiz-head"><span class="quiz-count">اختبر نفسك</span>' +
        '<button type="button" class="btn btn-ghost" id="qk-close">قفل</button></div>' +
        '<div class="empty">مفيش أسئلة للمادة دي لسه.<br><span class="small">أول ما تتضاف أسئلة في المادة هتلاقي هنا اختبار سريع.</span></div></div>';
      document.getElementById("qk-close").addEventListener("click", closeQuickQuiz);
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var st = { qs: qs, i: 0, score: 0, picked: -1, done: false, wrong: [] };

    function draw() {
      var q = st.qs[st.i], total = st.qs.length;
      var pct = Math.round((st.i / total) * 100);
      var opts = q.options.map(function (o, idx) {
        var cls = "opt";
        if (st.picked !== -1) {
          if (idx === q.answer) cls += " correct";
          else if (idx === st.picked) cls += " wrong";
        }
        return '<button type="button" class="' + cls + '" data-qk="' + idx + '"' + (st.picked !== -1 ? " disabled" : "") + ">" +
          '<span class="opt-key">' + "أبجد"[idx] + '</span><span dir="auto">' + esc(o) + "</span></button>";
      }).join("");

      box.innerHTML = '<div class="quiz">' +
        '<div class="quiz-head"><span class="quiz-count">اختبار سريع · ' + esc(label || "") + "</span>" +
          '<span class="quiz-score">نتيجتك: ' + st.score + "</span></div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<p class="quiz-q" dir="auto">' + esc(q.q) + "</p>" +
        '<div class="opts">' + opts + "</div>" +
        (st.picked !== -1 && q.explain ? '<div class="explain" dir="auto">' + esc(q.explain) + "</div>" : "") +
        '<div class="quiz-foot">' +
          '<button type="button" class="btn btn-ghost" id="qk-close">قفل</button>' +
          '<button type="button" class="btn btn-gold" id="qk-next"' + (st.picked === -1 ? ' disabled style="opacity:.45"' : "") + ">" +
            (st.i + 1 === total ? "النتيجة" : "السؤال اللي بعده") + "</button></div></div>";

      box.querySelectorAll("[data-qk]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (st.picked !== -1) return;
          var idx = parseInt(b.getAttribute("data-qk"), 10);
          st.picked = idx;
          if (idx === q.answer) st.score++;
          else st.wrong.push({
            q: q.q, subj: sid || q.subject, src: (label || "اختبار سريع"),
            mine: q.options[idx] || "", right: q.options[q.answer] || "",
            lessonId: lesson ? sumId(lesson) : "",
            lessonUrl: (lesson && lesson.url) ? lesson.url : "",
            lessonTitle: lesson ? sumLessonTitle(lesson) : (label || "")
          });
          draw();
        });
      });
      document.getElementById("qk-close").addEventListener("click", closeQuickQuiz);
      document.getElementById("qk-next").addEventListener("click", function () {
        if (st.picked === -1) return;
        if (st.i + 1 >= total) { st.done = true; result(); return; }
        st.i++; st.picked = -1; draw();
      });
    }

    function result() {
      var total = st.qs.length;
      recordScore(sid, Math.round((st.score / total) * 100));
      st.wrong.forEach(recordMistake);
      commitResults();
      var msg = st.score === total ? "كامل! كل الأسئلة صح."
        : st.score >= total / 2 ? "تمام، كمّل مراجعة وارجع تاني." : "راجع الدرس وارجع تحل تاني.";
      box.innerHTML = '<div class="quiz"><div class="quiz-done"><b>' + st.score + " / " + total + "</b><p>" + esc(msg) + "</p>" +
        '<div class="quiz-foot" style="justify-content:center;margin-top:16px">' +
        '<button type="button" class="btn btn-gold" id="qk-again">حل تاني</button>' +
        '<button type="button" class="btn btn-ghost" id="qk-close">قفل</button></div></div></div>';
      document.getElementById("qk-again").addEventListener("click", function () { startQuickQuiz(sid, label); });
      document.getElementById("qk-close").addEventListener("click", closeQuickQuiz);
    }

    draw();
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- خطة النهاردة ---------- */
  function renderTodayPlan() {
    var box = document.getElementById("today-plan");
    if (!box) return;
    var h = "", shown = false, t = todayISO(), p = PLAN.data, revSid = "";

    var fx = fixedFor(t);
    if (fx.length) {
      h += '<p class="rule" style="margin:0 0 8px">مواعيدك الثابتة النهاردة</p>';
      h += '<div class="list">' + fx.map(function (x) {
        return '<div class="row"><span class="row-ico">' + svg("timer") + "</span>" +
          '<span class="row-main"><b dir="auto">' + esc(x.title) + "</b><span>" + esc(x.time) + " · " + minText(x.mins) + "</span></span>" +
          '<span class="row-end">ثابت</span></div>';
      }).join("") + "</div>";
      shown = true;
    }

    if (p && (p.days || []).length) {
      var day = null, later = null;
      p.days.forEach(function (d) { if (d.date === t) day = d; });
      if (!day || !(day.items || []).length) {
        p.days.forEach(function (d) { if (!later && d.date > t && (d.items || []).length) later = d; });
      }
      var use = (day && (day.items || []).length) ? day : later;
      if (use) {
        revSid = (use.items[0] && use.items[0].subject) || "";
        h += '<p class="rule" style="margin:' + (shown ? "14px" : "0") + ' 0 8px">' +
          (use.date === t ? "خطة النهاردة من جدولك" : "أقرب يوم في خطتك: " + dayLong(use.date)) + "</p>";
        h += '<div class="list">' + use.items.map(todayRowHTML).join("") + "</div>";
        shown = true;
      }
    }

    if (!shown) {
      var all = sumList();
      if (!all.length) {
        h += '<div class="empty">مفيش ملخصات لسه — أول ما ترفعها هتظهر هنا خطة النهاردة.</div>';
      } else {
        var pending = all.filter(function (it) { return !sumIsDone(it); });
        var picked = pending.slice(0, 3);
        if (picked.length) {
          h += '<div class="list">' + picked.map(function (it) {
            return '<a class="row" href="#summaries" data-today-open="' + esc(it.subject || "") + '">' +
              '<span class="row-ico">' + svg("files") + "</span>" +
              '<span class="row-main"><b dir="auto">' + esc(sumLessonTitle(it)) + "</b><span>" +
                esc(subjectName(it.subject)) + " · وحدة " + esc(String(it.unit || "—")) + "</span></span>" +
              '<span class="row-end">درس</span></a>';
          }).join("") + "</div>";
          revSid = picked[0].subject || "";
        } else {
          h += '<p class="rule">خلصت كل الدروس اللي عندك ✓ — النهاردة مراجعة بس.</p>';
        }
        if (!revSid && all[0]) revSid = all[0].subject || "";
      }
    }

    if (revSid) {
      h += '<div class="list" style="margin-top:10px">' +
        '<button type="button" class="row" data-today-review="' + esc(revSid) + '">' +
          '<span class="row-ico">' + svg("questions") + "</span>" +
          '<span class="row-main"><b>مراجعة سريعة</b><span>٥ أسئلة في ' + esc(subjectName(revSid)) + "</span></span>" +
          '<span class="row-end">مراجعة</span></button></div>';
    }

    h += '<div class="list" style="margin-top:10px"><a class="row" href="#plan">' +
      '<span class="row-ico">' + svg("exam") + "</span>" +
      '<span class="row-main"><b>خطة المتراكم</b><span>علّم اللي عليك واختار أيامك، والمنصة توزّعهم</span></span>' +
      '<span class="row-end">افتح</span></a></div>';

    box.innerHTML = h;
    box.querySelectorAll("[data-today-open]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        SUM.open = b.getAttribute("data-today-open"); SUM.q = "";
        location.hash = "#summaries";
        renderSummaries();
      });
    });
    var rev = box.querySelector("[data-today-review]");
    if (rev) rev.addEventListener("click", function () {
      location.hash = "#summaries";
      setTimeout(function () { startQuickQuiz(revSid, "مراجعة"); }, 30);
    });
  }

  /* ---------- البحث في المنصة ---------- */
  function searchHTML(q) {
    var nq = norm(q);
    var res = [];
    sumList().forEach(function (it) {
      var hay = norm([sumLessonTitle(it), subjectName(it.subject), it.unit, it.folder].join(" "));
      if (hay.indexOf(nq) !== -1) {
        res.push({ icon: "files", label: sumLessonTitle(it), sub: subjectName(it.subject) + " · وحدة " + (it.unit || "—"), go: "sum", sid: it.subject });
      }
    });
    (CONTENT.lectures || []).forEach(function (it) {
      var hay = norm([it.title, it.desc, subjectName(it.subject)].join(" "));
      if (hay.indexOf(nq) !== -1) res.push({ icon: "lectures", label: it.title, sub: "محاضرة · " + subjectName(it.subject), go: "#lectures" });
    });
    (CONTENT.files || []).forEach(function (it) {
      var hay = norm([it.title, it.desc, it.folder, subjectName(it.subject)].join(" "));
      if (hay.indexOf(nq) !== -1) {
        res.push({
          icon: "files", label: it.title,
          sub: "ملف · " + subjectName(it.subject) + (it.folder ? " · " + it.folder : ""), go: "#summaries"
        });
      }
    });
    (CONTENT.exams || []).forEach(function (it) {
      var hay = norm([it.title, it.desc, subjectName(it.subject)].join(" "));
      if (hay.indexOf(nq) !== -1) res.push({ icon: "exam", label: it.title, sub: "امتحان · " + subjectName(it.subject), go: "#exams" });
    });
    if (!res.length) return '<div class="empty">مفيش نتائج لـ «' + esc(q) + '».</div>';
    return '<p class="rule" style="text-align:start">' + res.length + ' نتيجة</p><div class="list">' +
      res.map(function (r) {
        return '<button type="button" class="row" data-search-go="' + esc(r.go) + '" data-search-sid="' + esc(r.sid || "") + '">' +
          '<span class="row-ico">' + svg(r.icon) + "</span>" +
          '<span class="row-main"><b dir="auto">' + esc(r.label) + "</b><span>" + esc(r.sub) + "</span></span>" +
          '<span class="row-end">' + (r.go === "sum" ? "ملخص" : "") + "</span></button>";
      }).join("") + "</div>";
  }

  function bindSearch(root) {
    root.querySelectorAll("[data-search-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var go = b.getAttribute("data-search-go");
        if (go === "sum") {
          SUM.q = ""; SUM.open = b.getAttribute("data-search-sid");
          var inp = document.getElementById("sum-search");
          if (inp) inp.value = "";
          renderSummaries();
        } else {
          location.hash = go;
        }
      });
    });
  }

  function setupSummaries() {
    var inp = document.getElementById("sum-search");
    if (!inp) return;
    inp.addEventListener("input", function () {
      SUM.q = inp.value.trim();
      if (SUM.q) SUM.open = null;
      renderSummaries();
    });
  }

  /* ================= خطة المتراكم ================= */
  var PLAN_KEY = "rafiq.plan.v1";
  var MIN_LESSON = 45, MIN_LECTURE = 90;
  var WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var MONS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  var PLAN = {
    data: null, pick: {}, subj: "all", days: {}, minutes: 90, schoolMin: 45, school: {}, hydrated: false,
    fixed: { day: 1, time: "18:00", mins: 90, title: "", subject: "" }
  };

  /* ---------- تواريخ ---------- */
  function isoOf(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function todayISO() { return isoOf(new Date()); }
  function dateOf(iso) {
    var p = String(iso || "").split("-");
    return new Date(parseInt(p[0], 10) || 1970, (parseInt(p[1], 10) || 1) - 1, parseInt(p[2], 10) || 1);
  }
  function dayLong(iso) {
    var d = dateOf(iso);
    return WD[d.getDay()] + " " + d.getDate() + " " + MONS[d.getMonth()];
  }
  function minText(m) {
    m = Math.max(0, parseInt(m, 10) || 0);
    if (m < 60) return m + " د";
    var h = Math.floor(m / 60), r = m % 60;
    return h + (r ? " س " + r + " د" : " س");
  }
  function planDays() {
    var out = [], base = new Date();
    for (var i = 0; i < 14; i++) out.push(isoOf(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)));
    return out;
  }
  function isSchoolDay(iso) { return !!PLAN.school[dateOf(iso).getDay()]; }
  function dayCap(iso) {
    var home = Math.max(30, parseInt(PLAN.minutes, 10) || 90);
    if (!isSchoolDay(iso)) return home;
    return Math.max(15, parseInt(PLAN.schoolMin, 10) || 45);
  }

  /* ---------- كتالوج الدروس (اللي على المنصة فعلًا) ---------- */
  function catFromSummary(it) {
    return {
      k: "sum:" + sumId(it), kind: "lesson", subject: it.subject || "",
      unit: String(it.unit == null ? "" : it.unit), title: sumLessonTitle(it),
      url: it.url || "", minutes: MIN_LESSON
    };
  }
  function catFromLecture(l) {
    return {
      k: "lec:" + (l.id || l.title || ""), kind: "lecture", id: l.id || "",
      subject: l.subject || "", unit: "", title: l.title || "محاضرة",
      date: l.date || "", video: l.video || "", minutes: MIN_LECTURE
    };
  }
  function byTitle(a, b) { return String(a.title).localeCompare(String(b.title), "ar"); }
  function byLecDate(a, b) { return String(a.date || "").localeCompare(String(b.date || "")) || byTitle(a, b); }

  function catalog() {
    var subs = {}, order = [], out = [];
    sumList().forEach(function (it) {
      var s = it.subject || "";
      if (!subs[s]) { subs[s] = { lessons: [], lecs: [] }; order.push(s); }
      subs[s].lessons.push(catFromSummary(it));
    });
    (CONTENT.lectures || []).forEach(function (l) {
      var s = l.subject || "";
      if (!subs[s]) { subs[s] = { lessons: [], lecs: [] }; order.push(s); }
      subs[s].lecs.push(catFromLecture(l));
    });
    (CONTENT.teachers || []).forEach(function (t) {
      if (!subs[t.subject]) { subs[t.subject] = { lessons: [], lecs: [] }; order.push(t.subject); }
    });
    var sorder = {};
    subjectsList().forEach(function (s, i) { sorder[s.id] = i; });
    order.sort(function (a, b) {
      var oa = sorder[a] === undefined ? 999 : sorder[a], ob = sorder[b] === undefined ? 999 : sorder[b];
      return oa - ob;
    });
    order.forEach(function (s) {
      var units = {}, uorder = [];
      subs[s].lessons.forEach(function (it) {
        var u = it.unit || "بدون وحدة";
        if (!units[u]) { units[u] = []; uorder.push(u); }
        units[u].push(it);
      });
      uorder.sort(unitSort).forEach(function (u) { out = out.concat(units[u].sort(byTitle)); });
      out = out.concat(subs[s].lecs.sort(byLecDate));
      out = out.concat(teacherItems().filter(function (x) { return x.subject === s; }));
    });
    return out;
  }

  /* ---------- حالة الإنجاز ---------- */
  function planKeyDone(k) { return k.indexOf("sum:") === 0 ? k.slice(4) : k; }
  function planDone(k) { return !!S.done[planKeyDone(k)]; }

  /* ---------- الحفظ ---------- */
  function planStore() {
    try {
      if (PLAN.data) localStorage.setItem(PLAN_KEY, JSON.stringify(PLAN.data));
      else localStorage.removeItem(PLAN_KEY);
    } catch (e) {}
  }
  function planSave() {
    planStore();
    if (window.RAFIQ && window.RAFIQ.onPlanChange) window.RAFIQ.onPlanChange(PLAN.data);
  }
  function planLoad() {
    try {
      var raw = localStorage.getItem(PLAN_KEY);
      if (raw) PLAN.data = JSON.parse(raw);
    } catch (e) { PLAN.data = null; }
    if (PLAN.data && !(PLAN.data.days instanceof Array)) PLAN.data = null;
    if (PLAN.data) PLAN.data.fixed = PLAN.data.fixed instanceof Array ? PLAN.data.fixed : [];
    PLAN.hydrated = false;
  }
  function planHydrate() {
    if (PLAN.hydrated) return;
    PLAN.hydrated = true;
    var p = PLAN.data;
    if (!p) return;
    PLAN.minutes = parseInt(p.minutes, 10) || 90;
    PLAN.schoolMin = parseInt(p.schoolMin, 10) || 45;
    PLAN.school = {};
    (p.school || []).forEach(function (d) { PLAN.school[d] = true; });
    PLAN.days = {};
    PLAN.pick = {};
    (p.days || []).forEach(function (d) {
      PLAN.days[d.date] = true;
      (d.items || []).forEach(function (it) { PLAN.pick[it.k] = true; });
    });
    (p.leftover || []).forEach(function (it) { PLAN.pick[it.k] = true; });
  }

  /* ---------- المواعيد الثابتة ---------- */
  function fixedList() { return (PLAN.data && PLAN.data.fixed instanceof Array) ? PLAN.data.fixed : []; }
  function fixedFor(iso) {
    var wd = dateOf(iso).getDay();
    return fixedList().filter(function (f) { return parseInt(f.day, 10) === wd; })
      .sort(function (a, b) { return String(a.time || "").localeCompare(String(b.time || "")); });
  }
  function fixedMinutes(iso) {
    var m = 0;
    fixedFor(iso).forEach(function (f) { m += (parseInt(f.mins, 10) || 0); });
    return m;
  }
  function fixedAdd() {
    var f = PLAN.fixed, title = String(f.title || "").trim();
    if (!title) { toast("اكتب اسم المحاضرة أو الحصة"); return; }
    if (!/^\d{1,2}:\d{2}$/.test(String(f.time || ""))) { toast("اكتب الوقت زي 18:00"); return; }
    if (!PLAN.data) PLAN.data = { v: 1, created: Date.now(), updated: Date.now(), minutes: PLAN.minutes, days: [], fixed: [] };
    PLAN.data.fixed = fixedList().slice();
    PLAN.data.fixed.push({
      id: "fx" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
      day: parseInt(f.day, 10) || 0, time: f.time, mins: Math.max(15, parseInt(f.mins, 10) || 90),
      title: title, subject: f.subject || ""
    });
    PLAN.data.updated = Date.now();
    PLAN.fixed = { day: f.day, time: f.time, mins: f.mins, title: "", subject: f.subject };
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتضاف في المواعيد الثابتة");
  }
  function fixedDel(id) {
    if (!PLAN.data) return;
    PLAN.data.fixed = fixedList().filter(function (f) { return f.id !== id; });
    PLAN.data.updated = Date.now();
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتمسح الموعد");
  }

  /* ---------- التوزيع ---------- */
  function planGenerate() {
    var items = catalog().filter(function (it) { return PLAN.pick[it.k]; });
    var days = planDays().filter(function (d) { return PLAN.days[d]; });
    if (!items.length) { toast("اختار عنصر واحد على الأقل"); return; }
    if (!days.length) { toast("اختار يوم واحد على الأقل"); return; }
    var cap = Math.max(30, parseInt(PLAN.minutes, 10) || 90);
    var capSchool = Math.max(15, parseInt(PLAN.schoolMin, 10) || 45);

    var bySub = {}, order = [];
    items.forEach(function (it) {
      var s = it.subject || "—";
      if (!bySub[s]) { bySub[s] = []; order.push(s); }
      bySub[s].push(it);
    });
    var seq = [], i = 0, more = true;
    while (more) {
      more = false;
      for (var s = 0; s < order.length; s++) {
        var q = bySub[order[s]];
        if (q[i]) { seq.push(q[i]); more = true; }
      }
      i++;
    }

    var out = fillDays(items, days.map(function (d) { return { date: d, items: [] }; }));
    var buckets = out.days, left = out.leftover;

    PLAN.data = {
      v: 1,
      created: (PLAN.data && PLAN.data.created) || Date.now(),
      updated: Date.now(),
      minutes: cap,
      schoolMin: capSchool,
      school: Object.keys(PLAN.school).filter(function (k) { return PLAN.school[k]; }).map(Number),
      fixed: fixedList().slice(),
      exams: planExams().slice(),
      days: buckets,
      leftover: left,
      over: left.length
    };
    planSave();
    renderPlan();
    renderTodayPlan();
    toast(left.length ? "الخطة اتعملت — بس فيه " + left.length + " مش لاقيين مكان" : "الخطة اتعملت ✓");
  }

  function planClear() {
    var fx = fixedList().slice();
    PLAN.data = fx.length
      ? {
        v: 1, created: Date.now(), updated: Date.now(), minutes: PLAN.minutes,
        schoolMin: PLAN.schoolMin,
        school: Object.keys(PLAN.school).filter(function (k) { return PLAN.school[k]; }).map(Number),
        days: [], fixed: fx, exams: planExams().slice()
      }
      : null;
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتمسحت الخطة");
  }

  function planLater(k, date) {
    var p = PLAN.data;
    if (!p) return;
    var days = p.days || [], from = -1, to = -1;
    days.forEach(function (d, i) { if (d.date === date) from = i; });
    if (from === -1) return;
    if (from + 1 < days.length) to = from + 1;
    if (to === -1) { toast("مفيش يوم بعده في خطتك — زوّد يوم من فوق"); return; }
    var idx = -1;
    (days[from].items || []).forEach(function (it, n) { if (it.k === k && idx === -1) idx = n; });
    if (idx === -1) return;
    var moved = days[from].items.splice(idx, 1)[0];
    days[to].items.push(moved);
    p.updated = Date.now();
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتأجل لـ " + dayLong(days[to].date));
  }

  function planDrop(k) {
    var p = PLAN.data;
    if (!p) return;
    (p.days || []).forEach(function (d) {
      d.items = (d.items || []).filter(function (it) { return it.k !== k; });
    });
    delete PLAN.pick[k];
    p.updated = Date.now();
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتشال من الخطة");
  }

  function planToggleDone(k) {
    toggleDone(planKeyDone(k));
    renderPlan();
    renderTodayPlan();
  }

  /* ---------- HTML ---------- */
  function planOpenBtn(it, small) {
    var cls = "btn btn-ghost" + (small ? " pi-btn" : "");
    if (it.kind === "tlec") {
      return '<button type="button" class="' + cls + '" data-plan-teacher="' + esc(it.subject) + '">المحاضرة</button>';
    }
    if (it.kind === "lecture") {
      return '<button type="button" class="' + cls + '" data-video-open="' + esc(it.id || "") + '">شوف</button>';
    }
    if (it.url) {
      return '<button type="button" class="' + cls + '" data-pdf="' + esc(it.url) + '" data-pdf-title="' + esc(it.title) + '">افتح</button>';
    }
    return '<button type="button" class="' + cls + '" data-plan-go="' + esc(it.subject || "") + '">الدرس</button>';
  }

  function planPickRow(it) {
    var on = !!PLAN.pick[it.k];
    var meta = (it.kind === "lecture" ? "محاضرة" : (it.kind === "tlec" ? "محاضرة " + (it.teacher || "") : "درس")) +
      " · تقدير " + minText(it.minutes);
    if (planDone(it.k)) meta += " · خلصته قبل كده";
    if (it.locked) {
      return '<div class="pick-row locked"><span class="pick-cb">•</span>' +
        '<span class="pick-main"><b dir="auto">' + esc(it.title) + '</b><span>' + esc(meta) + " · مقفولة من أستاذك</span></span>" +
        '<span class="pick-min">مقفولة</span></div>';
    }
    return '<button type="button" class="pick-row' + (on ? " on" : "") + '" data-pick="' + esc(it.k) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
      '<span class="pick-cb">' + (on ? "✓" : "") + "</span>" +
      '<span class="pick-main"><b dir="auto">' + esc(it.title) + "</b><span>" + esc(meta) + "</span></span>" +
      '<span class="pick-min">' + minText(it.minutes) + "</span></button>";
  }

  function planPickHTML() {
    var all = catalog();
    if (!all.length) return '<div class="plan-empty">لسه مفيش دروس أو محاضرات على المنصة — أول ما تنزل هتظهر هنا.</div>';
    var subs = [], seen = {};
    all.forEach(function (it) {
      if (seen[it.subject]) return;
      seen[it.subject] = 1;
      subs.push(it.subject);
    });
    var show = PLAN.subj === "all" ? subs : [PLAN.subj];
    var h = "";
    show.forEach(function (sid) {
      var list = all.filter(function (it) { return it.subject === sid; });
      if (!list.length) return;
      var nSel = list.filter(function (it) { return PLAN.pick[it.k]; }).length;
      h += '<div class="pick-sub"><span>' + esc(subjectName(sid)) +
        ' <span class="small">' + nSel + "/" + list.length + "</span></span>" +
        '<button type="button" class="btn btn-ghost pick-all" data-pick-all="' + esc(sid) + '">' +
        (nSel === list.length ? "شيل الكل" : "علّم الكل") + "</button></div>";
      var unit = "";
      list.forEach(function (it) {
        var u = it.kind === "tlec" ? "محاضرات أستاذك" : (it.kind === "lecture" ? "المحاضرات" : "وحدة " + (it.unit || "—"));
        if (u !== unit) { unit = u; h += '<div class="pick-unit">' + esc(u) + "</div>"; }
        h += planPickRow(it);
      });
    });
    return h || '<div class="plan-empty">مفيش دروس في المادة دي.</div>';
  }

  function planSubjChips() {
    var all = catalog(), subs = [], seen = {};
    all.forEach(function (it) {
      if (seen[it.subject]) return;
      seen[it.subject] = 1;
      subs.push(it.subject);
    });
    var h = '<button type="button" class="chip' + (PLAN.subj === "all" ? " active" : "") + '" data-plan-subj="all">كل المواد</button>';
    subs.forEach(function (sid) {
      h += '<button type="button" class="chip' + (PLAN.subj === sid ? " active" : "") + '" data-plan-subj="' + esc(sid) + '">' +
        esc(subjectName(sid)) + "</button>";
    });
    return h;
  }

  function planDayHTML() {
    var days = planDays(), nSel = 0;
    var h = '<p class="plan-hint" style="margin:0 0 8px">بتعمل إيه في الأسبوع؟ اختار أيام المدرسة — والباقي بيت.</p>';
    h += '<div class="chips">' + WD.map(function (w, i) {
      var on = !!PLAN.school[i];
      return '<button type="button" class="chip' + (on ? " active" : "") + '" data-school-day="' + i + '" aria-pressed="' + (on ? "true" : "false") + '">' + w + "</button>";
    }).join("") + "</div>";
    h += '<p class="plan-hint" style="margin:14px 0 6px">وقت المذاكرة في يوم البيت:</p>';
    h += '<div class="chips">' + [60, 90, 120, 180].map(function (m) {
      return '<button type="button" class="chip' + (PLAN.minutes === m ? " active" : "") + '" data-plan-min="' + m + '">' + m + " دقيقة</button>";
    }).join("") + "</div>";
    h += '<p class="plan-hint" style="margin:12px 0 6px">وفي يوم المدرسة (خفيف):</p>';
    h += '<div class="chips">' + [30, 45, 60].map(function (m) {
      return '<button type="button" class="chip' + (PLAN.schoolMin === m ? " active" : "") + '" data-plan-smin="' + m + '">' + m + " دقيقة</button>";
    }).join("") + "</div>";
    h += '<p class="plan-hint" style="margin:14px 0 6px">أنهي أيام هتذاكر فيها فعلًا؟</p>';
    h += '<div class="chips">' +
      '<button type="button" class="chip" data-days-quick="all">كل الأيام</button>' +
      '<button type="button" class="chip" data-days-quick="week">الأحد للخميس</button>' +
      '<button type="button" class="chip" data-days-quick="none">مسح</button></div>';
    h += '<div class="day-grid">' + days.map(function (d) {
      var dt = dateOf(d), on = !!PLAN.days[d], fx = fixedFor(d).length;
      if (on) nSel++;
      var tag = isSchoolDay(d) ? "مدرسة" : "بيت";
      return '<button type="button" class="day-btn' + (on ? " on" : "") + '" data-day="' + d + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        "<span>" + WD[dt.getDay()] + "</span>" +
        "<b>" + dt.getDate() + "/" + (dt.getMonth() + 1) + "</b>" +
        "<small>" + tag + (fx ? " · " + fx + " ثابت" : "") + "</small></button>";
    }).join("") + "</div>";
    h += '<p class="plan-hint" style="margin:12px 0 0">اخترت ' + nSel + " يوم من ١٤.</p>";
    return h;
  }

  function planFixedHTML() {
    var list = fixedList().slice().sort(function (a, b) {
      return (parseInt(a.day, 10) - parseInt(b.day, 10)) || String(a.time || "").localeCompare(String(b.time || ""));
    });
    var f = PLAN.fixed;
    var h = '<div class="form-grid" id="fx-form">' +
      '<label class="field"><span>اليوم</span><select id="fx-day">' + WD.map(function (w, i) {
        return '<option value="' + i + '"' + (parseInt(f.day, 10) === i ? " selected" : "") + ">" + w + "</option>";
      }).join("") + "</select></label>" +
      '<label class="field"><span>الوقت</span><input id="fx-time" type="time" value="' + esc(f.time) + '"></label>' +
      '<label class="field"><span>المدة (دقيقة)</span><input id="fx-mins" type="number" min="15" step="15" value="' + (parseInt(f.mins, 10) || 90) + '"></label>' +
      '<label class="field"><span>اسمها</span><input id="fx-title" placeholder="محاضرة البرمجة" value="' + esc(f.title) + '"></label>' +
      '<label class="field"><span>المادة</span><select id="fx-subject"><option value="">بدون مادة</option>' +
        (CONTENT.subjects || []).map(function (s) {
          return '<option value="' + esc(s.id) + '"' + (f.subject === s.id ? " selected" : "") + ">" + esc(s.name) + "</option>";
        }).join("") + "</select></label>" +
      '<div class="form-actions"><button type="button" class="btn btn-gold" id="fx-add">ضيف الموعد</button></div></div>';
    if (list.length) {
      h += '<div class="list" style="margin-top:12px">' + list.map(function (x) {
        return '<div class="row"><span class="row-ico">' + svg("timer") + "</span>" +
          '<span class="row-main"><b dir="auto">' + esc(x.title) + "</b><span>" + WD[parseInt(x.day, 10) || 0] +
            " · " + esc(x.time) + " · " + minText(x.mins) + (x.subject ? " · " + esc(subjectName(x.subject)) : "") + "</span></span>" +
          '<span class="row-end"><button type="button" class="btn btn-ghost pick-all" data-fx-del="' + esc(x.id) + '">امسح</button></span></div>';
      }).join("") + "</div>";
    } else {
      h += '<p class="plan-hint" style="margin-top:12px">مفيش مواعيد ثابتة. لو عندك محاضرة أو حصة في يوم معين كل أسبوع، ضيفها هنا وهتفضل مكانها في الجدول.</p>';
    }
    return h;
  }

  function planItemHTML(it, date) {
    var done = planDone(it.k);
    return '<div class="plan-item' + (done ? " done" : "") + '">' +
      '<button type="button" class="pick-cb" data-plan-done="' + esc(it.k) + '" aria-label="خلصت">' + (done ? "✓" : "") + "</button>" +
      '<span class="pi-main"><b dir="auto">' + esc(it.title) + "</b><span>" + esc(subjectName(it.subject)) +
        (it.unit ? " · وحدة " + esc(it.unit) : "") + (it.kind === "tlec" ? " · محاضرة " + it.no : "") +
        " · " + minText(it.minutes) + "</span></span>" +
      '<span class="pi-actions">' +
        '<button type="button" class="btn btn-ghost pi-btn" data-plan-study="' + esc(it.k) + '" data-plan-title="' + esc(it.title) + '">ذاكر</button>' +
        planOpenBtn(it, true) +
        '<button type="button" class="btn btn-ghost pi-btn" data-plan-later="' + esc(it.k) + '" data-plan-date="' + date + '">أجّل</button>' +
        '<button type="button" class="btn btn-ghost pi-btn" data-plan-drop="' + esc(it.k) + '">شيل</button></span></div>';
  }

  function planOutHTML() {
    var p = PLAN.data;
    if (!p || !(p.days || []).length) {
      return '<div class="plan-empty">لسه مفيش خطة. علّم اللي عليك، اختار الأيام، ودوس «اعمل الخطة».</div>';
    }
    var days = p.days, totalItems = 0, totalMin = 0, doneItems = 0, today = todayISO();
    days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        totalItems++;
        totalMin += (parseInt(it.minutes, 10) || 0);
        if (planDone(it.k)) doneItems++;
      });
    });
    var h = '<div class="plan-sum">' +
      '<span class="tag">' + totalItems + " عنصر</span>" +
      '<span class="tag soft">' + minText(totalMin) + " متراكم</span>" +
      '<span class="tag soft">خلصت ' + doneItems + " من " + totalItems + "</span>" +
      '<span class="tag soft">' + days.length + " يوم</span></div>";
    if ((p.leftover || []).length) {
      h += '<div class="plan-warn"><b>' + p.leftover.length + " عنصر لسه مش لاقيين مكان</b> — الأيام اللي اخترتها مش كفاية. زوّد يوم، أو زوّد وقت اليوم، وبعدين دوس «أعد التوزيع»." +
        '<div class="plan-left">' + p.leftover.map(function (it) {
          return '<span class="plan-left-i" dir="auto">' + esc(it.title) + "</span>";
        }).join("") + "</div></div>";
    }
    days.forEach(function (d) {
      var fx = fixedFor(d.date), items = d.items || [], sum = 0;
      items.forEach(function (it) { sum += (parseInt(it.minutes, 10) || 0); });
      fx.forEach(function (x) { sum += (parseInt(x.mins, 10) || 0); });
      h += '<div class="plan-day"><div class="plan-day-head"><b>' + dayLong(d.date) +
        (d.date === today ? " · النهاردة" : "") + "</b>" +
        '<span class="small">' + (examSoon(d.date) ? "مراجعة — امتحان " + esc(subjectName(examSoon(d.date).subject)) : (isSchoolDay(d.date) ? "يوم مدرسة" : "يوم بيت")) + " · " +
        (items.length ? items.length + " للمتراكم · " : "") + minText(sum) + "</span></div>";
      var exT = examToday(d.date), exR = examSoon(d.date);
      if (exT) {
        h += '<div class="plan-item fixed"><span class="tag">امتحان</span>' +
          '<span class="pi-main"><b dir="auto">امتحان ' + esc(subjectName(exT.subject)) + '</b><span>يوم الامتحان — مفيش دروس جديدة</span></span></div>';
      } else if (exR) {
        h += '<div class="plan-item fixed"><span class="tag">مراجعة</span>' +
          '<span class="pi-main"><b dir="auto">مراجعة لامتحان ' + esc(subjectName(exR.subject)) + '</b>' +
          '<span>راجع ملخصات المادة والغلطات قبل الامتحان</span></span>' +
          '<span class="pi-actions"><button type="button" class="btn btn-ghost pi-btn" data-plan-go="' + esc(exR.subject) + '">راجع</button></span></div>';
      }
      if (!items.length && !fx.length && !exT && !exR) h += '<div class="plan-item"><span class="pi-main"><b style="font-weight:500;color:var(--muted)">يوم فاضي</b></span></div>';
      fx.forEach(function (x) {
        h += '<div class="plan-item fixed"><span class="tag">ثابت</span>' +
          '<span class="pi-main"><b dir="auto">' + esc(x.title) + "</b><span>" + esc(x.time) + " · " + minText(x.mins) +
          (x.subject ? " · " + esc(subjectName(x.subject)) : "") + "</span></span></div>";
      });
      items.forEach(function (it) { h += planItemHTML(it, d.date); });
      h += "</div>";
    });
    return h;
  }

  function renderPlan() {
    var root = document.getElementById("plan-root");
    if (!root) return;
    planHydrate();
    var all = catalog(), nSel = 0, minSel = 0;
    all.forEach(function (it) {
      if (PLAN.pick[it.k]) { nSel++; minSel += it.minutes; }
    });
    var nDays = planDays().filter(function (d) { return PLAN.days[d]; }).length;
    var wrap = root.querySelector(".pick-wrap");
    var top = wrap ? wrap.scrollTop : 0;

    var h = '<div class="plan-step">' +
      '<div class="plan-step-head"><span class="plan-num">١</span><h2>اللي عليك (المتراكم)</h2></div>' +
      '<p class="plan-hint">علّم الدروس والمحاضرات اللي لسه مخلّصهاش. اللي علّمت عليه «خلصت» قبل كده بيظهر معاهم.</p>' +
      '<div class="chips">' + planSubjChips() + "</div>" +
      '<div class="pick-wrap">' + planPickHTML() + "</div>" +
      '<p class="plan-hint" style="margin:10px 0 0">مختار <b class="gold">' + nSel + "</b> عنصر · تقدير " + minText(minSel) +
      ' · <a class="block-link" href="#teachers">اختار أستاذك</a></p></div>';

    h += '<div class="plan-step">' +
      '<div class="plan-step-head"><span class="plan-num">٢</span><h2>الأيام اللي فاضي فيها</h2></div>' +
      '<p class="plan-hint">اختار الأيام اللي تقدر تذاكر فيها، وقد إيه وقت فاضي في اليوم.</p>' +
      planDayHTML() + "</div>";

    h += '<div class="plan-step">' +
      '<div class="plan-step-head"><span class="plan-num">٣</span><h2>مواعيدك الثابتة</h2></div>' +
      '<p class="plan-hint">محاضراتك أو حصصك اللي في نفس اليوم كل أسبوع. بتتحسب من وقت اليوم، وبتفضل مكانها — مش بتتأجل.</p>' +
      planFixedHTML() + "</div>";

    h += '<div class="plan-step">' +
      '<div class="plan-step-head"><span class="plan-num">٤</span><h2>امتحاناتك</h2></div>' +
      '<p class="plan-hint">ضيف مواعيد امتحاناتك، والخطة بتحجز الـ٣ أيام اللي قبل كل امتحان للمراجعة.</p>' +
      planExamHTML() + "</div>";

    h += '<div class="form-actions" style="margin:16px 0">' +
      '<button type="button" class="btn btn-gold" id="plan-gen"' + (nSel && nDays ? "" : " disabled") + ">" +
      svg("check") + " " + (PLAN.data && (PLAN.data.days || []).length ? "أعد التوزيع" : "اعمل الخطة") + "</button>" +
      (PLAN.data && (PLAN.data.days || []).length ? '<button type="button" class="btn btn-ghost" id="plan-late">أنا متأخر — وزّع اللي فات</button>' : "") +
      (PLAN.data ? '<button type="button" class="btn btn-ghost" id="plan-clear">امسح الخطة</button>' : "") +
      "</div>";

    h += '<div class="block"><div class="block-head"><h2>خطتك يوم بيوم</h2>' +
      '<a class="block-link" href="#home">خطة النهاردة</a></div>' + planOutHTML() + "</div>";

    root.innerHTML = h;
    var wrap2 = root.querySelector(".pick-wrap");
    if (wrap2) wrap2.scrollTop = top;
  }

  /* ---------- صفوف خطة النهاردة ---------- */
  function todayRowHTML(it) {
    var done = planDone(it.k);
    return '<div class="row">' +
      '<span class="row-ico">' + svg(it.kind === "lecture" ? "play" : "files") + "</span>" +
      '<span class="row-main"><b dir="auto">' + esc(it.title) + "</b><span>" + esc(subjectName(it.subject)) +
        (it.unit ? " · وحدة " + esc(it.unit) : "") + (it.kind === "tlec" ? " · محاضرة " + it.no : "") + "</span></span>" +
      '<span class="row-end" style="display:flex;gap:6px;align-items:center">' +
        planOpenBtn(it, true) +
        '<button type="button" class="btn btn-ghost pi-btn" data-plan-done="' + esc(it.k) + '">' + (done ? "✓ خلصت" : "خلصت") + "</button>" +
      "</span></div>";
  }

  /* ---------- أحداث ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest
      ? e.target.closest("[data-plan-subj],[data-pick],[data-pick-all],[data-day],[data-days-quick],[data-plan-min],[data-plan-smin],[data-school-day],#plan-gen,#plan-clear,[data-plan-done],[data-plan-later],[data-plan-drop],[data-plan-go],[data-plan-teacher],[data-plan-study],[data-fx-del],#fx-add,#plan-late,#ex-add,[data-ex-del]")
      : null;
    if (!t) return;

    if (t.hasAttribute("data-plan-subj")) { PLAN.subj = t.getAttribute("data-plan-subj"); renderPlan(); return; }

    if (t.hasAttribute("data-pick")) {
      var k = t.getAttribute("data-pick");
      if (PLAN.pick[k]) delete PLAN.pick[k]; else PLAN.pick[k] = true;
      renderPlan();
      return;
    }

    if (t.hasAttribute("data-pick-all")) {
      var sid = t.getAttribute("data-pick-all");
      var list = catalog().filter(function (it) { return it.subject === sid && !it.locked; });
      var every = list.length && list.every(function (it) { return PLAN.pick[it.k]; });
      list.forEach(function (it) {
        if (every) delete PLAN.pick[it.k]; else PLAN.pick[it.k] = true;
      });
      renderPlan();
      return;
    }

    if (t.hasAttribute("data-day")) {
      var d = t.getAttribute("data-day");
      if (PLAN.days[d]) delete PLAN.days[d]; else PLAN.days[d] = true;
      renderPlan();
      return;
    }

    if (t.hasAttribute("data-days-quick")) {
      var mode = t.getAttribute("data-days-quick");
      PLAN.days = {};
      if (mode !== "none") {
        planDays().forEach(function (iso) {
          var wd = dateOf(iso).getDay();
          if (mode === "all" || (mode === "week" && wd !== 5 && wd !== 6)) PLAN.days[iso] = true;
        });
      }
      renderPlan();
      return;
    }

    if (t.hasAttribute("data-plan-min")) { PLAN.minutes = parseInt(t.getAttribute("data-plan-min"), 10) || 90; renderPlan(); return; }
    if (t.hasAttribute("data-plan-smin")) { PLAN.schoolMin = parseInt(t.getAttribute("data-plan-smin"), 10) || 45; renderPlan(); return; }
    if (t.hasAttribute("data-school-day")) {
      var sd = t.getAttribute("data-school-day");
      if (PLAN.school[sd]) delete PLAN.school[sd]; else PLAN.school[sd] = true;
      renderPlan();
      return;
    }
    if (t.id === "plan-gen") { planGenerate(); return; }
    if (t.id === "plan-late") { planCatchUp(); return; }
    if (t.id === "ex-add") { examAdd(); return; }
    if (t.hasAttribute("data-ex-del")) { examDel(parseInt(t.getAttribute("data-ex-del"), 10)); return; }
    if (t.id === "plan-clear") {
      if (window.confirm("تمسح الخطة؟ المواعيد الثابتة هتفضل.")) planClear();
      return;
    }
    if (t.hasAttribute("data-plan-done")) { planToggleDone(t.getAttribute("data-plan-done")); return; }
    if (t.hasAttribute("data-plan-later")) { planLater(t.getAttribute("data-plan-later"), t.getAttribute("data-plan-date") || ""); return; }
    if (t.hasAttribute("data-plan-drop")) { planDrop(t.getAttribute("data-plan-drop")); return; }
    if (t.hasAttribute("data-plan-study")) {
      taskSet(t.getAttribute("data-plan-study"), t.getAttribute("data-plan-title") || "");
      return;
    }
    if (t.hasAttribute("data-plan-teacher")) {
      location.hash = "#teachers";
      renderTeachers();
      return;
    }
    if (t.hasAttribute("data-plan-go")) {
      SUM.open = t.getAttribute("data-plan-go");
      SUM.q = "";
      location.hash = "#summaries";
      renderSummaries();
      return;
    }
    if (t.hasAttribute("data-fx-del")) { fixedDel(t.getAttribute("data-fx-del")); return; }
    if (t.id === "fx-add") { fixedAdd(); return; }
  });

  document.addEventListener("input", function (e) {
    var id = e.target && e.target.id;
    if (!id || id.indexOf("fx-") !== 0) return;
    var v = e.target.value;
    if (id === "fx-day") PLAN.fixed.day = parseInt(v, 10) || 0;
    else if (id === "fx-time") PLAN.fixed.time = v;
    else if (id === "fx-mins") PLAN.fixed.mins = parseInt(v, 10) || 90;
    else if (id === "fx-title") PLAN.fixed.title = v;
    else if (id === "fx-subject") PLAN.fixed.subject = v;
  });

  document.addEventListener("change", function (e) {
    var id = e.target && e.target.id;
    if (!id || id.indexOf("fx-") !== 0) return;
    var v = e.target.value;
    if (id === "fx-day") PLAN.fixed.day = parseInt(v, 10) || 0;
    else if (id === "fx-time") PLAN.fixed.time = v;
    else if (id === "fx-mins") PLAN.fixed.mins = parseInt(v, 10) || 90;
    else if (id === "fx-title") PLAN.fixed.title = v;
    else if (id === "fx-subject") PLAN.fixed.subject = v;
  });

  /* ================= أساتذتي ================= */
  /* أستاذ المنصة اللي الطالب اختاره قبل كده (بيانات قديمة)، لسه بتتقرا وبتتعرض بلطف */
  var TCH_KEY = "rafiq.teachers.v1";
  var TCH = { sel: {} };
  /* أساتذة الطالب اللي بيضيفهم بنفسه — بتتحفظ في مستند users/{uid} */
  var MT_KEY = "rafiq.myteachers.v1";
  var MT = { list: [], stamp: 0, edit: "", form: null, msg: "", err: false };

  var MT_MODES = [["online", "أونلاين"], ["center", "سنتر"], ["private", "حصة خصوصي"]];

  function mtModeLabel(m) {
    for (var i = 0; i < MT_MODES.length; i++) if (MT_MODES[i][0] === m) return MT_MODES[i][1];
    return MT_MODES[0][1];
  }
  function mtId() { return "mt" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function mtNum(v, def) { var n = parseInt(v, 10); return isFinite(n) ? n : def; }

  /* تنضيف أي ليستة جاية من التخزين أو من السيرفر، أي شكل غلط بيتشال بدل ما يكسر الصفحة */
  function mtClean(list) {
    var out = [];
    if (!(list instanceof Array)) return out;
    list.forEach(function (t) {
      if (!t || typeof t !== "object") return;
      var name = String(t.name == null ? "" : t.name).trim();
      if (!name) return;
      var total = mtNum(t.total, 0); if (total < 0) total = 0; if (total > 999) total = 999;
      var at = mtNum(t.at, 0); if (at < 0) at = 0; if (at > total) at = total;
      var mode = MT_MODES[0][0];
      MT_MODES.forEach(function (m) { if (m[0] === t.mode) mode = m[0]; });
      out.push({
        id: String(t.id || mtId()), name: name, subject: String(t.subject || ""),
        mode: mode, total: total, at: at, updatedAt: mtNum(t.updatedAt, 0)
      });
    });
    return out;
  }

  function mtWriteLocal() {
    try { localStorage.setItem(MT_KEY, JSON.stringify({ list: MT.list, stamp: MT.stamp })); } catch (e) {}
  }
  function mtLoad() {
    try {
      var raw = localStorage.getItem(MT_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.list instanceof Array) { MT.list = mtClean(d.list); MT.stamp = mtNum(d.stamp, 0); }
      }
    } catch (e) { MT.list = []; MT.stamp = 0; }
    MT.list = MT.list || [];
  }
  /* الحفظ: الجهاز أول، وبعدها مستند الطالب نفسه */
  function mtSave() {
    MT.stamp = Date.now();
    mtWriteLocal();
    if (window.RAFIQ && window.RAFIQ.onMyTeachersChange) window.RAFIQ.onMyTeachersChange(MT.list, MT.stamp);
    renderTeachers();
  }
  function mtFind(id) {
    for (var i = 0; i < MT.list.length; i++) if (MT.list[i].id === id) return MT.list[i];
    return null;
  }

  function tchStore() {
    try { localStorage.setItem(TCH_KEY, JSON.stringify(TCH.sel || {})); } catch (e) {}
  }
  function tchSave() {
    tchStore();
    if (window.RAFIQ && window.RAFIQ.onTeachersChange) window.RAFIQ.onTeachersChange(TCH.sel);
  }
  function tchLoad() {
    try {
      var raw = localStorage.getItem(TCH_KEY);
      if (raw) TCH.sel = JSON.parse(raw) || {};
    } catch (e) { TCH.sel = {}; }
    TCH.sel = TCH.sel || {};
  }
  function teacherList(sid) {
    return (CONTENT.teachers || []).filter(function (t) { return t.subject === sid; });
  }
  function myTeacher(sid) {
    var sel = TCH.sel[sid];
    if (!sel || !sel.tid) return null;
    var list = teacherList(sid);
    for (var i = 0; i < list.length; i++) if (list[i].id === sel.tid) return list[i];
    return null;
  }
  function fmtTime(t) {
    var p = String(t || "").split(":");
    if (p.length < 2) return "";
    var h = parseInt(p[0], 10), mm = p[1];
    var ap = h < 12 ? "ص" : "م";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + mm + " " + ap;
  }
  function teacherTimes(t) {
    var list = (t && t.times instanceof Array ? t.times : []).filter(Boolean).map(fmtTime).filter(Boolean);
    return list.join(" و ");
  }
  function teacherLectures(t) {
    return (t && t.lectures ? t.lectures.slice() : []).sort(function (a, b) {
      return (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0);
    });
  }
  function teacherPos(sid) {
    var s = TCH.sel[sid];
    return s ? (parseInt(s.at, 10) || 0) : 0;
  }
  function tchSetPos(sid, n) {
    var t = myTeacher(sid);
    var total = t ? teacherLectures(t).length : 0;
    var v = Math.max(0, Math.min(total, parseInt(n, 10) || 0));
    TCH.sel[sid] = { tid: TCH.sel[sid] ? TCH.sel[sid].tid : "", at: v };
    tchSave();
    renderTeachers();
    renderPlan();
    renderTodayPlan();
  }
  function tchClear(sid) {
    var t = myTeacher(sid);
    var nm = t ? t.name : "الأستاذ القديم";
    if (!window.confirm("تمسح " + nm + " من أساتذتك؟")) return;
    delete TCH.sel[sid];
    tchSave();
    MT.msg = "اتمسح " + nm + ".";
    MT.err = false;
    renderTeachers();
    renderPlan();
    renderTodayPlan();
  }
  /* أساتذة المنصة اللي الطالب كان مختارهم — بنعرضهم زي ما هما بدل ما نضيّعهم */
  function legacyTeachers() {
    var out = [];
    Object.keys(TCH.sel || {}).forEach(function (sid) {
      var sel = TCH.sel[sid];
      if (!sel || !sel.tid) return;
      var t = myTeacher(sid);
      var total = t ? teacherLectures(t).length : 0;
      var at = teacherPos(sid);
      if (total && at > total) at = total;
      out.push({
        sid: sid, tid: sel.tid, name: t ? t.name : "", total: total, at: at,
        times: t ? teacherTimes(t) : "", gone: !t
      });
    });
    return out;
  }

  /* ---------- الفورم (إضافة / تعديل) ---------- */
  function mtFormHTML() {
    var subs = subjectsList();
    var f = MT.form;
    if (!f) f = { name: "", subject: (subs[0] || {}).id || "", mode: "online", total: "", at: "" };
    if (subs.length && !subs.some(function (s) { return s.id === f.subject; })) f.subject = subs[0].id;
    var editing = !!MT.edit;
    var h = '<form class="mt-form" id="mt-form" novalidate>' +
      '<div class="mt-form-title"><b>' + (editing ? "تعديل أستاذك" : "ضيف أستاذك") + "</b>" +
      '<span class="small">' + (editing ? "عدّل اللي عايزه واضغط حفظ" : "بيتحفظ على حسابك، ومش بيظهر لحد تاني") + "</span></div>" +
      '<label class="field"><span>اسم الأستاذ</span>' +
        '<input id="mt-name" dir="auto" maxlength="60" autocomplete="off" placeholder="أ/ محمد عبد الله" value="' + esc(f.name) + '"></label>' +
      '<label class="field"><span>المادة</span><select id="mt-subject">' + subs.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (f.subject === s.id ? " selected" : "") + ">" + esc(s.name) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="field"><span>نوع الحصة</span><select id="mt-mode">' + MT_MODES.map(function (m) {
        return '<option value="' + m[0] + '"' + (f.mode === m[0] ? " selected" : "") + ">" + esc(m[1]) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="field"><span>عدد المحاضرات اللي نزّلها</span>' +
        '<input id="mt-total" type="number" inputmode="numeric" min="0" max="999" step="1" placeholder="12" value="' + esc(f.total) + '"></label>' +
      '<label class="field"><span>واصل لمحاضرة رقم كام</span>' +
        '<input id="mt-at" type="number" inputmode="numeric" min="0" max="999" step="1" placeholder="3" value="' + esc(f.at) + '"></label>' +
      '<div class="form-actions mt-actions">' +
        '<button type="submit" class="btn btn-gold" id="mt-save">' + (editing ? "احفظ التعديل" : "ضيف الأستاذ") + "</button>" +
        (editing ? '<button type="button" class="btn btn-ghost" id="mt-cancel">إلغاء</button>' : "") +
      "</div>" +
      (MT.msg ? '<div class="form-msg ' + (MT.err ? "err" : "ok") + '">' + esc(MT.msg) + "</div>" : "") +
      "</form>";
    return h;
  }

  function mtReadForm() {
    var box = document.getElementById("mt-form");
    if (!box) return null;
    var g = function (id) { var el = document.getElementById(id); return el ? el.value : ""; };
    return {
      name: String(g("mt-name") || "").trim(), subject: g("mt-subject"),
      mode: g("mt-mode"), total: g("mt-total"), at: g("mt-at")
    };
  }

  function mtSubmit() {
    var f = mtReadForm();
    if (!f) return;
    MT.msg = "";
    MT.err = false;
    if (!f.name) { MT.err = true; MT.msg = "اكتب اسم الأستاذ الأول."; MT.form = f; renderTeachers(); return; }
    if (f.name.length > 60) f.name = f.name.slice(0, 60);
    var okSubj = subjectsList().some(function (s) { return s.id === f.subject; });
    if (!okSubj) { MT.err = true; MT.msg = "اختار المادة من موادك."; MT.form = f; renderTeachers(); return; }
    var total = mtNum(f.total, 0);
    if (!(total >= 0)) total = 0;
    if (total > 999) total = 999;
    var at = mtNum(f.at, 0);
    if (!(at >= 0)) at = 0;
    var note = "";
    if (at > total) { at = total; note = "خليتها «واصل لمحاضرة " + at + "» لأن عدد المحاضرات " + total + "."; }
    var mode = MT_MODES[0][0];
    MT_MODES.forEach(function (m) { if (m[0] === f.mode) mode = m[0]; });
    var now = Date.now();
    if (MT.edit) {
      var t = mtFind(MT.edit);
      if (!t) { MT.edit = ""; MT.form = null; MT.err = true; MT.msg = "مش لاقي الأستاذ ده — جرّب تحدّث الصفحة."; renderTeachers(); return; }
      t.name = f.name; t.subject = f.subject; t.mode = mode; t.total = total; t.at = at; t.updatedAt = now;
      MT.edit = "";
      MT.form = null;
      MT.msg = "اتحفظ تعديل " + f.name + " ✓" + (note ? " " + note : "");
      mtSave();
      toast("اتحفظ تعديل أستاذك ✓");
      return;
    }
    MT.list.push({ id: mtId(), name: f.name, subject: f.subject, mode: mode, total: total, at: at, updatedAt: now });
    MT.form = { name: "", subject: f.subject, mode: mode, total: "", at: "" };
    MT.msg = "اتضاف " + f.name + " ✓" + (note ? " " + note : "");
    mtSave();
    toast("اتضاف " + f.name + " ✓");
  }

  function mtEditStart(id) {
    var t = mtFind(id);
    if (!t) return;
    MT.edit = id;
    MT.form = { name: t.name, subject: t.subject, mode: t.mode, total: t.total, at: t.at };
    MT.msg = "";
    MT.err = false;
    renderTeachers();
    var el = document.getElementById("mt-name");
    if (el) { try { el.focus(); } catch (e) {} }
    var box = document.getElementById("tch-root");
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: "start" }); } catch (e) {} }
  }

  function mtCancel() {
    MT.edit = "";
    MT.form = null;
    MT.msg = "";
    MT.err = false;
    renderTeachers();
  }

  function mtDelete(id) {
    var t = mtFind(id);
    if (!t) return;
    if (!window.confirm("تحذف " + t.name + " من أساتذتك؟")) return;
    MT.list = MT.list.filter(function (x) { return x.id !== id; });
    if (MT.edit === id) { MT.edit = ""; MT.form = null; }
    MT.msg = "اتمسح " + t.name + ".";
    MT.err = false;
    mtSave();
    toast("اتمسح " + t.name);
  }

  function mtSetAt(id, v) {
    var t = mtFind(id);
    if (!t) return;
    var at = mtNum(v, 0);
    if (!(at >= 0)) at = 0;
    if (at > t.total) at = t.total;
    if (at === t.at) return;
    t.at = at;
    t.updatedAt = Date.now();
    mtSave();
    toast("واصل لمحاضرة " + at + (t.total ? " من " + t.total : ""));
  }

  function mtPosText(t) {
    return "واصل لمحاضرة <b>" + t.at + "</b>" + (t.total ? " من " + t.total : "");
  }

  function mtCardHTML(t) {
    var pct = t.total ? Math.round((t.at / t.total) * 100) : 0;
    return '<div class="mt-card">' +
      '<div class="mt-head"><b dir="auto">' + esc(t.name) + "</b>" +
        '<span class="mt-mode ' + esc(t.mode) + '">' + esc(mtModeLabel(t.mode)) + "</span></div>" +
      '<div class="mt-pos"><span class="mt-pos-txt">' + mtPosText(t) + "</span>" +
        '<label class="mt-pos-l">عدّل لـ' +
        '<input type="number" inputmode="numeric" min="0" max="' + t.total + '" step="1" value="' + t.at +
          '" data-mt-at="' + esc(t.id) + '" aria-label="واصل لمحاضرة رقم"></label></div>' +
      '<div class="mt-bar">' + barHTML(t.at, t.total) + "</div>" +
      '<div class="mt-foot"><span class="small">' +
        (t.total ? "خلصت " + pct + "% من محاضراته" : "لسه محددتش عدد المحاضرات") + "</span>" +
        '<span class="mt-actions">' +
          '<button type="button" class="btn btn-ghost" data-mt-edit="' + esc(t.id) + '">تعديل</button>' +
          '<button type="button" class="btn btn-ghost" data-mt-del="' + esc(t.id) + '">امسح</button>' +
        "</span></div></div>";
  }

  function mtLegacyCardHTML(l) {
    var h = '<div class="mt-card mt-legacy">' +
      '<div class="mt-head"><b dir="auto">' + esc(l.name || "أستاذ من المنصة") + "</b>" +
        '<span class="tag soft">من المنصة</span></div>';
    if (l.total) {
      h += '<div class="mt-pos"><span class="mt-pos-txt">واصل لمحاضرة <b>' + l.at + "</b> من " + l.total + "</span>" +
        (l.gone ? "" : '<label class="mt-pos-l">عدّل لـ' +
          '<input type="number" inputmode="numeric" min="0" max="' + l.total + '" step="1" value="' + l.at +
          '" data-tch-at="' + esc(l.sid) + '" aria-label="واصل لمحاضرة رقم"></label>') + "</div>" +
        '<div class="mt-bar">' + barHTML(l.at, l.total) + "</div>";
    } else {
      h += '<p class="mt-note">واصل لمحاضرة <b>' + l.at + "</b>" +
        (l.times ? " · بتنزل " + esc(l.times) : "") + "</p>";
    }
    h += '<div class="mt-foot"><span class="small">' +
      (l.gone ? "الأستاذ ده مش متاح على المنصة دلوقتي، امسحه وضيف أستاذك." : "أستاذ اخترته قبل كده من أساتذة المنصة.") +
      '</span><span class="mt-actions">' +
        '<button type="button" class="btn btn-ghost" data-mt-legacy-del="' + esc(l.sid) + '">امسح</button>' +
      "</span></div></div>";
    return h;
  }

  function renderTeachers() {
    var root = document.getElementById("tch-root");
    if (!root) return;
    var subs = subjectsList();
    if (!subs.length) {
      root.innerHTML = '<div class="plan-empty">اختار مسارك الأول من «حسابي» عشان نعرف موادك.</div>';
      return;
    }
    MT.list = mtClean(MT.list);
    var legacy = legacyTeachers();
    var order = [], extra = [];
    subs.forEach(function (s) { order.push(s.id); });
    MT.list.concat(legacy).forEach(function (t) {
      var sid = t.subject || t.sid || "";
      if (order.indexOf(sid) === -1 && extra.indexOf(sid) === -1) extra.push(sid);
    });
    var all = order.concat(extra);
    var groups = "", empties = [], count = 0;
    all.forEach(function (sid) {
      var mine = MT.list.filter(function (t) { return t.subject === sid; });
      var old = legacy.filter(function (l) { return l.sid === sid; });
      var label = subjectName(sid) || "من غير مادة";
      if (!mine.length && !old.length) {
        if (order.indexOf(sid) !== -1) empties.push(label);
        return;
      }
      count += mine.length + old.length;
      groups += '<div class="mt-group-wrap"><div class="mt-group"><b>' + esc(label) + "</b>" +
        '<span class="small">' + (mine.length + old.length) + " أستاذ</span></div>" +
        '<div class="mt-grid">' + mine.map(mtCardHTML).join("") + old.map(mtLegacyCardHTML).join("") + "</div></div>";
    });
    var h = mtFormHTML();
    if (!count) {
      h += '<div class="plan-empty">لسه مضفتش أستاذ — اكتب اسم أستاذك فوق، واختار مادته ونوع الحصة، وهيتحفظ على حسابك.</div>';
    } else {
      h += groups;
    }
    if (empties.length) h += '<p class="mt-note">لسه مفيش أستاذ في: ' + esc(empties.join(" · ")) + "</p>";
    root.innerHTML = h;
  }

  /* محاضرات أستاذ المنصة = اللي الطالب لسه عليه من موقعه في المادة */
  function teacherItems() {
    var out = [];
    (CONTENT.teachers || []).forEach(function (t) {
      var sel = TCH.sel[t.subject];
      if (!sel || sel.tid !== t.id) return;
      var at = parseInt(sel.at, 10) || 0;
      teacherLectures(t).forEach(function (l) {
        var no = parseInt(l.no, 10) || 0;
        if (no <= at) return;
        out.push({
          k: "tl:" + t.id + ":" + no, kind: "tlec", tid: t.id, no: no,
          subject: t.subject, unit: "", teacher: t.name,
          title: l.title || ("محاضرة " + no), locked: !!l.locked, minutes: MIN_LECTURE
        });
      });
    });
    return out;
  }

  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || f.id !== "mt-form") return;
    e.preventDefault();
    mtSubmit();
  });

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest
      ? e.target.closest("#mt-cancel,[data-mt-edit],[data-mt-del],[data-mt-legacy-del]") : null;
    if (!el) return;
    if (el.id === "mt-cancel") { mtCancel(); return; }
    if (el.hasAttribute("data-mt-edit")) { mtEditStart(el.getAttribute("data-mt-edit")); return; }
    if (el.hasAttribute("data-mt-del")) { mtDelete(el.getAttribute("data-mt-del")); return; }
    if (el.hasAttribute("data-mt-legacy-del")) { tchClear(el.getAttribute("data-mt-legacy-del")); return; }
  });

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || !el.id || el.id.indexOf("mt-") !== 0) return;
    if (!MT.form) MT.form = { name: "", subject: "", mode: "online", total: "", at: "" };
    if (el.id === "mt-name") MT.form.name = el.value;
    else if (el.id === "mt-subject") MT.form.subject = el.value;
    else if (el.id === "mt-mode") MT.form.mode = el.value;
    else if (el.id === "mt-total") MT.form.total = el.value;
    else if (el.id === "mt-at") MT.form.at = el.value;
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    if (el.hasAttribute("data-mt-at")) { mtSetAt(el.getAttribute("data-mt-at"), el.value); return; }
    if (el.hasAttribute("data-tch-at")) { tchSetPos(el.getAttribute("data-tch-at"), el.value); }
  });

  /* ================= أنا متأخر: توزيع اللي فات ================= */
  function fillDays(items, buckets) {
    var queues = {}, subs = [];
    items.forEach(function (it) {
      var s = it.subject || "—";
      if (!queues[s]) { queues[s] = []; subs.push(s); }
      queues[s].push(it);
    });
    var left = [];
    buckets.forEach(function (b) {
      var capLeft = dayCap(b.date) - fixedMinutes(b.date);
      if (examSoon(b.date) || examToday(b.date)) capLeft = 0;
      var guard = 0;
      while (guard++ < 60) {
        var pick = null;
        for (var i = 0; i < subs.length; i++) {
          var q = queues[subs[i]];
          if (q.length && q[0].minutes <= capLeft) { pick = q; break; }
        }
        if (!pick) {
          if (!b.items.length && !isSchoolDay(b.date) && capLeft > 0) {
            var small = null, sm = Infinity;
            subs.forEach(function (sk) {
              var qq = queues[sk];
              if (qq.length && qq[0].minutes < sm) { sm = qq[0].minutes; small = qq; }
            });
            pick = small;
          }
          if (!pick) break;
        }
        var chosen = pick.shift();
        b.items.push(chosen);
        capLeft -= chosen.minutes;
        subs.push(subs.shift());
      }
    });
    subs.forEach(function (sk) { left = left.concat(queues[sk]); });
    return { days: buckets, leftover: left };
  }

  function planCatchUp() {
    var p = PLAN.data;
    if (!p || !(p.days || []).length) { toast("اعمل خطة الأول"); return; }
    var t = todayISO(), moved = 0, pool = [];
    p.days.forEach(function (d) {
      if (d.date >= t) return;
      d.items = (d.items || []).filter(function (it) {
        if (planDone(it.k)) return true;
        pool.push(it);
        moved++;
        return false;
      });
    });
    p.days.forEach(function (d) {
      if (d.date < t) return;
      (d.items || []).forEach(function (it) { if (!planDone(it.k)) pool.push(it); });
      d.items = [];
    });
    var future = p.days.filter(function (d) { return d.date >= t; });
    if (!future.length) { toast("مفيش أيام جاية في خطتك — زوّد أيام"); return; }
    var out = fillDays(pool, future);
    p.days = p.days.filter(function (d) { return d.date < t; }).concat(out.days);
    p.leftover = out.leftover;
    p.over = out.leftover.length;
    p.updated = Date.now();
    planSave();
    renderPlan();
    renderTodayPlan();
    toast(moved ? "اتوزّع " + moved + " على الأيام الجاية" : "مفيش حاجة فاتت — كله ماشي");
  }

  /* ================= مواعيد الامتحانات ================= */
  function planExams() { return (PLAN.data && PLAN.data.exams instanceof Array) ? PLAN.data.exams : []; }
  function examDiff(iso) {
    var hit = null, best = 99;
    planExams().forEach(function (e) {
      if (!e || !e.date) return;
      var d0 = dateOf(e.date), diff = Math.round((d0 - dateOf(iso)) / 86400000);
      if (diff >= 0 && diff < best) { best = diff; hit = e; }
    });
    return hit ? { exam: hit, diff: best } : null;
  }
  function examSoon(iso) {
    var d = examDiff(iso);
    return d && d.diff >= 1 && d.diff <= 2 ? d.exam : null;
  }
  function examToday(iso) {
    var d = examDiff(iso);
    return d && d.diff === 0 ? d.exam : null;
  }
  function examAdd() {
    var sel = document.getElementById("ex-subject");
    var dt = document.getElementById("ex-date");
    if (!sel || !dt || !dt.value) { toast("اختار المادة والتاريخ"); return; }
    if (!PLAN.data) PLAN.data = { v: 1, created: Date.now(), updated: Date.now(), minutes: PLAN.minutes, days: [], fixed: [] };
    PLAN.data.exams = planExams().slice();
    PLAN.data.exams.push({ subject: sel.value, date: dt.value });
    PLAN.data.updated = Date.now();
    planSave();
    renderPlan();
    renderTodayPlan();
    toast("اتضاف ميعاد الامتحان");
  }
  function examDel(i) {
    if (!PLAN.data) return;
    PLAN.data.exams = planExams().filter(function (e, n) { return n !== i; });
    planSave();
    renderPlan();
    renderTodayPlan();
  }
  function planExamHTML() {
    var list = planExams().slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var today = todayISO();
    var h = '<div class="form-grid" id="ex-form">' +
      '<label class="field"><span>المادة</span><select id="ex-subject">' + (CONTENT.subjects || []).map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="field"><span>تاريخ الامتحان</span><input id="ex-date" type="date"></label>' +
      '<div class="form-actions"><button type="button" class="btn btn-gold" id="ex-add">ضيف الامتحان</button></div></div>';
    if (list.length) {
      h += '<div class="list" style="margin-top:12px">' + list.map(function (e, i) {
        var d0 = dateOf(e.date), diff = Math.round((d0 - dateOf(today)) / 86400000);
        var when = diff > 0 ? "بعد " + diff + " يوم" : (diff === 0 ? "النهاردة" : "فات");
        return '<div class="row"><span class="row-ico">' + svg("exam") + "</span>" +
          '<span class="row-main"><b dir="auto">' + esc(subjectName(e.subject)) + "</b><span>" + dayLong(e.date) + " · " + when + "</span></span>" +
          '<span class="row-end"><button type="button" class="btn btn-ghost pick-all" data-ex-del="' + i + '">امسح</button></span></div>';
      }).join("") + "</div>";
      h += '<p class="plan-hint" style="margin-top:10px">الـ٣ أيام اللي قبل كل امتحان بتتحجز للمراجعة — مفيش دروس جديدة فيها.</p>';
    } else {
      h += '<p class="plan-hint" style="margin-top:12px">ضيف مواعيد امتحاناتك، والخطة هتحجز لك أيام مراجعة قبل كل امتحان.</p>';
    }
    return h;
  }

  /* ================= مراجعة الغلطات (٣ أيام / أسبوع) ================= */
  var MREV = { i: 0, show: false, list: [] };
  var DAY3 = 3 * 86400000, DAY7 = 7 * 86400000;

  function dueMistakes() {
    var now = Date.now();
    return (S.mistakes || []).filter(function (m) { return m && (m.due || 0) <= now; });
  }
  function mistakeById(id) {
    var out = null;
    (S.mistakes || []).forEach(function (m) { if (m.id === id) out = m; });
    return out;
  }
  function startMistakeReview() {
    MREV.list = dueMistakes().slice(0, 20);
    MREV.i = 0;
    MREV.show = false;
    renderMistakes();
  }
  function mrevAnswer(ok) {
    var m = MREV.list[MREV.i];
    if (!m) return;
    if (ok) {
      if ((m.stage || 1) >= 2) {
        S.mistakes = (S.mistakes || []).filter(function (x) { return x.id !== m.id; });
      } else {
        m.stage = 2;
        m.due = Date.now() + DAY7;
      }
    } else {
      m.stage = 1;
      m.due = Date.now() + DAY3;
    }
    MREV.show = false;
    MREV.i++;
    save();
    commitResults();
    renderMistakes();
    if (MREV.i >= MREV.list.length) {
      toast("خلصت مراجعة الغلطات ✓");
      MREV.list = [];
      renderMistakes();
    }
  }
  function mrevHTML() {
    if (!MREV.list.length) return "";
    var m = MREV.list[MREV.i];
    if (!m) return "";
    var h = '<div class="rev-card"><div class="rev-top"><span class="tag">مراجعة غلطات</span>' +
      '<span class="small">' + (MREV.i + 1) + " من " + MREV.list.length + "</span></div>" +
      '<p class="rev-q" dir="auto">' + esc(m.q) + "</p>";
    if (!MREV.show) {
      h += '<div class="rev-actions"><button type="button" class="btn btn-gold" data-mrev-show="1">وريني الإجابة</button>' +
        '<button type="button" class="btn btn-ghost" data-mrev-skip="1">مش فاكرها</button></div>';
    } else {
      h += '<div class="rev-ans"><span>الإجابة الصح</span><b dir="auto">' + esc(m.right || "") + "</b>" +
        (m.mine ? '<em>اجابتك وقتها: ' + esc(m.mine) + "</em>" : "") + "</div>" +
        '<div class="rev-actions">' +
          '<button type="button" class="btn btn-gold" data-mrev-ok="1">افتكرتها ✓</button>' +
          '<button type="button" class="btn btn-ghost" data-mrev-no="1">لسه محتاج أراجعها</button>' +
        "</div>";
    }
    h += "</div>";
    return h;
  }

  /* ================= المؤقت مربوط بالخطة ================= */
  function taskSet(k, title) {
    S.task = { k: k, title: title || "" };
    save();
    location.hash = "#study";
    paintTask();
    if (!T.running) timerStart();
    toast("المؤقت شغال على: " + (title || "الدرس"));
  }
  function taskDone() {
    if (!S.task) return;
    toggleDone(S.task.k);
    S.task = null;
    save();
    paintTask();
    toast("تمام — اتعلّم إنك خلصته ✓");
  }
  function paintTask() {
    var box = document.getElementById("study-task");
    if (!box) return;
    if (!S.task) {
      box.innerHTML = '<div class="task-box empty-task"><span>مفيش درس مربوط بالمؤقت. ابدأ من خطة النهاردة أو خطة المتراكم.</span></div>';
      return;
    }
    box.innerHTML = '<div class="task-box"><span class="tag">بتذاكر</span>' +
      '<b dir="auto">' + esc(S.task.title || "درس") + "</b>" +
      '<button type="button" class="btn btn-ghost" id="task-done">خلصته ✓</button>' +
      '<button type="button" class="btn btn-ghost" id="task-clear">شيل</button></div>';
    var d = document.getElementById("task-done");
    if (d) d.addEventListener("click", taskDone);
    var c = document.getElementById("task-clear");
    if (c) c.addEventListener("click", function () { S.task = null; save(); paintTask(); });
  }

  /* ================= تذكير النهاردة ================= */
  var RKEY = "rafiq.remind.v1";
  var REM = { time: "16:00", on: false, last: "" };
  try { var rraw = localStorage.getItem(RKEY); if (rraw) REM = Object.assign(REM, JSON.parse(rraw)); } catch (e) {}

  function remSave() { try { localStorage.setItem(RKEY, JSON.stringify(REM)); } catch (e) {} }

  function todayPlanText() {
    var p = PLAN.data, t = todayISO(), lines = [];
    var fx = fixedFor(t);
    fx.forEach(function (x) { lines.push("• " + x.title + " — " + x.time); });
    if (p && (p.days || []).length) {
      var day = null;
      p.days.forEach(function (d) { if (d.date === t) day = d; });
      if (day) (day.items || []).forEach(function (it) {
        lines.push("• " + it.title + " (" + subjectName(it.subject) + ")");
      });
    }
    var due = dueMistakes().length;
    if (due) lines.push("• مراجعة " + due + " غلطة");
    if (!lines.length) lines.push("• مفيش حاجة متسجلة النهاردة — افتح المنصة واعمل خطتك");
    return "خطة النهاردة — رفيق البكالوريا\n" + lines.join("\n");
  }
  function shareWhatsApp() {
    window.open("https://wa.me/?text=" + encodeURIComponent(todayPlanText()), "_blank");
  }
  function shareTelegram() {
    window.open("https://t.me/share/url?url=" + encodeURIComponent(location.origin + location.pathname) +
      "&text=" + encodeURIComponent(todayPlanText()), "_blank");
  }
  function remAsk() {
    if (!("Notification" in window)) { toast("المتصفح ده مش بيدعم الإشعارات"); return; }
    Notification.requestPermission().then(function (p) {
      REM.on = p === "granted";
      remSave();
      renderReminder();
      toast(REM.on ? "الإشعارات اتفعّلت" : "الإشعارات متقفلوش");
    });
  }
  function remTick() {
    if (!REM.on || !("Notification" in window) || Notification.permission !== "granted") return;
    var now = new Date();
    var hhmm = (now.getHours() < 10 ? "0" : "") + now.getHours() + ":" + (now.getMinutes() < 10 ? "0" : "") + now.getMinutes();
    var today = todayISO();
    if (hhmm >= REM.time && REM.last !== today) {
      REM.last = today;
      remSave();
      try { new Notification("خطة النهاردة — رفيق البكالوريا", { body: todayPlanText().split("\n").slice(1, 5).join("\n") }); } catch (e) {}
      renderReminder();
    }
  }
  function renderReminder() {
    var box = document.getElementById("remind-block");
    if (!box) return;
    box.innerHTML = '<div class="block-head"><h2>تذكير النهاردة</h2><span class="small">' + (REM.on ? "الإشعارات شغالة" : "الإشعارات مقفولة") + "</span></div>" +
      '<p class="rule">خد خطة النهاردة على واتساب أو تيليجرام، أو فعّل إشعار من المتصفح في الميعاد اللي تختاره. الإشعار بيوصل طول ما الصفحة مفتوحة.</p>' +
      '<div class="rem-row">' +
        '<label class="rem-time">الميعاد <input type="time" id="rem-time" value="' + esc(REM.time) + '"></label>' +
        '<button type="button" class="btn btn-ghost" id="rem-on">' + (REM.on ? "قفل الإشعارات" : "فعّل الإشعارات") + "</button>" +
      "</div>" +
      '<div class="rem-row">' +
        '<button type="button" class="btn btn-gold" id="rem-wa">' + svg("whatsapp") + " واتساب</button>" +
        '<button type="button" class="btn btn-ghost" id="rem-tg">تيليجرام</button>' +
      "</div>";
    var tm = document.getElementById("rem-time");
    if (tm) tm.addEventListener("change", function () { REM.time = tm.value || "16:00"; remSave(); });
    var on = document.getElementById("rem-on");
    if (on) on.addEventListener("click", function () {
      if (REM.on) { REM.on = false; remSave(); renderReminder(); return; }
      remAsk();
    });
    var wa = document.getElementById("rem-wa");
    if (wa) wa.addEventListener("click", shareWhatsApp);
    var tg = document.getElementById("rem-tg");
    if (tg) tg.addEventListener("click", shareTelegram);
  }

  /* ================= امتحان محاكاة + اختبار ٥ دقايق ================= */
  var MOCKEX = null;

  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function doneSubjects() {
    var set = {};
    sumList().forEach(function (it) { if (sumIsDone(it)) set[it.subject] = 1; });
    return Object.keys(set);
  }
  function startMock(mode) {
    var pool = (CONTENT.questions || []).filter(function (q) { return q.options && q.options.length > 1; });
    if (mode === "quick") {
      var ds = doneSubjects();
      var sub = pool.filter(function (q) { return ds.indexOf(q.subject) !== -1; });
      if (sub.length >= 3) pool = sub;
    }
    if (pool.length < 3) { toast("محتاج ٣ أسئلة على الأقل في بنك الأسئلة"); return; }
    var n = mode === "quick" ? Math.min(10, pool.length) : Math.min(20, pool.length);
    var qs = shuffled(pool).slice(0, n);
    MOCKEX = {
      id: "mock-" + Date.now().toString(36),
      subject: "", title: mode === "quick" ? "اختبار ٥ دقايق من اللي خلصته" : "امتحان محاكاة محدد الوقت",
      duration: mode === "quick" ? 5 : 15, pass: 50, questions: qs, mock: true
    };
    startExam(MOCKEX.id);
  }
  function mockBlockHTML() {
    return '<div class="mock-card">' +
      '<div class="mock-top"><span class="tag">امتحان محاكاة</span><span class="small">وقت محدد زي الامتحان الحقيقي</span></div>' +
      '<p class="rule" style="margin:0 0 12px">امتحان من بنك الأسئلة كله، بوقت بيقفل لوحده — عشان تتعوّد على ضغط الامتحان.</p>' +
      '<div class="form-actions">' +
        '<button type="button" class="btn btn-gold" id="mock-start">' + svg("exam") + " ابدأ امتحان محاكاة</button>" +
        '<button type="button" class="btn btn-ghost" id="quick-start">اختبار ٥ دقايق من اللي خلصته</button>' +
      "</div></div>";
  }

  /* ================= كروت المراجعة (فلاش كاردز) ================= */
  var CARD = { i: 0, back: false, subj: "all" };

  function cardList() {
    var all = CONTENT.cards || [];
    return CARD.subj === "all" ? all : all.filter(function (c) { return c.subject === CARD.subj; });
  }
  function renderCards() {
    var root = document.getElementById("cards-root");
    if (!root) return;
    var all = CONTENT.cards || [];
    if (!all.length) {
      root.innerHTML = '<div class="plan-empty">مفيش كروت مراجعة لسه — أول ما الإدارة تضيف تعريفات وتواريخ هتلاقيها هنا.</div>';
      return;
    }
    var list = cardList();
    if (CARD.i >= list.length) CARD.i = 0;
    var c = list[CARD.i];
    var subs = [], seen = {};
    all.forEach(function (x) { if (!seen[x.subject]) { seen[x.subject] = 1; subs.push(x.subject); } });
    var h = '<div class="chips" style="margin-bottom:14px">' +
      '<button type="button" class="chip' + (CARD.subj === "all" ? " active" : "") + '" data-card-subj="all">الكل</button>' +
      subs.map(function (s) {
        return '<button type="button" class="chip' + (CARD.subj === s ? " active" : "") + '" data-card-subj="' + esc(s) + '">' + esc(subjectName(s)) + "</button>";
      }).join("") + "</div>";
    if (!c) { root.innerHTML = h + '<div class="plan-empty">مفيش كروت في المادة دي.</div>'; return; }
    h += '<div class="flash' + (CARD.back ? " back" : "") + '" id="flash">' +
      '<span class="flash-tag">' + esc(subjectName(c.subject)) + (c.kind ? " · " + esc(c.kind) : "") + "</span>" +
      '<p class="flash-front" dir="auto">' + esc(CARD.back ? c.back : c.front) + "</p>" +
      '<span class="flash-hint">' + (CARD.back ? "ده المعنى — دوس ترجع للسؤال" : "دوس على الكارت تشوف الإجابة") + "</span></div>";
    h += '<div class="flash-nav">' +
      '<button type="button" class="btn btn-ghost" data-card-prev="1">السابق</button>' +
      '<span class="small">' + (CARD.i + 1) + " من " + list.length + "</span>" +
      '<button type="button" class="btn btn-gold" data-card-next="1">اللي بعده</button></div>';
    root.innerHTML = h;
    var f = document.getElementById("flash");
    if (f) f.addEventListener("click", function () { CARD.back = !CARD.back; renderCards(); });
  }

  /* ================= مراجعة الحصة اللي فاتت ================= */
  var LREV = { key: "", i: 0, show: false, list: [], meta: null };

  function sumNormKey(subject, unit, lesson) {
    var u = String(unit == null ? "" : unit).replace(/[\u0660-\u0669]/g, function (d) {
      return String("\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(d));
    });
    u = u.replace(/[^0-9]/g, "").replace(/^0+/, "");
    var l = String(lesson || "").replace(/[\u064B-\u0652\u0670]/g, "").replace(/\s+/g, " ").trim();
    l = l.replace(/^الدرس\s+(الأول|الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي عشر|الثاني عشر|الحادى عشر)\s+/, "").trim();
    return [String(subject || ""), u, l].join("|");
  }

  function reviewFor(it) {
    var key = sumNormKey(it.subject, it.unit, sumLessonTitle(it));
    var list = [], meta = null;
    (CONTENT.reviews || []).forEach(function (r) {
      if (sumNormKey(r.subject, r.unit, r.lesson) !== key) return;
      if (r.questions && r.questions.length) {
        r.questions.forEach(function (q) {
          list.push({ q: q.q || "", options: q.options || [], answer: q.answer || 0, page: q.page || "", explain: q.explain || "" });
        });
        if (!meta) meta = r;
      } else if (r.q) {
        list.push({ q: r.q, options: r.options || [], answer: r.answer || 0, page: r.page || "", explain: r.explain || "" });
        if (!meta) meta = r;
      }
    });
    if (!list.length) return null;
    return {
      id: (meta && meta.id) || "", subject: it.subject, unit: String(it.unit || ""),
      lesson: sumLessonTitle(it), book: (meta && meta.book) || "", questions: list
    };
  }
  function startLessonReview(it) {
    var r = reviewFor(it);
    if (!r || !(r.questions || []).length) { toast("مفيش مراجعة متسجلة للحصة دي"); return; }
    LREV.key = sumId(it);
    LREV.list = r.questions.slice();
    LREV.meta = r;
    LREV.i = 0;
    LREV.show = false;
    renderSummaries();
    var box = document.getElementById("sum-quiz");
    if (box) {
      box.innerHTML = lrevHTML();
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  function lrevHTML() {
    if (!LREV.list.length) return "";
    var q = LREV.list[LREV.i];
    if (!q) return "";
    var h = '<div class="rev-card"><div class="rev-top"><span class="tag">مراجعة الحصة اللي فاتت</span>' +
      '<span class="small">' + (LREV.i + 1) + " من " + LREV.list.length +
      (LREV.meta && LREV.meta.book ? " · " + esc(LREV.meta.book) : "") + "</span></div>" +
      '<p class="rev-q" dir="auto">' + esc(q.q) + "</p>";
    h += '<div class="opts">' + (q.options || []).map(function (o, i) {
      return '<button type="button" class="opt" data-lrev-opt="' + i + '">' +
        '<span class="opt-key">' + "أبجد"[i] + '</span><span dir="auto">' + esc(o) + "</span></button>";
    }).join("") + "</div>";
    h += "</div>";
    return h;
  }
  function lrevPick(idx) {
    var q = LREV.list[LREV.i];
    if (!q) return;
    var ok = idx === q.answer;
    var box = document.getElementById("sum-quiz");
    if (!box) return;
    box.innerHTML = '<div class="rev-card"><div class="rev-top"><span class="tag">مراجعة الحصة اللي فاتت</span>' +
      '<span class="small">' + (LREV.i + 1) + " من " + LREV.list.length + "</span></div>" +
      '<p class="rev-q" dir="auto">' + esc(q.q) + "</p>" +
      '<div class="rev-ans ' + (ok ? "ok" : "bad") + '"><span>' + (ok ? "صح ✓" : "غلط") + "</span>" +
      '<b dir="auto">' + esc((q.options || [])[q.answer] || "") + "</b>" +
      (q.page ? '<em>من ' + esc(LREV.meta && LREV.meta.book ? LREV.meta.book : "الكتاب") + " — صفحة " + esc(q.page) + "</em>" : "") +
      (q.explain ? '<em dir="auto">' + esc(q.explain) + "</em>" : "") + "</div>" +
      '<div class="rev-actions"><button type="button" class="btn btn-gold" data-lrev-next="1">' +
      (LREV.i + 1 >= LREV.list.length ? "خلصت المراجعة" : "اللي بعده") + "</button></div></div>";
    if (!ok) {
      recordMistake({
        q: q.q, subj: LREV.meta ? LREV.meta.subject : "", src: "مراجعة الحصة اللي فاتت",
        mine: (q.options || [])[idx] || "", right: (q.options || [])[q.answer] || "", explain: q.explain || ""
      });
      save();
      if (window.RAFIQ && window.RAFIQ.onResults) window.RAFIQ.onResults();
    }
  }

  /* ================= صورة إنجاز الأسبوع ================= */
  function weekStats() {
    var d = S.doneWeek || {};
    var wk = weekKey(new Date());
    return { n: d.key === wk ? (d.n || 0) : 0, points: S.points, minutes: S.minutes, lessons: Object.keys(S.done || {}).length };
  }
  function makeAchievement() {
    var st = weekStats();
    var c = document.createElement("canvas");
    c.width = 1080; c.height = 1080;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1080, 1080);
    g.addColorStop(0, "#141416"); g.addColorStop(1, "#0a0a0b");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
    x.strokeStyle = "#c9a227"; x.lineWidth = 6;
    x.strokeRect(40, 40, 1000, 1000);
    x.fillStyle = "#f0d98c";
    x.font = "bold 54px Tajawal, Cairo, sans-serif";
    x.textAlign = "center";
    x.fillText("رفيق البكالوريا", 540, 180);
    x.font = "bold 40px Tajawal, Cairo, sans-serif";
    x.fillStyle = "#f5f1e6";
    x.fillText("إنجاز الأسبوع", 540, 260);
    x.font = "bold 150px Tajawal, Cairo, sans-serif";
    x.fillStyle = "#f0d98c";
    x.fillText(String(st.n), 540, 500);
    x.font = "36px Tajawal, Cairo, sans-serif";
    x.fillStyle = "#a9a39a";
    x.fillText("درس خلصته الأسبوع ده", 540, 560);
    x.fillStyle = "#f5f1e6";
    x.font = "bold 44px Tajawal, Cairo, sans-serif";
    x.fillText(st.minutes + " دقيقة مذاكرة", 540, 680);
    x.fillText(st.points + " نقطة", 540, 760);
    x.font = "32px Tajawal, Cairo, sans-serif";
    x.fillStyle = "#a9a39a";
    x.fillText(new Date().toLocaleDateString("ar-EG"), 540, 900);
    var url = c.toDataURL("image/png");
    var a = document.createElement("a");
    a.href = url;
    a.download = "rafiq-achievement.png";
    a.click();
    toast("نزلت صورة إنجاز الأسبوع");
  }

  /* ================= أشرحلي + الصوت ================= */
  function explainToggle(btn) {
    var id = btn.getAttribute("data-explain");
    var box = document.getElementById("exp-" + id);
    if (!box) return;
    box.hidden = !box.hidden;
    btn.textContent = box.hidden ? "اشرحلي" : "اقفل الشرح";
  }
  function playAudio(url, title) {
    var bar = document.getElementById("audio-bar");
    var el = document.getElementById("audio-el");
    var t = document.getElementById("audio-title");
    if (!bar || !el) return;
    el.src = url;
    if (t) t.textContent = title || "صوت الدرس";
    bar.hidden = false;
    el.play().catch(function () {});
  }

  /* ---------- boot ---------- */
  function boot() {
    CONTENT.subjects = CONTENT.subjects || [];
    CONTENT.lectures = CONTENT.lectures || [];
    CONTENT.summaries = CONTENT.summaries || [];
    CONTENT.files = CONTENT.files || [];
    CONTENT.questions = CONTENT.questions || [];
    CONTENT.exams = CONTENT.exams || [];
    CONTENT.teachers = CONTENT.teachers || [];
    CONTENT.cards = CONTENT.cards || [];
    CONTENT.reviews = CONTENT.reviews || [];
    BASE_CONTENT = {
      lectures: CONTENT.lectures.slice(), summaries: CONTENT.summaries.slice(), files: CONTENT.files.slice(),
      exams: CONTENT.exams.slice(), questions: CONTENT.questions.slice(), teachers: CONTENT.teachers.slice(),
      cards: CONTENT.cards.slice(), reviews: CONTENT.reviews.slice()
    };
    applyRemoteContent();

    applyTheme(S.theme === "light" ? "light" : "dark");
    document.getElementById("theme-toggle").addEventListener("click", function () {
      applyTheme(S.theme === "dark" ? "light" : "dark");
    });

    if (CONTENT.site && CONTENT.site.tagline) document.getElementById("hero-tagline").textContent = CONTENT.site.tagline;
    if (CONTENT.site && CONTENT.site.name) document.title = CONTENT.site.name;

    fillIcons(document);
    renderStats();
    renderLatest();
    renderSumProgress();

    setupTimer();
    setupList({
      listId: "lectures-list", chipsId: "lectures-chips", searchId: "lectures-search",
      items: function () { return CONTENT.lectures; }, emptyText: "مفيش محاضرات هنا لسه."
    });
    setupHomeSubjects();
    setupSummaries();
    renderReminder();
    setInterval(remTick, 30000);
    remTick();
    planLoad();
    tchLoad();
    mtLoad();
    renderTodayPlan();
    setupPromoVideo();
    setupQuiz();
    setupCertificateRequest();
    setupProfile();
    var mb = document.getElementById("mock-block");
    if (mb) mb.innerHTML = mockBlockHTML();
    var ms = document.getElementById("mock-start");
    if (ms) ms.addEventListener("click", function () { startMock("exam"); });
    var qs = document.getElementById("quick-start");
    if (qs) qs.addEventListener("click", function () { startMock("quick"); });
    var ab2 = document.getElementById("ach-btn");
    if (ab2) ab2.addEventListener("click", makeAchievement);
    var ac = document.getElementById("audio-close");
    if (ac) ac.addEventListener("click", function () {
      var bar = document.getElementById("audio-bar");
      var el = document.getElementById("audio-el");
      if (el) { el.pause(); el.removeAttribute("src"); }
      if (bar) bar.hidden = true;
    });

    window.addEventListener("hashchange", route);
    window.addEventListener("beforeunload", function () { if (T.running) { S.timerSecs = T.secs; save(); } });
    route();
  }

  try { boot(); } catch (err) {
    var n = document.getElementById("notice");
    if (n) { n.hidden = false; n.textContent = "حصلت مشكلة في تحميل الصفحة: " + (err && err.message ? err.message : ""); }
  }
})();

