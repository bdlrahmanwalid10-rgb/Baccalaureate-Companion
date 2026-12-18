/* فيديو شاشة الدخول: بيشتغل مكتوم، ولو promo.mp4 مش موجود الشاشة تفضل زي ما هي */
(function () {
  var box = document.getElementById("gate-video");
  var v = document.getElementById("gate-video-el");
  var btn = document.getElementById("gate-sound");
  if (!box || !v) return;
  var promo = document.getElementById("promo-video");
  if (promo && promo.getAttribute("poster")) v.setAttribute("poster", promo.getAttribute("poster"));
  var ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>';
  var ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  function hide() { box.hidden = true; }
  function paintSound() {
    if (!btn) return;
    btn.innerHTML = v.muted ? ICON_OFF : ICON_ON;
    btn.setAttribute("aria-label", v.muted ? "تشغيل الصوت" : "كتم الصوت");
    btn.setAttribute("aria-pressed", v.muted ? "false" : "true");
  }
  v.addEventListener("error", hide);
  v.addEventListener("loadedmetadata", function () {
    box.hidden = false;
    v.muted = true;
    paintSound();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  });
  setTimeout(function () { if (!v.readyState) hide(); }, 9000);
  if (btn) {
    btn.addEventListener("click", function () {
      v.muted = !v.muted;
      if (!v.muted) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      paintSound();
    });
  }
  v.src = "promo.mp4";
})();
