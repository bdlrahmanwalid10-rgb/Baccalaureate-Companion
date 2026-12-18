/* ===== رفيق البكالوريا — الحسابات والفرق (Firebase) ===== */
window.__RAFIQ_MODULE_LOADED = true;
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, collection, query, orderBy, limit, getDocs }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/* إعدادات مشروع Firebase بتاع المستخدم */
const CFG = {
  apiKey: "AIzaSyAE2zuT-wlzSqJNoYGLyziZnyjTm1bvshc",
  authDomain: "rafiq-9054b.firebaseapp.com",
  projectId: "rafiq-9054b",
  messagingSenderId: "363426868684",
  appId: "1:363426868684:web:baaa6115fbee633cab8169",
  measurementId: "G-0K5RK9MF4C"
};

const MAX_MEMBERS = 5, MIN_MEMBERS = 3, CODE_LEN = 6;
const CH_TARGET = 25, CH_BONUS = 50;
const MOCK = window.__RAFIQ_MOCK__ || null;
const CONTENT = window.__CONTENT__ || {};

/* المسارات: بتتعرّف في index.html في window.TRACKS */
function tracksMap() { return (window.TRACKS && window.TRACKS.tracks) || {}; }
function basicsList() { return (window.TRACKS && window.TRACKS.basics) || []; }
function hasTracks() { return Object.keys(tracksMap()).length > 0; }
function trackName(k) { const t = tracksMap()[k]; return (t && t.name) || k || ""; }
function subjectLabel(id) {
  const list = CONTENT.subjects || [];
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
  return id || "";
}

const esc = (window.RAFIQ && window.RAFIQ.esc) || function (s) { return String(s == null ? "" : s); };
const icon = (window.RAFIQ && window.RAFIQ.icon) || function () { return ""; };
const toast = function (m) { if (window.RAFIQ && window.RAFIQ.toast) window.RAFIQ.toast(m); };

/* ---------- helpers ---------- */
/* مفتاح الأسبوع جاي من السكربت المشترك فوق — نفس الدالة اللي السكربت العادي بيستخدمها */
const weekKey = window.RAFIQ_WEEK.weekKey;

function randCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const buf = new Uint32Array(CODE_LEN);
  (window.crypto || window.msCrypto).getRandomValues(buf);
  for (let i = 0; i < CODE_LEN; i++) out += abc[buf[i] % abc.length];
  return out;
}

function authMsg(err) {
  const c = (err && err.code) || "";
  if (c === "auth/email-already-in-use") return "الإيميل ده متسجل قبل كده — جرّب تسجيل الدخول.";
  if (c === "auth/invalid-email") return "الإيميل مش مظبوط.";
  if (c === "auth/weak-password") return "كلمة السر لازم ٦ حروف على الأقل.";
  if (c === "auth/wrong-password" || c === "auth/invalid-credential" || c === "auth/invalid-login-credentials") return "الإيميل أو كلمة السر غلط.";
  if (c === "auth/user-not-found") return "مفيش حساب بالإيميل ده.";
  if (c === "auth/too-many-requests") return "محاولات كتير — استنى شوية وجرّب تاني.";
  if (c === "auth/network-request-failed") return "مفيش نت — اتأكد من الاتصال.";
  if (c === "auth/operation-not-allowed") return "تسجيل الدخول بالإيميل مش مفعّل في Firebase.";
  if (c === "permission-denied" || (err && /permission/i.test(err.message || ""))) return "مش مسموح — اتأكد إنك لصقت الـ Rules في Firestore.";
  return "حصلت مشكلة: " + ((err && (err.code || err.message)) || "حاول تاني");
}

/* ---------- data layer ---------- */
function fbApi() {
  const app = initializeApp(CFG);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const teamRef = (code) => doc(db, "teams", code);
  const userRef = (uid) => doc(db, "users", uid);
  return {
    onChange(cb) { onAuthStateChanged(auth, cb); },
    signUp(name, email, pass) {
      return createUserWithEmailAndPassword(auth, email, pass)
        .then((cred) => updateProfile(cred.user, { displayName: name }).then(() => cred.user));
    },
    signIn(email, pass) { return signInWithEmailAndPassword(auth, email, pass).then((c) => c.user); },
    signOutNow() { return signOut(auth); },
    getUser(uid) { return getDoc(userRef(uid)).then((s) => (s.exists() ? s.data() : null)); },
    setUser(uid, data) { return setDoc(userRef(uid), data, { merge: true }); },
    setPublic(uid, data) { return setDoc(doc(db, "public_profiles", uid), data, { merge: true }); },
    listPublic(max) {
      return getDocs(query(collection(db, "public_profiles"), orderBy("points", "desc"), limit(max || 50)))
        .then(function (snap) {
          return snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); });
        });
    },
    listUsers(max) {
      return getDocs(query(collection(db, "users"), orderBy("points", "desc"), limit(max || 50)))
        .then(function (snap) {
          return snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); });
        });
    },
    countTeams() { return getDocs(collection(db, "teams")).then(function (s) { return s.size; }); },
    patchUser(uid, patch) { return updateDoc(userRef(uid), patch); },
    listContent() {
      return getDocs(collection(db, "content")).then(function (snap) {
        return snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      });
    },
    saveContent(id, data) { return setDoc(doc(db, "content", id), data, { merge: true }); },
    removeContent(id) { return deleteDoc(doc(db, "content", id)); },
    getTeam(code) { return getDoc(teamRef(code)).then((s) => (s.exists() ? s.data() : null)); },
    createTeam(code, data) { return setDoc(teamRef(code), data); },
    setMember(code, uid, member) { return updateDoc(teamRef(code), { ["members." + uid]: member }); },
    removeMember(code, uid) { return updateDoc(teamRef(code), { ["members." + uid]: deleteField() }); },
    patchTeam(code, patch) { return updateDoc(teamRef(code), patch); },
    deleteTeam(code) { return deleteDoc(teamRef(code)); }
  };
}

function mockApi() {
  const M = window.__RAFIQ_MOCK__;
  M.users = M.users || {}; M.teams = M.teams || {};
  let cb = null;
  const fire = () => { if (cb) setTimeout(() => cb(M.user || null), 20); };
  return {
    onChange(f) { cb = f; fire(); },
    signUp(name, email) { M.user = { uid: "u-" + Date.now(), name: name, email: email }; fire(); return Promise.resolve(M.user); },
    signIn(email) { M.user = M.user || { uid: "u-demo", name: "طالب تجريبي", email: email }; fire(); return Promise.resolve(M.user); },
    signOutNow() { M.user = null; fire(); return Promise.resolve(); },
    getUser(uid) { return Promise.resolve(M.users[uid] || null); },
    setUser(uid, data) { M.users[uid] = Object.assign({}, M.users[uid] || {}, data); return Promise.resolve(); },
    listUsers(max) {
      const out = Object.keys(M.users).map(function (k) { return Object.assign({ uid: k }, M.users[k]); });
      out.sort(function (a, b) { return (b.points || 0) - (a.points || 0); });
      return Promise.resolve(out.slice(0, max || 50));
    },
    countTeams() { return Promise.resolve(Object.keys(M.teams || {}).length); },
    patchUser(uid, patch) {
      M.users[uid] = Object.assign({}, M.users[uid] || {});
      Object.keys(patch || {}).forEach(function (k) {
        if (k.indexOf(".") !== -1) {
          const parts = k.split(".");
          M.users[uid][parts[0]] = Object.assign({}, M.users[uid][parts[0]] || {});
          M.users[uid][parts[0]][parts[1]] = patch[k];
        } else M.users[uid][k] = patch[k];
      });
      return Promise.resolve();
    },
    setPublic(uid, data) { M.public = M.public || {}; M.public[uid] = Object.assign({}, M.public[uid] || {}, data); return Promise.resolve(); },
    listPublic(max) {
      const p = M.public || {};
      return Promise.resolve(Object.keys(p).map(function (k) { return Object.assign({ uid: k }, p[k]); })
        .sort(function (a, b) { return (b.points || 0) - (a.points || 0); }).slice(0, max || 50));
    },
    listContent() {
      let store = {};
      try { store = JSON.parse(localStorage.getItem("rafiq.mock.content") || "{}"); } catch (e) {}
      return Promise.resolve(Object.keys(store).map(function (k) { return Object.assign({ id: k }, store[k]); }));
    },
    saveContent(id, data) {
      let store = {};
      try { store = JSON.parse(localStorage.getItem("rafiq.mock.content") || "{}"); } catch (e) {}
      store[id] = Object.assign({}, store[id] || {}, data);
      try { localStorage.setItem("rafiq.mock.content", JSON.stringify(store)); } catch (e) {}
      return Promise.resolve();
    },
    removeContent(id) {
      let store = {};
      try { store = JSON.parse(localStorage.getItem("rafiq.mock.content") || "{}"); } catch (e) {}
      delete store[id];
      try { localStorage.setItem("rafiq.mock.content", JSON.stringify(store)); } catch (e) {}
      return Promise.resolve();
    },
    getTeam(code) { return Promise.resolve(M.teams[code] || null); },
    createTeam(code, data) { M.teams[code] = data; return Promise.resolve(); },
    setMember(code, uid, member) { if (M.teams[code]) M.teams[code].members[uid] = member; return Promise.resolve(); },
    removeMember(code, uid) { if (M.teams[code]) delete M.teams[code].members[uid]; return Promise.resolve(); },
    patchTeam(code, patch) { if (M.teams[code]) Object.assign(M.teams[code], patch); return Promise.resolve(); },
    deleteTeam(code) { delete M.teams[code]; return Promise.resolve(); }
  };
}

const api = MOCK ? mockApi() : fbApi();

/* ---------- state ---------- */
const S = { user: null, doc: null, team: null, teamCode: null, busy: false, tab: "in", err: "", ok: "",
  track: null, spec: null, setup: null, editing: false, board: null, boardErr: "",
  isAdmin: false, adminTab: "lecture", adminItems: [], adminEditId: null, adminMsg: "", adminErr: false,
  afoldSel: {}, afoldName: "",
  stats: null, statsErr: "" };
const local = () => (window.RAFIQ ? window.RAFIQ.get() : { points: 0, minutes: 0, sessions: 0 });

/* ---------- sync ---------- */
function memberEntry() {
  const L = local(), wk = weekKey();
  const base = S.doc && S.doc.weekKey === wk ? (S.doc.weekBase || 0) : L.points;
  const prev = (S.team && S.team.members && S.team.members[S.user.uid]) || {};
  return {
    name: S.user.name || "طالب",
    week: Math.max(0, L.points - base),
    total: L.points,
    doneWeek: (window.RAFIQ && window.RAFIQ.getWeekDone) ? window.RAFIQ.getWeekDone() : 0,
    joinedAt: prev.joinedAt || Date.now()
  };
}

function syncNow(silent) {
  if (!S.user || S.busy) return Promise.resolve();
  const L = local(), wk = weekKey();
  const base = S.doc && S.doc.weekKey === wk ? (S.doc.weekBase || 0) : L.points;
  const data = {
    name: S.user.name || "", email: S.user.email || "",
    points: L.points, minutes: L.minutes, sessions: L.sessions,
    weekKey: wk, weekBase: base, teamCode: S.teamCode || null, updatedAt: Date.now(),
    done: (window.RAFIQ && window.RAFIQ.getDone) ? window.RAFIQ.getDone() : {},
    mistakes: (window.RAFIQ && window.RAFIQ.getMistakes) ? window.RAFIQ.getMistakes() : [],
    scores: (window.RAFIQ && window.RAFIQ.getScores) ? window.RAFIQ.getScores() : {}
  };
  const planNow = (window.RAFIQ && window.RAFIQ.getPlan) ? window.RAFIQ.getPlan() : null;
  if (planNow) data.plan = planNow;
  const tchNow = (window.RAFIQ && window.RAFIQ.getTeachers) ? window.RAFIQ.getTeachers() : null;
  if (tchNow && Object.keys(tchNow).length) data.teachers = tchNow;
  S.doc = Object.assign({}, S.doc || {}, data);
  const jobs = [];
  jobs.push(api.setUser(S.user.uid, data).then(function () {
    if (!api.setPublic) return null;
    return api.setPublic(S.user.uid, {
      name: S.user.name || "", points: L.points, track: S.track || null, updatedAt: Date.now()
    }).catch(function () {});
  }));
  if (S.teamCode) jobs.push(api.setMember(S.teamCode, S.user.uid, memberEntry()));
  return Promise.all(jobs).then(() => { if (!silent) toast("اتحفظت نقاطك على حسابك"); }).catch(() => {});
}

/* ---------- auth ---------- */
function handleUser(u) {
  if (!u) {
    S.user = null; S.doc = null; S.team = null; S.teamCode = null;
    S.track = null; S.spec = null; S.setup = null; S.editing = false;
    S.isAdmin = false; S.adminItems = []; S.adminEditId = null;
    const sbox = document.getElementById("setup");
    if (sbox) sbox.hidden = true;
    setGate(true); renderAll(); renderGate();
    return;
  }
  S.user = { uid: u.uid, name: u.displayName || (u.email || "").split("@")[0], email: u.email || "" };
  setGate(false);
  api.getUser(u.uid).then((d) => {
    const L = local();
    if (!d) {
      S.track = null; S.spec = null; S.isAdmin = false;
      S.doc = { points: L.points, minutes: L.minutes, sessions: L.sessions, weekKey: weekKey(), weekBase: L.points, teamCode: null };
      return api.setUser(u.uid, Object.assign({ name: S.user.name, email: S.user.email, createdAt: Date.now() }, S.doc));
    }
    S.doc = d;
    var _p = d.prefs || null;
    S.track = (_p && _p.track) || d.track || null;
    S.spec = (_p && _p.spec) || d.spec || null;
    S.isAdmin = d.role === "admin";
    if (d.exams && window.RAFIQ && window.RAFIQ.mergeExams) window.RAFIQ.mergeExams(d.exams);
    if (d.done && window.RAFIQ && window.RAFIQ.mergeDone) window.RAFIQ.mergeDone(d.done);
    if (d.scores && window.RAFIQ && window.RAFIQ.mergeScores) window.RAFIQ.mergeScores(d.scores);
    if (d.mistakes && window.RAFIQ && window.RAFIQ.mergeMistakes) window.RAFIQ.mergeMistakes(d.mistakes);
    if (d.plan && window.RAFIQ && window.RAFIQ.mergePlan) window.RAFIQ.mergePlan(d.plan);
    if (d.teachers && window.RAFIQ && window.RAFIQ.mergeTeachers) window.RAFIQ.mergeTeachers(d.teachers);
    if (d.myTeachers && window.RAFIQ && window.RAFIQ.mergeMyTeachers) window.RAFIQ.mergeMyTeachers(d.myTeachers, d.myTeachersAt || 0);
    if ((d.points || 0) > L.points && window.RAFIQ) window.RAFIQ.mergePoints(d.points);
    S.teamCode = d.teamCode || null;
    if (S.teamCode) return loadTeam(S.teamCode);
  }).then(() => {
    applyTrack();
    S.board = null;
    renderAll();
    syncRoute();
    refreshContent(true);
    if (hasTracks() && !S.track) showSetup(false);
    return syncNow(true);
  }).catch((e) => { S.err = authMsg(e); renderAll(); });
}

function loadTeam(code) {
  return api.getTeam(code).then((t) => {
    if (!t) { S.team = null; S.teamCode = null; return; }
    S.team = t; S.teamCode = code;
  }).catch(() => {});
}

function createTeam(name) {
  const code = randCode();
  const team = {
    name: name, code: code, ownerUid: S.user.uid, createdAt: Date.now(), weekKey: weekKey(),
    members: { [S.user.uid]: memberEntry() }
  };
  return api.createTeam(code, team)
    .then(() => { S.team = team; S.teamCode = code; return api.setUser(S.user.uid, { teamCode: code }); })
    .then(() => { S.ok = "الفريق اتعمل — ابعت الكود لأصحابك."; renderAll(); });
}

function joinTeam(raw) {
  const code = String(raw || "").trim().toUpperCase();
  if (code.length !== CODE_LEN) return Promise.reject({ message: "الكود ٦ حروف بالظبط." });
  return api.getTeam(code).then((t) => {
    if (!t) throw { message: "مفيش فريق بالكود ده — اتأكد منه." };
    const members = t.members || {};
    if (members[S.user.uid]) {
      S.team = t; S.teamCode = code;
      return api.setUser(S.user.uid, { teamCode: code });
    }
    if (Object.keys(members).length >= MAX_MEMBERS) throw { message: "الفريق كامل (٥ أعضاء) — مينفعش تنضم." };
    return api.setMember(code, S.user.uid, memberEntry())
      .then(() => api.getTeam(code))
      .then((t2) => { S.team = t2; S.teamCode = code; return api.setUser(S.user.uid, { teamCode: code }); });
  }).then(() => { S.ok = "انضميت للفريق ✓"; renderAll(); });
}

function leaveTeam() {
  const t = S.team, code = S.teamCode;
  if (!t || !code) return Promise.resolve();
  const others = Object.keys(t.members || {}).filter((k) => k !== S.user.uid);
  if (t.ownerUid === S.user.uid && others.length) {
    return Promise.reject({ message: "انت صاحب الفريق — مش ينفع تسيبه وفيه أعضاء تانيين." });
  }
  const p = others.length ? api.removeMember(code, S.user.uid) : api.deleteTeam(code);
  return p.then(() => { S.team = null; S.teamCode = null; return api.setUser(S.user.uid, { teamCode: null }); })
    .then(() => { S.ok = "خرجت من الفريق."; renderAll(); });
}

/* ---------- render ---------- */
function msgBox() {
  if (!S.err && !S.ok) return "";
  return '<div class="form-msg ' + (S.err ? "err" : "ok") + '">' + esc(S.err || S.ok) + "</div>";
}

function authFormHTML(formId) {
  return '<div class="tabs">' +
      '<button type="button" data-tab="in" class="' + (S.tab === "in" ? "active" : "") + '">تسجيل دخول</button>' +
      '<button type="button" data-tab="up" class="' + (S.tab === "up" ? "active" : "") + '">حساب جديد</button>' +
    '</div>' +
    '<form class="form-grid single" id="' + formId + '">' +
      (S.tab === "up" ? '<label class="field"><span>الاسم</span><input id="au-name" autocomplete="name" placeholder="اسمك"></label>' : "") +
      '<label class="field"><span>الإيميل</span><input id="au-email" type="email" dir="ltr" autocomplete="email" placeholder="you@example.com"></label>' +
      '<label class="field"><span>كلمة السر</span><input id="au-pass" type="password" autocomplete="current-password" placeholder="٦ حروف على الأقل"></label>' +
      '<div class="form-actions"><button class="btn btn-gold" type="submit">' + (S.tab === "up" ? "اعمل حساب" : "دخول") + '</button></div>' +
    '</form>' + msgBox();
}

function setGate(show) {
  const g = document.getElementById("gate");
  if (!g) return;
  g.hidden = !show;
  if (show) document.body.classList.add("locked");
  else document.body.classList.remove("locked");
}

function renderGate() {
  const body = document.getElementById("gate-body");
  if (!body) return;
  window.__RAFIQ_GATE_READY = true;
  body.innerHTML = authFormHTML("gate-form");
}

function refreshAuth() { renderGate(); renderAccount(); }

/* ---------- اختيار المسار بعد التسجيل ---------- */
function renderSetup() {
  const body = document.getElementById("setup-body");
  const box = document.getElementById("setup");
  if (!body || !box) return;
  const T = tracksMap();
  const st = S.setup || (S.setup = { track: S.track || "", spec: S.spec || "" });
  let html = '<p class="step-label">١. مسارك</p><div class="chips">';
  Object.keys(T).forEach(function (k) {
    html += '<button type="button" class="chip' + (st.track === k ? " active" : "") + '" data-track="' + esc(k) + '">' + esc(trackName(k)) + '</button>';
  });
  html += "</div>";
  if (st.track) {
    const subs = (T[st.track] && T[st.track].specialties) || [];
    html += '<p class="step-label">٢. مادة التخصص</p><div class="chips">';
    subs.forEach(function (id) {
      html += '<button type="button" class="chip' + (st.spec === id ? " active" : "") + '" data-spec="' + esc(id) + '">' + esc(subjectLabel(id)) + '</button>';
    });
    html += "</div>";
  }
  if (basicsList().length) {
    html += '<p class="rule">ومعاهم المواد الأساسية: ' + basicsList().map(subjectLabel).join(" · ") + '</p>';
  }
  html += '<div class="form-actions">' +
    '<button class="btn btn-gold" type="button" id="setup-save"' + (st.track && st.spec ? "" : " disabled") + '>كمّل</button>' +
    (S.editing ? '<button class="btn btn-ghost" type="button" id="setup-cancel">إلغاء</button>' : "") +
    "</div>" + msgBox();
  body.innerHTML = html;
  box.hidden = false;
}

function showSetup(edit) {
  S.editing = !!edit;
  S.setup = { track: edit ? (S.track || "") : "", spec: edit ? (S.spec || "") : "" };
  S.err = ""; S.ok = "";
  renderSetup();
}

function saveSetup() {
  const st = S.setup;
  if (!st || !st.track || !st.spec) return;
  const subs = basicsList().concat([st.spec]);
  S.track = st.track; S.spec = st.spec;
  const cache = { track: st.track, spec: st.spec, subjects: subs };
  S.doc = Object.assign({}, S.doc || {}, { track: st.track, spec: st.spec });
  if (window.RAFIQ && window.RAFIQ.setTrack) window.RAFIQ.setTrack(cache);
  const box = document.getElementById("setup");
  if (box) box.hidden = true;
  api.setUser(S.user.uid, { prefs: { track: st.track, spec: st.spec } })
    .catch(function () {})
    .then(function () { location.reload(); });
}

/* بيظبط فلتر المواد على الجهاز حسب مسار الحساب */
function applyTrack() {
  if (!hasTracks()) return;
  const cur = (window.RAFIQ && window.RAFIQ.getTrack) ? window.RAFIQ.getTrack() : null;
  const want = S.track
    ? { track: S.track, spec: S.spec || "", subjects: basicsList().concat(S.spec ? [S.spec] : []) }
    : null;
  if (JSON.stringify(cur) === JSON.stringify(want)) return;
  if (window.RAFIQ && window.RAFIQ.setTrack) window.RAFIQ.setTrack(want);
  if (want) location.reload();
}

function effTrack() {
  var c = (window.RAFIQ && window.RAFIQ.getTrack) ? window.RAFIQ.getTrack() : null;
  return (c && c.local && c.track) ? c : null;
}

function renderAccount() {
  const box = document.getElementById("account-box");
  if (!box) return;
  if (!S.user) {
    box.innerHTML = '<div class="account-box">' +
        '<span class="row-ico">' + icon("user") + '</span>' +
        '<div class="who"><b>انت مش مسجل</b><span>سجّل دخولك عشان تكمل.</span></div>' +
      '</div>';
    return;
  }
  const initial = (S.user.name || "؟").trim().charAt(0);
  box.innerHTML =
    '<div class="account-box">' +
      '<div class="avatar" style="width:46px;height:46px;border-radius:14px;font-size:17px">' + esc(initial) + '</div>' +
      '<div class="who"><b>' + esc(S.user.name || "طالب") + '</b><span dir="ltr">' + esc(S.user.email) + '</span></div>' +
      (S.teamCode ? '<span class="pill">فريقك · ' + esc(S.teamCode) + '</span>' : '<span class="pill muted">من غير فريق</span>') +
      '<button type="button" class="btn btn-ghost" id="au-out">' + icon("logout") + ' خروج</button>' +
    '</div>' +
    (hasTracks() && (S.track || effTrack())
      ? '<p class="rule">مسارك: <b>' + esc(trackName(effTrack() ? effTrack().track : S.track)) + '</b> · التخصص: <b>' + esc(subjectLabel(effTrack() ? effTrack().spec : S.spec)) + '</b>' +
        ' <button type="button" class="btn btn-ghost" id="change-track" style="margin-inline-start:8px;padding:6px 12px;font-size:12.5px">تغيير</button></p>'
      : (hasTracks() ? '<p class="rule">لسه مختارتش مسارك. <button type="button" class="btn btn-ghost" id="change-track" style="margin-inline-start:8px;padding:6px 12px;font-size:12.5px">اختار مسارك</button></p>' : "")) +
    (S.isAdmin ? '<p class="rule"><a class="btn btn-gold" href="#admin" style="margin-top:6px">لوحة التحكم</a></p>' : "") +
    '<p class="rule">نقاطك بتتحفظ على حسابك، والموقع على الجهاز شغال زي ما هو.</p>' + msgBox();
}

function renderTeam() {
  const root = document.getElementById("team-root");
  if (!root) return;

  if (!S.user) {
    root.innerHTML =
      '<div class="request-card">' +
        '<span class="request-icon">' + icon("team") + '</span>' +
        '<h2>الفريق بيحتاج حساب</h2>' +
        '<p>سجّل دخول أو اعمل حساب الأول، وبعدين تقدر تعمل فريق أو تنضم بكود.</p>' +
        '<a class="btn btn-gold btn-block" href="#profile">سجّل من صفحة حسابي</a>' +
      '</div>';
    return;
  }

  if (!S.team) {
    root.innerHTML =
      '<div class="block" style="margin-top:0">' +
        '<div class="block-head"><h2>اعمل فريق</h2></div>' +
        '<form class="form-grid single" id="team-create">' +
          '<label class="field"><span>اسم الفريق</span><input id="tm-name" maxlength="40" placeholder="مثال: فريق العربي"></label>' +
          '<div class="form-actions"><button class="btn btn-gold" type="submit">اعمل فريق واستلم كود</button></div>' +
        '</form>' +
      '</div>' +
      '<div class="block">' +
        '<div class="block-head"><h2>انضم بكود</h2></div>' +
        '<form class="form-grid single" id="team-join">' +
          '<label class="field"><span>كود الفريق</span><input id="tm-code" maxlength="6" dir="ltr" placeholder="ABC123" style="letter-spacing:.22em;text-transform:uppercase"></label>' +
          '<div class="form-actions"><button class="btn btn-ghost" type="submit">انضم للفريق</button></div>' +
        '</form>' +
        '<p class="team-note">الفريق من ' + MIN_MEMBERS + ' لـ' + MAX_MEMBERS + ' أعضاء.</p>' +
      '</div>' + msgBox();
    return;
  }

  const members = S.team.members || {};
  const teamDone = Object.keys(members).reduce(function (a, k) { return a + (members[k].doneWeek || 0); }, 0);
  const rows = Object.keys(members).map((uid) => Object.assign({ uid: uid }, members[uid]))
    .sort((a, b) => (b.week || 0) - (a.week || 0) || (b.total || 0) - (a.total || 0));
  const n = rows.length;
  const need = Math.max(0, MIN_MEMBERS - n);
  const full = n >= MAX_MEMBERS;

  root.innerHTML =
    '<div class="team-card">' +
      '<div class="team-top">' +
        '<div><div class="team-name">' + esc(S.team.name) + '</div>' +
        '<div class="team-meta">' + n + ' من ' + MAX_MEMBERS + ' أعضاء · ' +
          (need ? 'محتاجين ' + need + ' كمان' : 'العدد مكتمل') + '</div></div>' +
        '<span class="pill">' + (S.team.ownerUid === S.user.uid ? "صاحب الفريق" : "عضو") + '</span>' +
      '</div>' +
      '<div class="code-box">' +
        '<span class="code-label">كود الدخول</span>' +
        '<span class="code-value">' + esc(S.team.code) + '</span>' +
        '<button type="button" class="btn btn-ghost" data-copy="' + esc(S.team.code) + '">' + icon("copy") + ' انسخ</button>' +
      '</div>' +
      (full ? '<p class="team-note">الفريق كامل — مفيش حد تاني يقدر ينضم.</p>' : '') +
      '<div class="lb">' + rows.map((m, i) =>
        '<div class="lb-row' + (m.uid === S.user.uid ? ' me' : '') + (i === 0 ? ' top' : '') + '">' +
          '<span class="lb-rank">' + (i + 1) + '</span>' +
          '<span class="lb-name">' + esc(m.name || "عضو") + '</span>' +
          '<span class="lb-pts">' + (m.week || 0) + '<small>نقطة الأسبوع</small></span>' +
        '</div>').join('') + '</div>' +
      '<div class="challenge">' +
        '<div class="ch-top"><span class="tag">تحدي الأسبوع</span><span class="small">هدف الفريق ' + CH_TARGET + ' درس</span></div>' +
        '<b class="ch-num">' + teamDone + ' / ' + CH_TARGET + '</b>' +
        '<span class="bar"><i style="width:' + Math.min(100, Math.round((teamDone / CH_TARGET) * 100)) + '%"></i></span>' +
        '<p class="small">الفريق اللي يخلّص أكتر دروس في الأسبوع بياخد +' + CH_BONUS + ' نقطة لكل عضو — الإدارة بتمنحها آخر الأسبوع.</p>' +
      '</div>' +
      '<p class="team-note">الترتيب بنقاط الأسبوع الحالي، وبيتحدّث لما كل واحد يفتح الموقع.</p>' +
      '<div class="form-actions" style="margin-top:14px">' +
        '<button type="button" class="btn btn-ghost" id="team-leave">' + icon("logout") + ' اخرج من الفريق</button>' +
      '</div>' +
    '</div>' + msgBox();
}

/* ---------- لائحة المتصدرين (المنصة كلها) ---------- */
function loadBoard() {
  if (!S.user) return Promise.resolve();
  S.board = null; S.boardErr = "";
  renderBoard();
  return api.listPublic(50)
    .then(function (list) { S.board = list || []; renderBoard(); })
    .catch(function () { S.boardErr = "مش قادر أجيب الترتيب — اتأكد إن الـ Rules في Firestore بتسمح بالقراءة."; renderBoard(); });
}

function renderBoard() {
  const root = document.getElementById("board-root");
  if (!root) return;
  if (S.boardErr) {
    root.innerHTML = '<p class="rule" style="text-align:center">' + esc(S.boardErr) + '</p>' +
      '<div class="form-actions" style="justify-content:center"><button class="btn btn-ghost" type="button" id="board-retry">جرّب تاني</button></div>';
    return;
  }
  if (S.board === null) {
    root.innerHTML = '<p class="rule" style="text-align:center">بنجيب الترتيب…</p>';
    return;
  }
  if (!S.board.length) {
    root.innerHTML = '<p class="rule" style="text-align:center">مفيش طلاب لسه — أول واحد يسجل ويذاكر هيبقى رقم ١.</p>';
    return;
  }
  const rows = S.board.map(function (u, i) {
    const me = S.user && u.uid === S.user.uid;
    const t = u.track ? trackName(u.track) : "";
    return '<div class="lb-row' + (i < 3 ? " top" : "") + (me ? " me" : "") + '">' +
        '<span class="lb-rank">' + (i + 1) + '</span>' +
        '<span class="lb-name">' + esc(u.name || "طالب") +
          (t ? '<span class="lb-sub">' + esc(t) + '</span>' : "") + '</span>' +
        (me ? '<span class="pill">انت</span>' : "") +
        '<span class="lb-pts">' + (u.points || 0) + '<small>نقطة</small></span>' +
      '</div>';
  }).join("");
  root.innerHTML = '<div class="lb">' + rows + '</div>' +
    '<p class="rule" style="text-align:center">الترتيب بنقاط كل طالب من أول ما عمل حساب.</p>';
}

function syncRoute() {
  if (!window.RAFIQ || !window.RAFIQ.onRoute) return;
  const hv = (location.hash || "").replace(/^#/, "");
  window.RAFIQ.onRoute(hv || "home");
}

function renderAll() { renderAccount(); renderTeam(); }

/* ---------- actions ---------- */
function setBusy(b) {
  S.busy = b;
  const btn = document.querySelector("#gate-form button[type=submit], #auth-form button[type=submit]");
  if (btn) { btn.disabled = b; btn.textContent = b ? "لحظة…" : (S.tab === "up" ? "اعمل حساب" : "دخول"); }
}

function doAuth(f) {
  const email = (f.querySelector("#au-email").value || "").trim();
  const pass = f.querySelector("#au-pass").value || "";
  const nameEl = f.querySelector("#au-name");
  const name = nameEl ? (nameEl.value || "").trim() : "";
  S.err = ""; S.ok = "";
  if (!email || !pass) { S.err = "اكتب الإيميل وكلمة السر."; refreshAuth(); return; }
  if (S.tab === "up" && !name) { S.err = "اكتب اسمك."; refreshAuth(); return; }
  if (pass.length < 6) { S.err = "كلمة السر لازم ٦ حروف على الأقل."; refreshAuth(); return; }
  setBusy(true);
  const p = S.tab === "up" ? api.signUp(name, email, pass) : api.signIn(email, pass);
  p.then(() => { S.ok = S.tab === "up" ? "اتعمل حسابك ✓" : "أهلاً بيك ✓"; setBusy(false); renderAll(); })
   .catch((err) => { S.err = authMsg(err); setBusy(false); refreshAuth(); });
}

function doCreate(f) {
  const name = (f.querySelector("#tm-name").value || "").trim();
  S.err = ""; S.ok = "";
  if (name.length < 2) { S.err = "اكتب اسم للفريق (حرفين على الأقل)."; renderTeam(); return; }
  createTeam(name).catch((err) => { S.err = err && err.message ? err.message : authMsg(err); renderTeam(); });
}

function doJoin(f) {
  const code = (f.querySelector("#tm-code").value || "").trim();
  S.err = ""; S.ok = "";
  joinTeam(code).catch((err) => { S.err = err && err.message ? err.message : authMsg(err); renderTeam(); });
}

function copyText(text) {
  const done = () => toast("اتنسخ الكود ✓");
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("انسخه بإيدك: " + text); }
    document.body.removeChild(ta);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback);
  else fallback();
}

document.addEventListener("click", function (e) {
  const t = e.target && e.target.closest ? e.target.closest("[data-tab],[data-copy],#au-out,#team-leave,[data-track],[data-spec],#setup-save,#setup-cancel,#change-track,#board-retry,[data-atype],[data-aedit],[data-adel],#af-cancel,[data-atrack],#stats-retry") : null;
  if (!t) return;
  if (t.hasAttribute("data-track")) { S.setup = S.setup || {}; S.setup.track = t.getAttribute("data-track"); S.setup.spec = ""; renderSetup(); return; }
  if (t.hasAttribute("data-spec")) { S.setup = S.setup || {}; S.setup.spec = t.getAttribute("data-spec"); renderSetup(); return; }
  if (t.id === "setup-save") { saveSetup(); return; }
  if (t.id === "setup-cancel") { const b = document.getElementById("setup"); if (b) b.hidden = true; S.editing = false; return; }
  if (t.id === "change-track") { showSetup(true); return; }
  if (t.id === "board-retry") { loadBoard(); return; }
  if (t.hasAttribute("data-atype")) {
    S.adminTab = t.getAttribute("data-atype"); S.adminEditId = null; S.adminMsg = ""; S.afoldSel = {}; S.afoldName = "";
    renderAdmin();
    if (S.adminTab === "stats" && S.stats === null && !S.statsErr) loadStats();
    return;
  }
  if (t.hasAttribute("data-aedit")) { S.adminEditId = t.getAttribute("data-aedit"); S.adminMsg = ""; renderAdmin(); return; }
  if (t.hasAttribute("data-adel")) {
    if (!window.confirm("متأكد إنك عايز تحذف العنصر ده؟")) return;
    deleteAdminItem(t.getAttribute("data-adel"));
    return;
  }
  if (t.id === "af-cancel") { S.adminEditId = null; S.adminMsg = ""; renderAdmin(); return; }
  if (t.hasAttribute("data-atrack")) { t.classList.toggle("active"); return; }
  if (t.id === "stats-retry") { S.statsErr = ""; loadStats(); return; }
  if (t.hasAttribute("data-tab")) {
    S.tab = t.getAttribute("data-tab"); S.err = ""; S.ok = "";
    if (t.closest("#gate")) renderGate(); else renderAccount();
    return;
  }
  if (t.hasAttribute("data-copy")) { copyText(t.getAttribute("data-copy")); return; }
  if (t.id === "au-out") { api.signOutNow().then(() => { S.ok = ""; toast("خرجت من حسابك"); renderAll(); }).catch(() => {}); return; }
  if (t.id === "team-leave") {
    if (!window.confirm("متأكد إنك عايز تسيب الفريق؟")) return;
    leaveTeam().catch((err) => { S.err = (err && err.message) || "حصلت مشكلة"; S.ok = ""; renderTeam(); });
  }
});

document.addEventListener("input", function (e) {
  if (!e.target || e.target.id !== "af-video") return;
  const hint = document.getElementById("af-video-hint");
  if (!hint) return;
  const raw = String(e.target.value || "").trim();
  if (!raw) { hint.textContent = ""; return; }
  const vid = ytId(raw);
  hint.textContent = vid ? "الفيديو اللي هيتشغل: " + vid : "اللينك مش مفهوم — جرّب تلصق اللينك كامل من يوتيوب.";
});

document.addEventListener("change", function (e) {
  if (!e.target) return;
  if (e.target.id === "af-file") uploadPicked(e.target);
  if (e.target.id === "af-files") summaryFilesPicked(e.target);
  if (e.target.id === "af-sel-all") {
    const on = !!e.target.checked;
    document.querySelectorAll("[data-afold-sel]").forEach(function (c) {
      c.checked = on;
      S.afoldSel[c.getAttribute("data-afold-sel")] = on;
      const row = c.closest(".lb-row");
      if (row) row.classList.toggle("sel", on);
    });
    const n = document.getElementById("af-fold-count");
    if (n) n.textContent = foldSelCount();
    return;
  }
  if (e.target.classList && e.target.classList.contains("af-sel")) {
    const id = e.target.getAttribute("data-afold-sel");
    S.afoldSel[id] = !!e.target.checked;
    const row = e.target.closest(".lb-row");
    if (row) row.classList.toggle("sel", !!e.target.checked);
    const n = document.getElementById("af-fold-count");
    if (n) n.textContent = foldSelCount();
  }
});

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "af-fold-name") S.afoldName = e.target.value;
});

document.addEventListener("click", function (e) {
  const t = e.target && e.target.closest ? e.target.closest("#af-fold-add,[data-afold-del],#af-fold-move,#af-fold-remove") : null;
  if (!t) return;
  if (t.id === "af-fold-add") { createFolder(); return; }
  if (t.hasAttribute("data-afold-del")) {
    const name = t.getAttribute("data-afold-del");
    if (!window.confirm("تحذف فولدر «" + name + "»؟ الملفات هتفضل موجودة بس من غير فولدر.")) return;
    deleteFolder(name);
    return;
  }
  if (t.id === "af-fold-move") {
    const sel = document.getElementById("af-fold-target");
    moveSelected(sel ? sel.value : "");
    return;
  }
  if (t.id === "af-fold-remove") { moveSelected(""); }
});

document.addEventListener("submit", function (e) {
  const f = e.target;
  if (!f || !f.id) return;
  if (f.id === "auth-form" || f.id === "gate-form") { e.preventDefault(); doAuth(f); }
  else if (f.id === "team-create") { e.preventDefault(); doCreate(f); }
  else if (f.id === "team-join") { e.preventDefault(); doJoin(f); }
  else if (f.id === "admin-form") { e.preventDefault(); saveAdminForm(f); }
});

/* ---------- المحتوى + لوحة التحكم ---------- */
const CACHE_KEY = "rafiq.content.v1";

function buildCache(docs) {
  const out = { lectures: [], summaries: [], files: [], exams: [], questions: [], teachers: [], cards: [], reviews: [] };
  (docs || []).forEach(function (d) {
    if (!d || !d.type) return;
    if (d.type === "summary") {
      out.summaries.push({
        id: d.id, subject: d.subject || "", unit: d.unit == null ? "" : String(d.unit),
        lesson: d.lesson || d.title || "", url: d.url || "", folder: d.folder || "",
        audio: d.audio || "", tracks: d.tracks || []
      });
    } else if (d.type === "lecture" || d.type === "file") {
      out[d.type === "lecture" ? "lectures" : "files"].push({
        id: d.id, title: d.title || "", subject: d.subject || "", desc: d.desc || "",
        date: d.date || "", file: d.url || "", video: d.video || "", folder: d.folder || "",
        audio: d.audio || "", tracks: d.tracks || []
      });
    } else if (d.type === "card") {
      out.cards.push({
        id: d.id, subject: d.subject || "", front: d.front || "", back: d.back || "",
        kind: d.kind || "", tracks: d.tracks || []
      });
    } else if (d.type === "review") {
      if (d.questions instanceof Array && d.questions.length) {
        d.questions.forEach(function (q) {
          out.reviews.push({
            id: d.id, subject: d.subject || "", unit: d.unit == null ? "" : String(d.unit),
            lesson: d.lesson || "", book: d.book || "", q: q.q || "",
            options: q.options || [], answer: q.answer || 0, page: q.page || "",
            explain: q.explain || "", tracks: d.tracks || []
          });
        });
      } else {
        out.reviews.push({
          id: d.id, subject: d.subject || "", unit: d.unit == null ? "" : String(d.unit),
          lesson: d.lesson || "", book: d.book || "", q: d.q || "",
          options: d.options || [], answer: d.answer || 0, page: d.page || "",
          explain: d.explain || "", tracks: d.tracks || []
        });
      }
    } else if (d.type === "teacher") {
      out.teachers.push({
        id: d.id, subject: d.subject || "", name: d.name || "",
        times: (d.times instanceof Array ? d.times.slice() : []),
        lectures: (d.lectures || []).slice(), tracks: d.tracks || []
      });
    } else if (d.type === "exam") {
      out.exams.push({
        id: d.id, title: d.title || "", subject: d.subject || "", desc: d.desc || "",
        duration: d.duration || 20, pass: d.pass || 50, questions: [], tracks: d.tracks || []
      });
    } else if (d.type === "question") {
      out.questions.push({
        exam: d.exam || "", subject: d.subject || "", q: d.q || "",
        options: d.options || [], answer: d.answer || 0, explain: d.explain || "", tracks: d.tracks || []
      });
    }
  });
  out.exams.forEach(function (ex) {
    ex.questions = out.questions.filter(function (q) { return q.exam === ex.id; });
  });
  var rmap = {};
  out.reviews.forEach(function (r) {
    var k = [r.subject, r.unit, r.lesson].join("|");
    if (!rmap[k]) rmap[k] = { subject: r.subject, unit: r.unit, lesson: r.lesson, book: r.book, questions: [] };
    if (!rmap[k].book && r.book) rmap[k].book = r.book;
    rmap[k].questions.push({ q: r.q, options: r.options, answer: r.answer, page: r.page, explain: r.explain });
  });
  out.reviews = Object.keys(rmap).map(function (k) { return rmap[k]; });
  return out;
}

function filterByTrack(cache) {
  const t = S.track;
  if (!t) return cache;
  const keep = function (it) { return !it.tracks || !it.tracks.length || it.tracks.indexOf(t) !== -1; };
  return {
    lectures: cache.lectures.filter(keep), summaries: cache.summaries.filter(keep),
    files: cache.files.filter(keep),
    exams: cache.exams.filter(keep), questions: cache.questions.filter(keep),
    teachers: cache.teachers.filter(keep),
    cards: cache.cards.filter(keep), reviews: cache.reviews.filter(keep)
  };
}

function writeCache(cache) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
}

function refreshContent(silent) {
  return api.listContent().then(function (docs) {
    S.adminItems = docs || [];
    const cache = filterByTrack(buildCache(S.adminItems));
    const json = JSON.stringify(cache);
    let prev = null;
    try { prev = localStorage.getItem(CACHE_KEY); } catch (e) {}
    if (prev !== json) {
      writeCache(cache);
      if (window.RAFIQ && window.RAFIQ.reloadContent) window.RAFIQ.reloadContent();
    }
    renderAdmin();
  }).catch(function () {
    if (!silent) {
      S.adminMsg = "مش قادر أجيب المحتوى — اتأكد إن الـ Rules الجديدة ملزوقة.";
      S.adminErr = true;
      renderAdmin();
    }
  });
}

/* ---------- لوحة التحكم ---------- */
const ATYPES = [["lecture", "محاضرات"], ["summary", "ملخصات"], ["file", "ملفات"], ["exam", "امتحانات"], ["question", "أسئلة"], ["teacher", "الأساتذة"], ["card", "كروت مراجعة"], ["review", "مراجعة سابقة"], ["stats", "إحصائيات"]];

function subjOptions(sel) {
  return (CONTENT.subjects || []).map(function (s) {
    return '<option value="' + esc(s.id) + '"' + (sel === s.id ? " selected" : "") + '>' + esc(s.name) + "</option>";
  }).join("");
}

function tracksChips(sel) {
  const T = tracksMap(), chosen = sel || [];
  let html = '<div class="chips">';
  Object.keys(T).forEach(function (k) {
    html += '<button type="button" class="chip' + (chosen.indexOf(k) !== -1 ? " active" : "") +
      '" data-atrack="' + esc(k) + '">' + esc(trackName(k)) + "</button>";
  });
  return html + "</div>";
}

function adminFolders() {
  const set = {};
  (S.adminItems || []).forEach(function (it) {
    if (it.type === "file" || it.type === "summary") {
      const f = String(it.folder || "").trim();
      if (f) set[f] = 1;
    } else if (it.type === "folder") {
      const n = String(it.name || "").trim();
      if (n) set[n] = 1;
    }
  });
  return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, "ar"); });
}

function folderOptions(sel) {
  const list = adminFolders(), cur = String(sel || "").trim();
  let h = '<option value="">— بدون فولدر —</option>' + list.map(function (f) {
    return '<option value="' + esc(f) + '"' + (f === cur ? " selected" : "") + ">" + esc(f) + "</option>";
  }).join("");
  if (cur && list.indexOf(cur) === -1) h += '<option value="' + esc(cur) + '" selected>' + esc(cur) + "</option>";
  return h;
}

function foldSelCount() {
  return Object.keys(S.afoldSel || {}).filter(function (k) { return S.afoldSel[k]; }).length;
}

function foldersBlockHTML() {
  const items = (S.adminItems || []).filter(function (x) { return x.type === S.adminTab; });
  const folders = adminFolders();
  const counts = {};
  items.forEach(function (it) {
    const f = String(it.folder || "").trim();
    if (f) counts[f] = (counts[f] || 0) + 1;
  });
  let h = '<h2 class="step-label">الفولدرات</h2>';
  h += '<div class="chips fold-chips">';
  h += folders.length
    ? folders.map(function (f) {
        return '<span class="chip fold-chip">' + esc(f) + " <small>" + (counts[f] || 0) + "</small>" +
          '<button type="button" class="fold-x" data-afold-del="' + esc(f) + '" aria-label="امسح الفولدر">×</button></span>';
      }).join("")
    : '<span class="small muted">مفيش فولدرات لسه — اعمل واحد من تحت.</span>';
  h += "</div>";
  h += '<div class="fold-new">' +
    '<input id="af-fold-name" dir="auto" placeholder="اسم الفولدر (مثال: الدروس)" value="' + esc(S.afoldName || "") + '">' +
    '<button type="button" class="btn btn-gold" id="af-fold-add">اعمل فولدر</button>' +
    "</div>";
  h += '<div class="fold-bar">' +
    '<label class="fold-all"><input type="checkbox" id="af-sel-all"> تحديد الكل</label>' +
    '<span class="small">المحدد: <b id="af-fold-count">' + foldSelCount() + "</b></span>" +
    '<select id="af-fold-target">' + folderOptions("") + "</select>" +
    '<button type="button" class="btn btn-ghost" id="af-fold-move">انقلهم للفولدر</button>' +
    '<button type="button" class="btn btn-ghost" id="af-fold-remove">شيلهم من الفولدر</button>' +
    "</div>";
  h += '<p class="note">علّم على اللي تحت، اختار الفولدر، واضغط «انقلهم». الطالب هيشوف الفولدر في صفحة الملفات ومجموعة جوه الدرس.</p>';
  return h;
}

function createFolder() {
  const el = document.getElementById("af-fold-name");
  const name = String((el && el.value) || S.afoldName || "").replace(/\s+/g, " ").trim();
  if (!name) return adminErr("اكتب اسم الفولدر الأول.");
  if (adminFolders().indexOf(name) !== -1) return adminErr("في فولدر بالاسم ده بالفعل.");
  const id = "fold" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  api.saveContent(id, { type: "folder", name: name, updatedAt: Date.now(), createdBy: S.user.uid }).then(function () {
    S.afoldName = ""; S.adminMsg = "اتعمل فولدر «" + name + "» ✓"; S.adminErr = false;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أعمل فولدر — جرّب تاني."); });
}

function deleteFolder(name) {
  const foldDocs = (S.adminItems || []).filter(function (x) {
    return x.type === "folder" && String(x.name || "").trim() === name;
  });
  const members = (S.adminItems || []).filter(function (x) {
    return (x.type === "file" || x.type === "summary") && String(x.folder || "").trim() === name;
  });
  const jobs = foldDocs.map(function (d) { return api.removeContent(d.id); })
    .concat(members.map(function (it) { return api.saveContent(it.id, { folder: "" }); }));
  Promise.all(jobs).then(function () {
    S.afoldSel = {};
    S.adminMsg = "اتمسح فولدر «" + name + "» — الملفات رجعت من غير فولدر ✓"; S.adminErr = false;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أمسح الفولدر — جرّب تاني."); });
}

function moveSelected(target) {
  const ids = Object.keys(S.afoldSel || {}).filter(function (k) { return S.afoldSel[k]; });
  if (!ids.length) return adminErr("علّم على عنصر واحد على الأقل الأول.");
  const to = String(target || "").replace(/\s+/g, " ").trim();
  Promise.all(ids.map(function (id) { return api.saveContent(id, { folder: to }); })).then(function () {
    S.afoldSel = {};
    S.adminMsg = to ? ("اتنقل " + ids.length + " عنصر لفولدر «" + to + "» ✓") : "اتشالوا من الفولدر ✓";
    S.adminErr = false;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أنقل — جرّب تاني."); });
}

function adminFormHTML() {
  const t = S.adminTab;
  const it = S.adminEditId ? (S.adminItems.filter(function (x) { return x.id === S.adminEditId; })[0] || {}) : {};
  let h = '<form class="form-grid single" id="admin-form">';
  h += '<label class="field"><span>' + (t === "question" ? "نص السؤال" : (t === "summary" ? "عنوان الدرس" :
      (t === "card" ? "وش الكارت (المصطلح أو السؤال)" : (t === "review" ? "السؤال" : "العنوان")))) + '</span>' +
    '<input id="af-title" dir="auto" value="' + esc((t === "question" ? it.q : (t === "card" ? it.front : (t === "review" ? it.q : it.title))) || "") + '"></label>';
  h += '<label class="field"><span>المادة</span><select id="af-subject">' + subjOptions(it.subject) + "</select></label>";
  if (t === "file" || t === "summary") {
    h += '<label class="field"><span>الفولدر (اختياري)</span><select id="af-folder">' + folderOptions(it.folder) + "</select></label>";
  }
  if (t === "lecture" || t === "file") {
    if (t === "lecture") {
      h += '<label class="field"><span>لينك فيديو يوتيوب (youtu.be أو watch?v= أو embed أو shorts)</span>' +
        '<input id="af-video" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." value="' + esc(it.video || "") + '"></label>' +
        '<div id="af-video-hint" class="note"></div>';
    }
    h += '<label class="field"><span>لينك الملف (PDF أو درايف)</span><input id="af-url" dir="ltr" placeholder="https://..." value="' + esc(it.url || "") + '"></label>' +
      '<label class="field"><span>أو ارفع PDF من جهازك (١٠ ميجا كحد أقصى)</span><input type="file" id="af-file" accept="application/pdf"></label>' +
      '<div class="upload" id="af-upload" hidden><div class="bar"><i style="width:0%"></i></div><small></small></div>';
    h += '<label class="field"><span>وصف قصير</span><input id="af-desc" dir="auto" value="' + esc(it.desc || "") + '"></label>';
    h += '<label class="field"><span>التاريخ</span><input id="af-date" dir="ltr" placeholder="2026-01-20" value="' + esc(it.date || "") + '"></label>';
    h += '<label class="field"><span>لينك صوت الدرس (mp3 — اختياري)</span><input id="af-audio" dir="ltr" placeholder="https://...mp3" value="' + esc(it.audio || "") + '"></label>';
  }
  if (t === "summary") {
    h += '<label class="field"><span>الوحدة (01 أو 1.1 أو قواعد أو مهارات)</span>' +
      '<input id="af-unit" dir="auto" placeholder="01" value="' + esc(it.unit || "") + '"></label>' +
      '<label class="field"><span>لينك الملف (PDF أو درايف)</span><input id="af-url" dir="ltr" placeholder="https://..." value="' + esc(it.url || "") + '"></label>' +
      '<label class="field"><span>أو ارفع ملفات الدرس مرة واحدة (PDF — ١٠ ميجا للملف)</span>' +
      '<input type="file" id="af-files" accept="application/pdf" multiple></label>' +
      '<label class="field"><span>لينك صوت الدرس (mp3 — اختياري)</span><input id="af-audio" dir="ltr" placeholder="https://...mp3" value="' + esc(it.audio || "") + '"></label>' +
      '<div class="upload" id="af-upload" hidden><div class="bar"><i style="width:0%"></i></div><small></small></div>' +
      '<div id="af-preview"></div>' +
      '<p class="note">أسماء الملفات بتتقرا لوحدها: «عربي - 01 - اسم الدرس»، «تاريخ - 5 - ...»، «إنجليزي - 1.1 - ...»، «عربي - قواعد - ...».</p>';
  }
  if (t === "card") {
    h += '<label class="field"><span>ضهر الكارت (الإجابة)</span><input id="af-back" dir="auto" value="' + esc(it.back || "") + '"></label>';
    h += '<label class="field"><span>النوع</span><select id="af-kind">' +
      ["تعريف", "تاريخ", "قاعدة", "معادلة"].map(function (k) {
        return '<option value="' + k + '"' + (it.kind === k ? " selected" : "") + ">" + k + "</option>";
      }).join("") + "</select></label>";
  }
  if (t === "review") {
    h += '<label class="field"><span>الوحدة</span><input id="af-unit" dir="auto" placeholder="3" value="' + esc(it.unit || "") + '"></label>';
    h += '<label class="field"><span>الدرس اللي المراجعة بتخصه</span><input id="af-lesson" dir="auto" placeholder="اسم الدرس زي ما هو في الملخصات" value="' + esc(it.lesson || "") + '"></label>';
    h += '<label class="field"><span>الكتاب (المصدر)</span><input id="af-book" dir="auto" placeholder="كتاب التاريخ — الصف التاني" value="' + esc(it.book || "") + '"></label>';
    for (let i = 0; i < 4; i++) {
      h += '<label class="field"><span>الاختيار ' + "أبجد"[i] + '</span><input class="af-opt" dir="auto" value="' +
        esc((it.options || [])[i] || "") + '"></label>';
    }
    h += '<label class="field"><span>الإجابة الصح</span><select id="af-answer">' +
      [0, 1, 2, 3].map(function (i) {
        return '<option value="' + i + '"' + (it.answer === i ? " selected" : "") + '>' + "أبجد"[i] + "</option>";
      }).join("") + "</select></label>";
    h += '<label class="field"><span>صفحة الكتاب</span><input id="af-page" dir="ltr" placeholder="42" value="' + esc(it.page || "") + '"></label>';
    h += '<label class="field"><span>الشرح (اختياري)</span><input id="af-explain" dir="auto" value="' + esc(it.explain || "") + '"></label>';
  }
  if (t === "exam") {
    h += '<label class="field"><span>وصف قصير</span><input id="af-desc" dir="auto" value="' + esc(it.desc || "") + '"></label>';
    h += '<label class="field"><span>المدة بالدقايق</span><input id="af-duration" type="number" inputmode="numeric" value="' + (it.duration || 20) + '"></label>';
    h += '<label class="field"><span>النجاح من كام %</span><input id="af-pass" type="number" inputmode="numeric" value="' + (it.pass || 50) + '"></label>';
  }
  if (t === "question") {
    const exams = S.adminItems.filter(function (x) { return x.type === "exam"; });
    h += '<label class="field"><span>الامتحان</span><select id="af-exam">' +
      '<option value="">— من غير امتحان (بنك أسئلة) —</option>' +
      exams.map(function (e) {
        return '<option value="' + esc(e.id) + '"' + (it.exam === e.id ? " selected" : "") + '>' + esc(e.title || "") + "</option>";
      }).join("") + "</select></label>";
    for (let i = 0; i < 4; i++) {
      h += '<label class="field"><span>الاختيار ' + "أبجد"[i] + '</span><input class="af-opt" dir="auto" value="' +
        esc((it.options || [])[i] || "") + '"></label>';
    }
    h += '<label class="field"><span>الإجابة الصح</span><select id="af-answer">' +
      [0, 1, 2, 3].map(function (i) {
        return '<option value="' + i + '"' + (it.answer === i ? " selected" : "") + '>' + "أبجد"[i] + "</option>";
      }).join("") + "</select></label>";
    h += '<label class="field"><span>الشرح</span><input id="af-explain" dir="auto" value="' + esc(it.explain || "") + '"></label>';
  }
  h += '<p class="step-label">المسارات اللي تظهر فيها (سيبها فاضية = كل المسارات)</p>' + tracksChips(it.tracks);
  h += '<div class="form-actions">' +
    '<button class="btn btn-gold" type="submit">' + (S.adminEditId ? "حفظ التعديل" : "أضف") + "</button>" +
    (S.adminEditId ? '<button class="btn btn-ghost" type="button" id="af-cancel">إلغاء</button>' : "") +
    "</div></form>";
  if (S.adminMsg) h += '<div class="form-msg ' + (S.adminErr ? "err" : "ok") + '">' + esc(S.adminMsg) + "</div>";
  return h;
}

function adminListHTML() {
  const items = S.adminItems.filter(function (x) { return x.type === S.adminTab; });
  if (!items.length) return '<p class="rule" style="text-align:center">مفيش عناصر هنا لسه.</p>';
  const canFold = (S.adminTab === "file" || S.adminTab === "summary");
  return '<div class="lb">' + items.map(function (it) {
    const label = it.type === "question" ? (it.q || "")
      : it.type === "card" ? (it.front || "")
      : it.type === "review" ? (it.q || "")
      : it.type === "summary" ? (it.lesson || it.title || "")
      : (it.type === "teacher" ? (it.name || "") : (it.title || ""));
    const tr = (it.tracks && it.tracks.length) ? " · " + it.tracks.map(trackName).join("، ") : "";
    const fold = String(it.folder || "").trim();
    return '<div class="lb-row' + (canFold && S.afoldSel[it.id] ? " sel" : "") + '">' +
        (canFold ? '<input type="checkbox" class="af-sel" data-afold-sel="' + esc(it.id) + '"' +
          (S.afoldSel[it.id] ? " checked" : "") + ' aria-label="اختار">' : "") +
        '<span class="lb-name">' + esc(label) +
          '<span class="lb-sub">' + esc(subjectLabel(it.subject)) +
            (it.type === "summary" && it.unit ? " · وحدة " + esc(it.unit) : "") +
            (fold ? " · فولدر: " + esc(fold) : "") +
            (it.video ? " · فيديو" : "") + esc(tr) + "</span></span>" +
        '<button type="button" class="btn btn-ghost" data-aedit="' + esc(it.id) + '" style="padding:6px 10px;font-size:12.5px">تعديل</button>' +
        '<button type="button" class="btn btn-ghost" data-adel="' + esc(it.id) + '" style="padding:6px 10px;font-size:12.5px">حذف</button>' +
      "</div>";
  }).join("") + "</div>";
}

function renderAdmin() {
  const root = document.getElementById("admin-root");
  if (!root) return;
  if (!S.user) { root.innerHTML = '<p class="rule" style="text-align:center">سجّل دخولك الأول.</p>'; return; }
  if (!S.isAdmin) { root.innerHTML = '<p class="rule" style="text-align:center">الصفحة دي للأدمن بس.</p>'; return; }
  const tabsHTML = '<div class="tabs">' + ATYPES.map(function (t) {
    return '<button type="button" data-atype="' + t[0] + '" class="' + (S.adminTab === t[0] ? "active" : "") + '">' + t[1] + "</button>";
  }).join("") + "</div>";
  if (S.adminTab === "stats") {
    root.innerHTML = tabsHTML + '<div id="stats-body"></div>';
    renderStats();
    return;
  }
  if (S.adminTab === "teacher") {
    root.innerHTML = tabsHTML + teacherAdminHTML();
    return;
  }
  if (S.adminTab === "review") {
    root.innerHTML = tabsHTML + reviewImportHTML() + adminFormHTML() +
      '<h2 class="step-label" style="font-size:15px">الموجود دلوقتي</h2>' + adminListHTML();
    return;
  }
  const canFold = (S.adminTab === "file" || S.adminTab === "summary");
  root.innerHTML = tabsHTML +
    adminFormHTML() +
    (canFold ? foldersBlockHTML() : "") +
    '<h2 class="step-label" style="font-size:15px">الموجود دلوقتي</h2>' +
    adminListHTML();
}

function adminErr(m) { S.adminMsg = m; S.adminErr = true; renderAdmin(); }

function saveAdminForm(f) {
  const t = S.adminTab;
  const val = function (id) { const el = f.querySelector("#" + id); return el ? el.value.trim() : ""; };
  const tracks = Array.prototype.slice.call(f.querySelectorAll("[data-atrack].active")).map(function (b) {
    return b.getAttribute("data-atrack");
  });
  const data = { type: t, subject: f.querySelector("#af-subject").value, tracks: tracks, updatedAt: Date.now(), createdBy: S.user.uid };
  if (t === "question") {
    data.q = val("af-title");
    data.exam = f.querySelector("#af-exam").value || "";
    const opts = Array.prototype.slice.call(f.querySelectorAll(".af-opt")).map(function (i) { return i.value.trim(); });
    while (opts.length && !opts[opts.length - 1]) opts.pop();
    data.options = opts;
    data.answer = parseInt(f.querySelector("#af-answer").value, 10) || 0;
    data.explain = val("af-explain");
    if (!data.q) return adminErr("اكتب نص السؤال.");
    if (data.options.length < 2) return adminErr("اكتب اختيارين على الأقل.");
    if (data.answer >= data.options.length) data.answer = 0;
  } else if (t === "card") {
    data.front = val("af-title");
    data.back = val("af-back");
    data.kind = val("af-kind");
    if (!data.front || !data.back) return adminErr("اكتب وش الكارت وضهره.");
  } else if (t === "review") {
    data.unit = val("af-unit");
    data.lesson = val("af-lesson");
    data.book = val("af-book");
    data.q = val("af-title");
    data.page = val("af-page");
    data.explain = val("af-explain");
    const opts2 = Array.prototype.slice.call(f.querySelectorAll(".af-opt")).map(function (i) { return i.value.trim(); });
    while (opts2.length && !opts2[opts2.length - 1]) opts2.pop();
    data.options = opts2;
    data.answer = parseInt(f.querySelector("#af-answer").value, 10) || 0;
    if (!data.q) return adminErr("اكتب السؤال.");
    if (!data.lesson) return adminErr("اكتب اسم الدرس.");
    if (data.options.length < 2) return adminErr("اكتب اختيارين على الأقل.");
    if (data.answer >= data.options.length) data.answer = 0;
  } else {
    data.title = val("af-title");
    if (!data.title) return adminErr("اكتب عنوان.");
    if (t === "lecture" || t === "file") {
      data.url = val("af-url"); data.desc = val("af-desc"); data.date = val("af-date");
      data.audio = val("af-audio");
      if (t === "lecture") {
        const raw = val("af-video");
        if (raw) {
          const vid = ytId(raw);
          if (!vid) return adminErr("لينك اليوتيوب مش مفهوم — الصق اللينك زي ما هو من يوتيوب.");
          data.video = vid;
        } else data.video = "";
      }
    }
    if (t === "summary") {
      data.lesson = val("af-title"); data.unit = val("af-unit"); data.url = val("af-url");
      data.audio = val("af-audio");
      data.folder = val("af-folder");
      if (!data.lesson) return adminErr("اكتب عنوان الدرس.");
    }
    if (t === "file") data.folder = val("af-folder");
    if (t === "exam") { data.desc = val("af-desc"); data.duration = parseInt(val("af-duration"), 10) || 20; data.pass = parseInt(val("af-pass"), 10) || 50; }
  }
  const id = S.adminEditId || ("c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  api.saveContent(id, data).then(function () {
    S.adminMsg = S.adminEditId ? "اتحفظ التعديل ✓" : "اتضاف ✓";
    S.adminErr = false;
    S.adminEditId = null;
    return refreshContent(true);
  }).catch(function () {
    adminErr("مش قادر أحفظ — اتأكد إن الـ Rules الجديدة ملزوقة.");
  });
}

function deleteAdminItem(id) {
  api.removeContent(id).then(function () {
    S.adminMsg = "اتحذف ✓";
    S.adminErr = false;
    S.adminEditId = null;
    return refreshContent(true);
  }).catch(function () {
    adminErr("مش قادر أحذف — اتأكد إن الـ Rules الجديدة ملزوقة.");
  });
}

/* ---------- إحصائيات (أدمن) ---------- */
function relTime(ts) {
  if (!ts) return "—";
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "دلوقتي";
  if (m < 60) return "من " + (m === 2 ? "دقيقتين" : m + " دقيقة");
  const h = Math.round(m / 60);
  if (h < 24) return "من " + (h === 2 ? "ساعتين" : h + " ساعة");
  const d = Math.round(h / 24);
  if (d < 30) return "من " + (d === 2 ? "يومين" : d + " يوم");
  const mo = Math.round(d / 30);
  return "من " + (mo === 2 ? "شهرين" : mo + " شهر");
}

function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }

function kpi(label, value, sub) {
  return '<div class="kpi"><b>' + value + "</b><span>" + esc(label) + "</span>" +
    (sub ? '<small>' + esc(sub) + "</small>" : "") + "</div>";
}

function distHTML(title, counts, total, labelFn) {
  const keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  if (!keys.length) return '<p class="rule">' + esc(title) + ": مفيش بيانات لسه.</p>";
  return '<h2 class="step-label">' + esc(title) + "</h2>" + keys.map(function (k) {
    const n = counts[k], p = pct(n, total);
    return '<div class="dist"><div class="dist-top"><span>' + esc(labelFn(k)) + "</span><b>" + n +
      ' <small>(' + p + "%)</small></b></div>" +
      '<div class="dist-bar"><i style="width:' + p + '%"></i></div></div>';
  }).join("");
}

function renderStats() {
  const root = document.getElementById("stats-body") || document.getElementById("admin-root");
  if (!root) return;
  if (S.statsErr) {
    root.innerHTML = '<p class="rule" style="text-align:center">' + esc(S.statsErr) + "</p>" +
      '<div class="form-actions" style="justify-content:center"><button class="btn btn-ghost" type="button" id="stats-retry">جرّب تاني</button></div>';
    return;
  }
  if (S.stats === null) {
    root.innerHTML = '<p class="rule" style="text-align:center">بنجمع الأرقام…</p>';
    return;
  }
  const d = S.stats;
  let h = '<div class="kpis">' +
    kpi("طالب مسجل", d.total) +
    kpi("فريق", d.teams) +
    kpi("دقيقة مذاكرة", d.minutes) +
    kpi("جلسة مذاكرة", d.sessions) +
    kpi("متوسط نقاط الطالب", d.avg) +
    "</div>";
  h += '<div class="kpis">' +
    kpi("سجلوا آخر ٢٤ ساعة", d.new24) +
    kpi("سجلوا آخر ٧ أيام", d.new7) +
    "</div>";
  if (d.capped) {
    h += '<p class="rule" style="text-align:center">الأرقام دي على أول ' + d.total + " حساب — لو زادوا عن كده هنجمع أول ٥٠٠ بس.</p>";
  }
  h += distHTML("توزيع المسارات", d.byTrack, d.tracked, trackName);
  h += distHTML("توزيع التخصصات", d.bySpec, d.specd, subjectLabel);
  h += '<h2 class="step-label">أكتر ١٠ طلاب نشاطًا</h2>';
  h += d.top.length
    ? '<div class="lb">' + d.top.map(function (u, i) {
        return '<div class="lb-row' + (i < 3 ? " top" : "") + '">' +
          '<span class="lb-rank">' + (i + 1) + '</span>' +
          '<span class="lb-name">' + esc(u.name || "طالب") +
            '<span class="lb-sub">' + esc(u.track ? trackName(u.track) : "من غير مسار") +
            " · " + (u.minutes || 0) + " دقيقة</span></span>" +
          '<span class="lb-pts">' + (u.points || 0) + "<small>نقطة</small></span></div>";
      }).join("") + "</div>"
    : '<p class="rule" style="text-align:center">مفيش طلاب لسه.</p>';
  h += '<h2 class="step-label">آخر ١٠ طلاب نشطين</h2>';
  h += d.recent.length
    ? '<div class="lb">' + d.recent.map(function (u) {
        return '<div class="lb-row"><span class="lb-name">' + esc(u.name || "طالب") +
          '<span class="lb-sub">' + esc(u.track ? trackName(u.track) : "من غير مسار") + "</span></span>" +
          '<span class="lb-pts" style="font-size:12.5px;font-weight:600;color:var(--muted)">' + esc(relTime(u.updatedAt)) + "</span></div>";
      }).join("") + "</div>"
    : '<p class="rule" style="text-align:center">مفيش نشاط لسه.</p>';
  h += '<p class="rule" style="text-align:center">الأرقام من مستندات الطلاب في Firestore. مفيش تسجيل لدقايق كل مادة، فمفيش «أكتر مادة».</p>';
  root.innerHTML = h;
}

function loadStats() {
  S.stats = null; S.statsErr = "";
  renderStats();
  const usersP = api.listUsers(500);
  const teamsP = api.countTeams ? api.countTeams() : Promise.resolve(0);
  return Promise.all([usersP, teamsP]).then(function (res) {
    const users = res[0] || [], teams = res[1] || 0;
    const now = Date.now(), day = 86400000;
    const byTrack = {}, bySpec = {};
    let minutes = 0, sessions = 0, points = 0, tracked = 0, specd = 0;
    users.forEach(function (u) {
      minutes += u.minutes || 0;
      sessions += u.sessions || 0;
      points += u.points || 0;
      if (u.track) { byTrack[u.track] = (byTrack[u.track] || 0) + 1; tracked++; }
      if (u.spec) { bySpec[u.spec] = (bySpec[u.spec] || 0) + 1; specd++; }
    });
    S.stats = {
      total: users.length,
      capped: users.length >= 500,
      teams: teams,
      minutes: minutes,
      sessions: sessions,
      avg: users.length ? Math.round(points / users.length) : 0,
      new24: users.filter(function (u) { return u.createdAt && now - u.createdAt < day; }).length,
      new7: users.filter(function (u) { return u.createdAt && now - u.createdAt < 7 * day; }).length,
      byTrack: byTrack, tracked: tracked,
      bySpec: bySpec, specd: specd,
      top: users.slice().sort(function (a, b) { return (b.points || 0) - (a.points || 0); }).slice(0, 10),
      recent: users.filter(function (u) { return !!u.updatedAt; })
        .sort(function (a, b) { return b.updatedAt - a.updatedAt; }).slice(0, 10)
    };
    renderStats();
  }).catch(function () {
    S.statsErr = "مش قادر أجيب الأرقام — اتأكد إن الـ Rules الجديدة ملزوقة (محتاجة list للفرق للأدمن).";
    renderStats();
  });
}

/* ---------- رفع PDF على Cloudinary ---------- */
const MAX_PDF = 10 * 1024 * 1024;
const CLOUDINARY = { cloud: "epud68a0", preset: "rafiqapp" };

function uploadPdfCloudinary(file, onProgress) {
  return new Promise(function (resolve, reject) {
    const endpoint = "https://api.cloudinary.com/v1_1/" + CLOUDINARY.cloud + "/auto/upload";
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", CLOUDINARY.preset);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);
    xhr.timeout = 180000;
    xhr.upload.onprogress = function (e) {
      if (onProgress && e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = function () {
      let data = null;
      try { data = JSON.parse(xhr.responseText || "{}"); } catch (e) {}
      if (xhr.status >= 200 && xhr.status < 300 && data && data.secure_url) return resolve(data.secure_url);
      const why = (data && data.error && data.error.message) || ("HTTP " + xhr.status);
      reject(new Error(why));
    };
    xhr.onerror = function () { reject(new Error("مش قادر أوصل لـ Cloudinary — اتأكد من النت.")); };
    xhr.ontimeout = function () { reject(new Error("الرفع خد وقت أطول من اللازم.")); };
    xhr.send(fd);
  });
}

function uploadMsg(text, isErr, pct) {
  const box = document.getElementById("af-upload");
  if (!box) return;
  box.hidden = false;
  box.className = "upload" + (isErr ? " err" : "");
  const bar = box.querySelector(".bar i");
  if (bar && pct != null) bar.style.width = Math.max(0, Math.min(100, pct)) + "%";
  const small = box.querySelector("small");
  if (small) small.textContent = text;
}

function uploadPicked(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    return uploadMsg("الملف لازم يكون PDF.", true);
  }
  if (file.size > MAX_PDF) {
    return uploadMsg("الملف أكبر من ١٠ ميجا (ده أقصى حاجة Cloudinary بيسمح بيها مجانًا) — صغّره أو حط لينك بدل الرفع.", true);
  }
  uploadMsg("بيرفع… 0%", false, 0);
  uploadPdfCloudinary(file, function (p) {
    uploadMsg(p >= 100 ? "بيخلص الرفع…" : ("بيرفع… " + p + "%"), false, p);
  })
    .then(function (url) {
      const field = document.getElementById("af-url");
      if (field) field.value = url;
      uploadMsg("اترفع ✓ — اللينك اتحط في الخانة اللي فوق، دوس أضف.", false, 100);
    })
    .catch(function (err) {
      uploadMsg("الرفع فشل — اتأكد إن الـ preset «rafiqapp» موجود في Cloudinary وإن Unsigned مفعّل. (" +
        ((err && err.message) || "خطأ") + ")", true, 0);
    });
}



/* ---------- استخراج رقم فيديو يوتيوب من أي شكل لينك ---------- */
function ytId(input) {
  const s = String(input || "").trim();
  if (!s) return "";
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/|\/v\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  m = s.match(/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}

/* ---------- قراءة أسماء ملفات الملخصات ---------- */
const SUBJ_ALIASES = {
  "عربي": "arabic", "العربيه": "arabic", "لغه عربيه": "arabic", "اللغه العربيه": "arabic", "arabic": "arabic",
  "تاريخ": "history", "التاريخ": "history", "history": "history",
  "انجليزي": "english", "انجلش": "english", "الانجليزيه": "english", "انجليزيه": "english", "english": "english",
  "كيمياء": "chemistry", "الكيمياء": "chemistry", "chemistry": "chemistry",
  "فيزياء": "physics", "الفيزياء": "physics", "physics": "physics",
  "رياضيات": "math", "الرياضيات": "math", "رياضه": "math", "math": "math",
  "محاسبه": "accounting", "المحاسبه": "accounting", "accounting": "accounting",
  "فرنساوي": "french", "فرنسي": "french", "الفرنسيه": "french", "french": "french",
  "الماني": "german", "الالمانيه": "german", "german": "german",
  "ايطالي": "italian", "الايطاليه": "italian", "italian": "italian",
  "علم النفس": "psychology", "النفس": "psychology", "psychology": "psychology",
  "برمجه": "programming", "البرمجه": "programming", "programming": "programming",
  "اداره اعمال": "business", "اعمال": "business", "business": "business"
};

function arNorm(v) {
  return String(v == null ? "" : v)
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function subjectFromName(raw) {
  const n = arNorm(raw);
  if (SUBJ_ALIASES[n]) return SUBJ_ALIASES[n];
  const stripped = n.replace(/^ال/, "");
  if (SUBJ_ALIASES[stripped]) return SUBJ_ALIASES[stripped];
  const hit = (CONTENT.subjects || []).filter(function (s) {
    const nm = arNorm(s.name), id = arNorm(s.id);
    return nm === n || nm.replace(/^ال/, "") === stripped || id === n || id === stripped;
  })[0];
  return hit ? hit.id : null;
}

function parseSummaryName(fileName) {
  const base = String(fileName || "").replace(/\.pdf$/i, "").replace(/_+/g, " ").trim();
  const parts = base.split(/\s*[-–—]\s*/).filter(function (x) { return String(x).trim() !== ""; });
  if (parts.length < 2) return { ok: false, reason: "الاسم مش على الشكل: مادة - وحدة - اسم الدرس" };
  const sid = subjectFromName(parts[0]);
  if (!sid) return { ok: false, reason: "مش عارف المادة «" + parts[0] + "»" };
  const unit = String(parts[1]).trim();
  let lesson = parts.slice(2).join(" - ").trim();
  if (!lesson) lesson = "درس " + unit;
  return { ok: true, subject: sid, unit: unit, lesson: lesson };
}

function summaryFilesPicked(input) {
  const files = Array.prototype.slice.call((input && input.files) || []);
  const box = document.getElementById("af-preview");
  if (!box) return;
  if (!files.length) { box.innerHTML = ""; return; }
  const rows = files.map(function (f) {
    const bad = (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf")
      ? { ok: false, reason: "الملف مش PDF" }
      : (f.size > MAX_PDF ? { ok: false, reason: "أكبر من ١٠ ميجا" } : parseSummaryName(f.name));
    return { file: f, p: bad };
  });
  const good = rows.filter(function (r) { return r.p.ok; }).length;
  box.innerHTML = '<div class="preview"><p class="step-label">هيتضاف كده — راجع الأسماء قبل الرفع</p>' +
    rows.map(function (r) {
      return '<div class="prev-row' + (r.p.ok ? "" : " bad") + '">' +
        '<span class="prev-name" dir="ltr">' + esc(r.file.name) + "</span>" +
        (r.p.ok
          ? '<span class="prev-meta">' + esc(subjectLabel(r.p.subject)) + " · وحدة " + esc(r.p.unit) + " · " + esc(r.p.lesson) + "</span>"
          : '<span class="prev-meta bad">' + esc(r.p.reason) + "</span>") +
        "</div>";
    }).join("") +
    '<div class="form-actions"><button type="button" class="btn btn-gold" id="af-upload-all"' +
      (good ? "" : ' disabled style="opacity:.45"') + ">ارفع الكل (" + good + ")</button></div></div>";
  const btn = document.getElementById("af-upload-all");
  if (btn) btn.addEventListener("click", function () { uploadAllSummaries(rows); });
}

function uploadAllSummaries(rows) {
  const good = rows.filter(function (r) { return r.p.ok; });
  if (!good.length) return uploadMsg("مفيش ملفات صالحة للرفع — راجع أسماء الملفات.", true, 0);
  let i = 0, okCount = 0;
  const failed = [];
  const box = document.getElementById("af-preview");
  function step() {
    if (i >= good.length) {
      let msg = "خلص الرفع ✓ — اتضاف " + okCount + " ملخص";
      if (failed.length) msg += "، وفشل " + failed.length + " (" + failed.join(" / ") + ")";
      if (box) box.innerHTML = "";
      // refreshContent بيعيد رسم اللوحة، فالرسالة بتتكتب بعدها عشان متتمسحش
      return refreshContent(true).then(function () { uploadMsg(msg, failed.length > 0, 100); });
    }
    const r = good[i];
    uploadMsg("بيرفع " + (i + 1) + " من " + good.length + "… 0%", false, 0);
    uploadPdfCloudinary(r.file, function (p) {
      const overall = Math.round(((i + p / 100) / good.length) * 100);
      uploadMsg("بيرفع " + (i + 1) + " من " + good.length + "… " + overall + "%", false, overall);
    }).then(function (url) {
      const id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      return api.saveContent(id, {
        type: "summary", subject: r.p.subject, unit: r.p.unit, lesson: r.p.lesson,
        title: r.p.lesson, url: url, tracks: [], updatedAt: Date.now(), createdBy: S.user.uid
      });
    }).then(function () { okCount++; i++; step(); })
      .catch(function (err) {
        failed.push(r.file.name + ": " + ((err && err.message) || "خطأ"));
        i++; step();
      });
  }
  step();
}

/* ---------- استيراد مراجعة الحصة اللي فاتت من JSON ---------- */
const REVIMP = { text: "", rows: null, err: "", ok: "" };

const AR_DIGITS = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
const ORDINALS = ["الاول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر",
  "الحادي", "الثاني عشر", "اول", "ثاني", "ثالث", "رابع", "خامس", "سادس", "سابع", "ثامن", "تاسع", "عاشر"];

function latDigits(s) {
  return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; });
}

function normTitle(v) {
  let s = latDigits(arNorm(v));
  s = s.replace(/[^\w\u0600-\u06FF\s]/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/^(الدرس|درس|المحاضره|محاضره|الحصه|حصه|الوحده|وحده)\s+/, "");
  s = s.replace(/^(الدرس|درس|المحاضره|محاضره|الحصه|حصه)\s*/, "");
  s = s.replace(/^\d+\s*/, "");
  for (let i = 0; i < ORDINALS.length; i++) {
    if (s.indexOf(ORDINALS[i] + " ") === 0) { s = s.slice(ORDINALS[i].length + 1); break; }
    if (s === ORDINALS[i]) { s = ""; break; }
  }
  s = s.replace(/^\d+\s*/, "").replace(/\s+/g, " ").trim();
  return s;
}

function numOf(v) {
  const s = latDigits(arNorm(v));
  const m = s.match(/\d+/);
  if (m) return parseInt(m[0], 10);
  for (let i = 0; i < ORDINALS.length; i++) if (s.indexOf(ORDINALS[i]) !== -1) return i + 1;
  return 0;
}

function lessonCands(sid) {
  const seen = {}, out = [];
  (CONTENT.summaries || []).forEach(function (s) {
    if (sid && s.subject !== sid) return;
    const lesson = s.lesson || s.title || "";
    const unit = String(s.unit == null ? "" : s.unit);
    const k = (sid ? "" : String(s.subject)) + "|" + unit + "|" + lesson;
    if (seen[k]) return;
    seen[k] = 1;
    out.push({ unit: unit, lesson: lesson, subject: s.subject });
  });
  return out;
}

function tokenScore(a, b) {
  const A = normTitle(a).split(" ").filter(Boolean), B = normTitle(b).split(" ").filter(Boolean);
  if (!A.length || !B.length) return 0;
  let hit = 0;
  A.forEach(function (w) { if (B.indexOf(w) !== -1) hit++; });
  return hit / Math.max(A.length, B.length);
}

/* مفتاح مقارنة متسامح: نفس الاسم بعد حذف المسافات وعلامات الترقيم */
const TIGHT_PREFIX = {
  "الوحده": 1, "وحده": 1, "الدرس": 1, "درس": 1, "المحاضره": 1, "محاضره": 1, "الحصه": 1, "حصه": 1,
  "الاول": 1, "الاولي": 1, "الاولى": 1, "اول": 1, "اولي": 1, "اولى": 1,
  "الثاني": 1, "الثانيه": 1, "ثاني": 1, "ثانيه": 1, "الثالث": 1, "الثالثه": 1, "ثالث": 1, "ثالثه": 1,
  "الرابع": 1, "الرابعه": 1, "رابع": 1, "رابعه": 1, "الخامس": 1, "الخامسه": 1, "خامس": 1, "خامسه": 1,
  "السادس": 1, "السادسه": 1, "سادس": 1, "سادسه": 1, "السابع": 1, "السابعه": 1, "سابع": 1, "سابعه": 1,
  "الثامن": 1, "الثامنه": 1, "ثامن": 1, "ثامنه": 1, "التاسع": 1, "التاسعه": 1, "تاسع": 1, "تاسعه": 1,
  "العاشر": 1, "العاشره": 1, "عاشر": 1, "عاشره": 1, "الحادي": 1, "الحاديه": 1, "حادي": 1, "حاديه": 1,
  "عشر": 1, "عشره": 1
};

function tightKeys(v) {
  const keys = [];
  function add(s) {
    const k = String(s == null ? "" : s).replace(/[\s\u0640]+/g, "").replace(/[^\w\u0600-\u06FF]/g, "");
    if (k && keys.indexOf(k) === -1) keys.push(k);
  }
  const base = normTitle(v);
  add(base);
  const words = base.split(" ").filter(Boolean);
  let i = 0;
  while (i < words.length - 1 && (TIGHT_PREFIX[words[i]] || /^\d+$/.test(words[i]))) i++;
  if (i > 0) add(words.slice(i).join(" "));
  return keys;
}

function tightHitsIn(list, keys) {
  if (!keys.length) return [];
  return list.filter(function (c) {
    const ck = tightKeys(c.lesson);
    for (let i = 0; i < ck.length; i++) if (keys.indexOf(ck[i]) !== -1) return true;
    return false;
  });
}

function matchLesson(sid, title, unit, no) {
  const cands = lessonCands(sid);
  const nt = normTitle(title);
  const tkeys = tightKeys(title);

  /* ١) مطابقة متسامحة: نفس الاسم بعد تجاهل المسافات وعلامات الترقيم */
  if (cands.length) {
    const tight = tightHitsIn(cands, tkeys);
    if (tight.length === 1) {
      if (nt && normTitle(tight[0].lesson) === nt) return { kind: "exact", hit: tight[0] };
      return { kind: "tight", hit: tight[0], why: "نفس الاسم بعد تجاهل المسافات والعلامات" };
    }
  }

  /* ٢) المادة اللي في الملف ملهاش دروس — جرّب كل المواد */
  if (!cands.length) {
    if (sid) {
      const alt = tightHitsIn(lessonCands(null), tkeys);
      if (alt.length === 1) {
        return { kind: "cross", hit: alt[0], subject: alt[0].subject, why: "المادة ملهاش دروس — الاسم مطابق لدرس في مادة تانية" };
      }
      if (alt.length > 1) return { kind: "ambiguous", why: "الاسم مطابق لأكتر من درس في مواد مختلفة" };
    }
    return { kind: "orphan", why: "مفيش درس بالاسم ده — هيتكتب بالاسم اللي في الملف" };
  }

  /* ٣) باقي المطابقات القديمة زي ما هي */
  let hits = cands.filter(function (c) { return normTitle(c.lesson) === nt && nt; });
  if (hits.length === 1) return { kind: "exact", hit: hits[0] };
  if (hits.length > 1) return { kind: "ambiguous", why: "أكتر من درس بنفس الاسم بالظبط" };

  hits = cands.filter(function (c) {
    const n = normTitle(c.lesson);
    if (!n || !nt) return false;
    const a = n.indexOf(nt) !== -1, b = nt.indexOf(n) !== -1;
    return (a || b) && Math.min(n.length, nt.length) >= 8;
  });
  if (hits.length === 1) return { kind: "loose", hit: hits[0], why: "الاسم قريب من «" + hits[0].lesson + "»" };
  if (hits.length > 1) return { kind: "ambiguous", why: "أكتر من درس قريب من الاسم" };

  const want = no || numOf(title);
  if (want) {
    if (unit) {
      hits = cands.filter(function (c) { return String(c.unit) === String(unit) && numOf(c.lesson) === want; });
      if (hits.length === 1) return { kind: "loose", hit: hits[0], why: "وحدة " + unit + " · درس رقم " + want };
      if (hits.length > 1) return { kind: "ambiguous", why: "أكتر من درس بنفس الرقم في الوحدة" };
    }
    hits = cands.filter(function (c) { return numOf(c.lesson) === want; });
    if (hits.length === 1) return { kind: "loose", hit: hits[0], why: "درس رقم " + want };
    if (hits.length > 1) return { kind: "ambiguous", why: "أكتر من درس بنفس الرقم" };
  }

  let best = null, bestScore = 0, tie = false;
  cands.forEach(function (c) {
    const sc = tokenScore(title, c.lesson);
    if (sc > bestScore) { bestScore = sc; best = c; tie = false; }
    else if (sc === bestScore && sc > 0) tie = true;
  });
  if (best && bestScore >= 0.75 && !tie) return { kind: "loose", hit: best, why: "تشابه " + Math.round(bestScore * 100) + "%" };
  if (best && bestScore >= 0.75 && tie) return { kind: "ambiguous", why: "أكتر من درس قريب بنفس الدرجة" };

  /* ٤) مفيش درس مطابق — يتكتب بالاسم اللي في الملف */
  return { kind: "orphan", why: "مش مطابق لدرس — هيتكتب بالاسم ده" };
}

function normQ(q) {
  const text = q.q || q.question || q.text || q.prompt || "";
  let opts = q.options || q.choices || q.answers || q.opts || [];
  if (opts && typeof opts === "object" && !Array.isArray(opts)) {
    opts = Object.keys(opts).sort().map(function (k) { return opts[k]; });
  }
  const ans = q.answer != null ? q.answer : (q.correct != null ? q.correct : q.right);
  let idx = 0;
  if (typeof ans === "number") idx = ans;
  else {
    const s = latDigits(String(ans == null ? "" : ans)).trim();
    const L = { "أ": 0, "ا": 0, "a": 0, "ب": 1, "b": 1, "ج": 2, "c": 2, "د": 3, "d": 3 };
    if (L[s.toLowerCase()] != null && L[s.toLowerCase()] < opts.length) idx = L[s.toLowerCase()];
    else {
      const hit = opts.findIndex(function (o) { return arNorm(o) === arNorm(s); });
      idx = hit >= 0 ? hit : 0;
    }
  }
  if (idx < 0 || idx >= opts.length) idx = 0;
  return {
    q: String(text || "").trim(), options: (opts || []).map(function (o) { return String(o); }),
    answer: idx, page: String(q.page || q.bookPage || q.p || "").trim(),
    explain: String(q.explain || q.explanation || "").trim()
  };
}

function collectSets(json) {
  const out = [];
  function push(o, subjHint) {
    if (!o || typeof o !== "object") return;
    const subject = o.subject || o.subj || o.material || o.subjectId || subjHint || "";
    if (Array.isArray(o.lessons)) { o.lessons.forEach(function (l) { push(l, subject); }); return; }
    if (Array.isArray(o.questions)) {
      out.push({
        subject: subject, unit: o.unit != null ? String(o.unit) : "",
        lesson: o.lesson || o.title || o.name || o.lessonTitle || "",
        book: o.book || o.source || o.bookName || "", questions: o.questions
      });
      return;
    }
    if (o.q || o.question || o.text) {
      out.push({
        subject: subject, unit: o.unit != null ? String(o.unit) : "",
        lesson: o.lesson || o.title || o.lessonTitle || "", book: o.book || o.source || "",
        questions: [o]
      });
    }
  }
  if (Array.isArray(json)) json.forEach(function (x) { push(x); });
  else if (json && typeof json === "object") {
    const arr = json.subjects || json.data || json.sets || json.reviews || json.items || json.content;
    if (Array.isArray(arr)) arr.forEach(function (x) { push(x); });
    else push(json);
  }
  return out;
}

function buildImportRows(text) {
  let json;
  try { json = JSON.parse(text); } catch (e) { return { err: "الملف مش JSON صحيح — اتأكد من الأقواس والفواصل." }; }
  const sets = collectSets(json);
  if (!sets.length) return { err: "مفيش أسئلة في الملف بالشكل المفهوم." };
  const rows = sets.map(function (st) {
    const sid = subjectFromName(st.subject) || (st.subject && (CONTENT.subjects || []).filter(function (s) { return s.id === st.subject; })[0] ? st.subject : null);
    const qs = (st.questions || []).map(normQ).filter(function (q) { return q.q && q.options.length >= 2; });
    const row = { subject: sid, subjectRaw: st.subject, unit: st.unit, lesson: st.lesson, book: st.book, qs: qs, match: null };
    const m = matchLesson(sid, st.lesson, st.unit, numOf(st.lesson));
    row.match = m;
    if (m.hit && m.hit.subject && m.hit.subject !== row.subject) {
      row.subject = m.hit.subject;
      row.match = { kind: "cross", hit: m.hit, subject: m.hit.subject, why: m.why || "المادة اتظبطت من اسم الدرس" };
    }
    if (!row.subject && !row.match.hit) row.match = { kind: "none", why: "المادة مش معروفة" };
    if (!qs.length) row.match = { kind: "none", why: "مفيش أسئلة صالحة (محتاجة سؤال واختيارين على الأقل)" };
    return row;
  });
  return { rows: rows };
}

function revImportKey(row) {
  const l = row.match.hit ? row.match.hit.lesson : row.lesson;
  let h = 0;
  const s = arNorm(String(l));
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return "rvi-" + row.subject + "-" + String((row.match.hit ? row.match.hit.unit : row.unit) || "0") + "-" + h.toString(36);
}

function reviewImportHTML() {
  let h = '<div class="imp-card">' +
    '<div class="imp-top"><span class="tag">استيراد المراجعة من ملف</span><span class="small">JSON</span></div>' +
    '<p class="rule" style="margin:0 0 10px">الصق محتوى الملف أو اختار الملف، ودوس «راجع قبل الاستيراد» — هيوريك كل مجموعة اتطابقت مع أنهي درس، واللي ماطابقش. مفيش حاجة بتتكتب غير لما تدوس «استورد».</p>' +
    '<textarea id="ri-text" class="imp-text" dir="ltr" placeholder=\'[{"subject":"history","lesson":"...","book":"...","questions":[{"q":"...","options":["..."],"answer":1,"page":42}]}]\'>' + esc(REVIMP.text || "") + '</textarea>' +
    '<div class="rem-row">' +
      '<input type="file" id="ri-file" accept=".json,application/json" class="imp-file">' +
      '<button type="button" class="btn btn-gold" id="ri-preview">راجع قبل الاستيراد</button>' +
      '<button type="button" class="btn btn-ghost" id="ri-clear">مسح</button>' +
    "</div>";
  if (REVIMP.err) h += '<div class="form-msg err">' + esc(REVIMP.err) + "</div>";
  if (REVIMP.ok) h += '<div class="form-msg ok">' + esc(REVIMP.ok) + "</div>";
  if (REVIMP.rows) {
    const rows = REVIMP.rows;
    const impOk = function (r) { return r.match.kind === "exact" || r.match.kind === "tight" || r.match.kind === "cross" || r.match.kind === "loose" || r.match.kind === "orphan"; };
    const exact = rows.filter(function (r) { return r.match.kind === "exact" || r.match.kind === "tight" || r.match.kind === "cross"; });
    const loose = rows.filter(function (r) { return r.match.kind === "loose"; });
    const orphan = rows.filter(function (r) { return r.match.kind === "orphan"; });
    const bad = rows.filter(function (r) { return !impOk(r); });
    const qOk = exact.concat(loose, orphan).reduce(function (a, r) { return a + r.qs.length; }, 0);
    h += '<div class="imp-sum">' +
      '<span class="tag">' + exact.length + " مطابق</span>" +
      '<span class="tag soft">' + loose.length + " مطابق تقريبي</span>" +
      '<span class="tag soft">' + orphan.length + " من غير درس مطابق</span>" +
      '<span class="tag soft">' + bad.length + " مش هيتكتب</span>" +
      '<span class="tag soft">' + qOk + " سؤال هيتكتب</span></div>";
    h += '<div class="imp-list">' + rows.map(function (r) {
      const ok = impOk(r);
      const badge = (r.match.kind === "exact" || r.match.kind === "tight" || r.match.kind === "cross") ? '<span class="imp-b ok">مطابق</span>'
        : r.match.kind === "loose" ? '<span class="imp-b warn">تقريبي</span>'
        : r.match.kind === "orphan" ? '<span class="imp-b warn">بدون درس مطابق</span>'
        : '<span class="imp-b bad">' + (r.match.kind === "ambiguous" ? "ملتبس" : "مش مطابق") + "</span>";
      const exists = ok && (S.adminItems || []).some(function (x) { return x.id === revImportKey(r); });
      const tail = r.match.kind === "orphan"
        ? " · مش مطابق لدرس — هيتكتب بالاسم ده"
        : (ok ? " → " + esc(r.match.hit.lesson) : " · " + esc(r.match.why || ""));
      return '<div class="imp-row' + (ok ? "" : " off") + '">' + badge +
        '<span class="imp-main"><b dir="auto">' + esc(r.lesson || "(بدون اسم درس)") + "</b><span>" +
          esc(r.subject ? subjectLabel(r.subject) : (r.subjectRaw || "بدون مادة")) +
          (r.unit ? " · وحدة " + esc(r.unit) : "") +
          tail +
          (exists ? " · موجود قبل كده (هيتحدّث)" : "") +
        "</span></span>" +
        '<span class="imp-n">' + r.qs.length + " سؤال</span></div>";
    }).join("") + "</div>";
    h += '<div class="form-actions" style="margin-top:12px">' +
      '<button type="button" class="btn btn-gold" id="ri-import"' + (qOk ? "" : " disabled") + ">استورد " + qOk + " سؤال</button>" +
      "</div>";
    if (bad.length) h += '<p class="note">المجموعات الملتبسة أو اللي مادتها مش معروفة مش هتتكتب — ظبط اسم الدرس أو المادة في الملف، أو ضيفها بإيدك من الفورم فوق.</p>';
    if (orphan.length) h += '<p class="note">اللي مالهوش درس مطابق هيتكتب بالاسم اللي في الملف، وهيظهر في المنصة لما يبقى فيه درس بالاسم ده.</p>';
  }
  h += "</div>";
  return h;
}

function riPreview() {
  const ta = document.getElementById("ri-text");
  const text = ta ? ta.value : "";
  REVIMP.err = ""; REVIMP.ok = "";
  if (!String(text || "").trim()) { REVIMP.rows = null; REVIMP.err = "الصق محتوى JSON الأول."; renderAdmin(); return; }
  const res = buildImportRows(text);
  if (res.err) { REVIMP.rows = null; REVIMP.err = res.err; renderAdmin(); return; }
  REVIMP.text = text;
  REVIMP.rows = res.rows;
  renderAdmin();
}

function riImport() {
  const rows = (REVIMP.rows || []).filter(function (r) {
    return r.match.kind === "exact" || r.match.kind === "tight" || r.match.kind === "cross" || r.match.kind === "loose" || r.match.kind === "orphan";
  });
  if (!rows.length) return;
  const orphanN = rows.filter(function (r) { return r.match.kind === "orphan"; }).length;
  const matchN = rows.length - orphanN;
  let i = 0, done = 0;
  const jobs = rows.map(function (r) {
    const id = revImportKey(r);
    const unit = String((r.match.hit ? r.match.hit.unit : r.unit) || "");
    const lesson = r.match.hit ? r.match.hit.lesson : r.lesson;
    const data = {
      type: "review", subject: r.subject, unit: unit, lesson: lesson,
      book: r.book || "", questions: r.qs, imported: true, updatedAt: Date.now(), createdBy: S.user.uid
    };
    return function () {
      return api.saveContent(id, data).then(function () { done++; });
    };
  });
  let chain = Promise.resolve();
  jobs.forEach(function (j) { chain = chain.then(j).catch(function () {}); });
  chain.then(function () {
    REVIMP.ok = "اتكتب " + done + " مجموعة مراجعة ✓ — " +
      (matchN ? matchN + " اتطابقت مع دروس المنصة" : "") +
      (matchN && orphanN ? "، و" : "") +
      (orphanN ? orphanN + " من غير درس مطابق اتكتبت بالاسم اللي في الملف" : "") + ".";
    REVIMP.rows = null;
    REVIMP.text = "";
    return refreshContent(true);
  }).catch(function () { REVIMP.err = "حصلت مشكلة في الحفظ — جرّب تاني."; renderAdmin(); });
}

document.addEventListener("click", function (e) {
  const t = e.target && e.target.closest ? e.target.closest("#ri-preview,#ri-import,#ri-clear") : null;
  if (!t) return;
  if (t.id === "ri-preview") { riPreview(); return; }
  if (t.id === "ri-import") { riImport(); return; }
  if (t.id === "ri-clear") {
    REVIMP.rows = null; REVIMP.err = ""; REVIMP.ok = ""; REVIMP.text = "";
    renderAdmin();
    return;
  }
});

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "ri-text") REVIMP.text = e.target.value;
});

document.addEventListener("change", function (e) {
  if (!e.target || e.target.id !== "ri-file") return;
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = function () {
    const ta = document.getElementById("ri-text");
    if (ta) ta.value = String(rd.result || "");
    REVIMP.err = ""; REVIMP.ok = "";
    renderAdmin();
    const ta2 = document.getElementById("ri-text");
    if (ta2) ta2.value = String(rd.result || "");
  };
  rd.readAsText(f);
});

/* ---------- الأساتذة (أدمن) ---------- */
function teacherDocs() {
  return (S.adminItems || []).filter(function (x) { return x.type === "teacher"; });
}

function fmtT(t) {
  const p = String(t || "").split(":");
  if (p.length < 2) return "";
  const h = parseInt(p[0], 10), mm = p[1];
  const ap = h < 12 ? "ص" : "م";
  let h12 = h % 12; if (h12 === 0) h12 = 12;
  return h12 + ":" + mm + " " + ap;
}
function teacherTimes(t) {
  const list = (t && t.times instanceof Array ? t.times : []).filter(Boolean).map(fmtT).filter(Boolean);
  return list.join(" و ");
}

function teacherById(id) {
  return teacherDocs().filter(function (x) { return x.id === id; })[0] || null;
}

function teacherAdminHTML() {
  const subj = S.tSubj || ((CONTENT.subjects || [])[0] || {}).id || "";
  S.tSubj = subj;
  const list = teacherDocs().filter(function (t) { return t.subject === subj; });
  let h = '<div class="form-grid" id="t-form">' +
    '<label class="field"><span>المادة</span><select id="t-subject">' + subjOptions(subj) + "</select></label>" +
    '<label class="field"><span>اسم الأستاذ</span><input id="t-name" dir="auto" placeholder="أ/ محمد عبد الله"></label>' +
    '<label class="field"><span>معاد تنزيل المحاضرات</span><input id="t-time1" type="time" value="18:00"></label>' +
    '<label class="field"><span>معاد تاني (اختياري)</span><input id="t-time2" type="time"></label>' +
    '<div class="form-actions"><button type="button" class="btn btn-gold" id="t-add">ضيف الأستاذ</button></div></div>';

  if (!list.length) {
    h += '<p class="rule" style="text-align:center;margin-top:16px">مفيش أساتذة للمادة دي لسه — ضيف الأستاذ الأول، وبعدها ضيف محاضراته.</p>';
  } else {
    h += '<h2 class="step-label" style="font-size:15px">أساتذة ' + esc(subjectLabel(subj)) + "</h2>";
    h += list.map(function (t) {
      const lecs = (t.lectures || []).slice().sort(function (a, b) { return (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0); });
      const open = S.tOpen === t.id;
      const nLock = lecs.filter(function (l) { return l.locked; }).length;
      let c = '<div class="tch-adm"><div class="tch-adm-head"><b dir="auto">' + esc(t.name) + "</b>" +
        '<span class="small">' + lecs.length + " محاضرة · " + nLock + " مقفولة" +
          (teacherTimes(t) ? " · بتنزل " + teacherTimes(t) : "") + "</span>" +
        '<button type="button" class="btn btn-ghost" data-topen="' + esc(t.id) + '" style="padding:6px 10px;font-size:12.5px">' +
          (open ? "اقفل" : "محاضراته") + "</button>" +
        '<button type="button" class="btn btn-ghost" data-tdel="' + esc(t.id) + '" style="padding:6px 10px;font-size:12.5px">حذف</button></div>';
      if (open) {
        c += '<div class="tch-adm-body">' +
          '<div class="tch-times"><span class="small">مواعيد التنزيل:</span>' +
            '<input type="time" id="tt1-' + esc(t.id) + '" value="' + esc(((t.times || [])[0]) || "") + '">' +
            '<input type="time" id="tt2-' + esc(t.id) + '" value="' + esc(((t.times || [])[1]) || "") + '">' +
            '<button type="button" class="btn btn-ghost" data-tsave="' + esc(t.id) + '">احفظ المواعيد</button>' +
          "</div>";
        if (lecs.length) {
          c += '<div class="tch-list">' + lecs.map(function (l) {
            return '<div class="tch-row' + (l.locked ? " locked" : "") + '">' +
              '<span class="tch-no">' + (parseInt(l.no, 10) || 0) + "</span>" +
              '<span class="tch-title" dir="auto">' + esc(l.title || "") + "</span>" +
              '<button type="button" class="tch-badge ' + (l.locked ? "locked" : "open") + '" data-tlock="' + esc(t.id) +
                '" data-tno="' + (parseInt(l.no, 10) || 0) + '">' + (l.locked ? "مقفولة" : "مفتوحة") + "</button>" +
              '<button type="button" class="btn btn-ghost" data-tlec-del="' + esc(t.id) + '" data-tno="' + (parseInt(l.no, 10) || 0) +
                '" style="padding:4px 9px;font-size:11.5px">×</button></div>';
          }).join("") + "</div>";
        } else {
          c += '<p class="plan-hint" style="margin:0 0 10px">مفيش محاضرات لسه — ضيف أول واحدة.</p>';
        }
        c += '<div class="form-grid" style="margin-top:10px">' +
          '<label class="field"><span>عنوان المحاضرة الجديدة</span><input id="tl-title-' + esc(t.id) + '" dir="auto" placeholder="المحاضرة ٣ — الشروط والحلقات"></label>' +
          '<label class="field" style="justify-content:flex-end"><span>الحالة</span>' +
            '<label class="tch-chk"><input type="checkbox" id="tl-lock-' + esc(t.id) + '"> مقفولة للطلاب</label></label>' +
          '<div class="form-actions"><button type="button" class="btn btn-gold" data-tadd-lec="' + esc(t.id) + '">ضيف المحاضرة</button></div>' +
          "</div>";
        c += "</div>";
      }
      return c + "</div>";
    }).join("");
  }
  if (S.adminMsg) h += '<div class="form-msg ' + (S.adminErr ? "err" : "ok") + '">' + esc(S.adminMsg) + "</div>";
  return h;
}

function addTeacher() {
  const subjEl = document.getElementById("t-subject");
  const nameEl = document.getElementById("t-name");
  const subj = subjEl ? subjEl.value : "";
  const name = nameEl ? nameEl.value.trim() : "";
  if (!name) return adminErr("اكتب اسم الأستاذ.");
  const id = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const t1El = document.getElementById("t-time1");
  const t2El = document.getElementById("t-time2");
  const times = [t1El ? t1El.value : "", t2El ? t2El.value : ""].filter(Boolean);
  api.saveContent(id, {
    type: "teacher", subject: subj, name: name, lectures: [], tracks: [],
    times: times, updatedAt: Date.now(), createdBy: S.user.uid
  }).then(function () {
    S.adminMsg = "اتضاف الأستاذ ✓";
    S.adminErr = false;
    S.tSubj = subj;
    S.tOpen = id;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحفظ — اتأكد إن الـ Rules ملزوقة."); });
}

function addTeacherLecture(tid) {
  const doc = teacherById(tid);
  if (!doc) return adminErr("مش لاقي الأستاذ — حدّث الصفحة وجرّب تاني.");
  const ti = document.getElementById("tl-title-" + tid);
  const lk = document.getElementById("tl-lock-" + tid);
  const title = ti ? ti.value.trim() : "";
  if (!title) return adminErr("اكتب عنوان المحاضرة.");
  const list = (doc.lectures || []).slice();
  const no = list.reduce(function (m, l) { return Math.max(m, parseInt(l.no, 10) || 0); }, 0) + 1;
  const locked = !!(lk && lk.checked);
  list.push({ no: no, title: title, locked: locked });
  api.saveContent(tid, { lectures: list, updatedAt: Date.now() }).then(function () {
    S.adminMsg = "اتضافت المحاضرة رقم " + no + (locked ? " (مقفولة)" : "") + " ✓";
    S.adminErr = false;
    S.tOpen = tid;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحفظ المحاضرة."); });
}

function toggleTeacherLock(tid, no) {
  const doc = teacherById(tid);
  if (!doc) return;
  const list = (doc.lectures || []).map(function (l) {
    if ((parseInt(l.no, 10) || 0) !== no) return l;
    return { no: l.no, title: l.title, locked: !l.locked };
  });
  api.saveContent(tid, { lectures: list, updatedAt: Date.now() }).then(function () {
    S.adminMsg = "اتغيّرت الحالة ✓";
    S.adminErr = false;
    S.tOpen = tid;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحفظ."); });
}

function deleteTeacherLecture(tid, no) {
  const doc = teacherById(tid);
  if (!doc) return;
  const list = (doc.lectures || []).filter(function (l) { return (parseInt(l.no, 10) || 0) !== no; });
  api.saveContent(tid, { lectures: list, updatedAt: Date.now() }).then(function () {
    S.adminMsg = "اتمسحت المحاضرة ✓";
    S.adminErr = false;
    S.tOpen = tid;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحذف."); });
}

function saveTeacherTimes(tid) {
  const doc = teacherById(tid);
  if (!doc) return;
  const a = document.getElementById("tt1-" + tid);
  const b = document.getElementById("tt2-" + tid);
  const times = [a ? a.value : "", b ? b.value : ""].filter(Boolean);
  api.saveContent(tid, { times: times, updatedAt: Date.now() }).then(function () {
    S.adminMsg = times.length ? "اتحفظت المواعيد ✓" : "اتشالت المواعيد";
    S.adminErr = false;
    S.tOpen = tid;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحفظ المواعيد."); });
}

function deleteTeacherDoc(tid) {
  if (!window.confirm("تحذف الأستاذ ومحاضراته؟ الطلاب اللي مختارينه هيرجعوا يختاروا من جديد.")) return;
  api.removeContent(tid).then(function () {
    S.adminMsg = "اتحذف الأستاذ ✓";
    S.adminErr = false;
    S.tOpen = null;
    return refreshContent(true);
  }).catch(function () { adminErr("مش قادر أحذف."); });
}

document.addEventListener("click", function (e) {
  const t = e.target && e.target.closest
    ? e.target.closest("#t-add,[data-topen],[data-tdel],[data-tadd-lec],[data-tlock],[data-tlec-del],[data-tsave]")
    : null;
  if (!t) return;
  if (t.id === "t-add") { addTeacher(); return; }
  if (t.hasAttribute("data-topen")) {
    const id = t.getAttribute("data-topen");
    S.tOpen = S.tOpen === id ? null : id;
    S.adminMsg = ""; S.adminErr = false;
    renderAdmin();
    return;
  }
  if (t.hasAttribute("data-tdel")) { deleteTeacherDoc(t.getAttribute("data-tdel")); return; }
  if (t.hasAttribute("data-tadd-lec")) { addTeacherLecture(t.getAttribute("data-tadd-lec")); return; }
  if (t.hasAttribute("data-tsave")) { saveTeacherTimes(t.getAttribute("data-tsave")); return; }
  if (t.hasAttribute("data-tlock")) {
    toggleTeacherLock(t.getAttribute("data-tlock"), parseInt(t.getAttribute("data-tno"), 10) || 0);
    return;
  }
  if (t.hasAttribute("data-tlec-del")) {
    deleteTeacherLecture(t.getAttribute("data-tlec-del"), parseInt(t.getAttribute("data-tno"), 10) || 0);
    return;
  }
});

document.addEventListener("change", function (e) {
  if (e.target && e.target.id === "t-subject") {
    S.tSubj = e.target.value;
    S.adminMsg = ""; S.adminErr = false;
    S.tOpen = null;
    renderAdmin();
  }
});

/* ---------- boot ---------- */
function bootModule() {
  api.onChange(handleUser);
  setTimeout(function () { if (!S.user) renderGate(); }, 3500);
  setInterval(function () {
    if (!S.user) return;
    syncNow(true);
    if ((location.hash || "") === "#leaderboard") loadBoard();
  }, 45000);
  document.addEventListener("visibilitychange", function () { if (document.hidden && S.user) syncNow(true); });
  window.addEventListener("beforeunload", function () { if (S.user) syncNow(true); });
  if (window.RAFIQ) {
    window.RAFIQ.onRoute = function (view) {
      if (view === "team") { renderTeam(); if (S.teamCode) loadTeam(S.teamCode).then(renderTeam); }
      if (view === "profile") renderAccount();
      if (view === "leaderboard") { renderBoard(); loadBoard(); }
      if (view === "admin") {
        renderAdmin();
        if (!S.adminItems.length) refreshContent();
        if (S.adminTab === "stats" && S.stats === null && !S.statsErr) loadStats();
      }
    };
    window.RAFIQ.syncNow = syncNow;
    window.RAFIQ.onTeachersChange = function (map) {
      if (!S.user) return;
      api.patchUser(S.user.uid, { teachers: map || {} }).catch(function () {});
    };
    window.RAFIQ.onMyTeachersChange = function (list, stamp) {
      if (!S.user) return;
      api.patchUser(S.user.uid, { myTeachers: list || [], myTeachersAt: stamp || Date.now() })
        .catch(function () { toast("مش قادر أحفظ أساتذتك على السيرفر — اتحفظوا على الجهاز"); });
    };
    window.RAFIQ.onPlanChange = function (plan) {
      if (!S.user) return;
      api.patchUser(S.user.uid, { plan: plan || null }).catch(function () {});
    };
    window.RAFIQ.onDoneChange = function (done) {
      if (!S.user) return;
      api.patchUser(S.user.uid, { done: done || {} }).catch(function () {});
    };
    window.RAFIQ.onResults = function () {
      if (!S.user) return;
      api.patchUser(S.user.uid, {
        mistakes: (window.RAFIQ.getMistakes ? window.RAFIQ.getMistakes() : []),
        scores: (window.RAFIQ.getScores ? window.RAFIQ.getScores() : {}),
        updatedAt: Date.now()
      }).catch(function () {});
    };
    window.RAFIQ.onExamResult = function (examId, rec) {
      if (!S.user || !rec || !examId) return;
      api.patchUser(S.user.uid, { ["exams." + examId]: { best: rec.best || 0, passed: !!rec.passed, at: Date.now() } })
        .then(function () { return syncNow(true); })
        .catch(function () {});
    };
    syncRoute();
  }
  renderAll();
}

bootModule();

