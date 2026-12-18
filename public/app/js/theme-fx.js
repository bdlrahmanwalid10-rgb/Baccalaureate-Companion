/* تأثير الإضاءة اللي بتتبع الماوس/الإصبع على الكروت (نفس تأثير صفحة البداية) */
(function () {
  var SEL = ".card,.tile,.team-card,.request-card,.timer-card,.level,.kpi,.pstat";
  document.addEventListener("pointermove", function (e) {
    var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty("--mx", (e.clientX - r.left) + "px");
    t.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });
})();
