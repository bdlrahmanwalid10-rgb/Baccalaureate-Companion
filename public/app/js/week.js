/* ===== أداة مشتركة: مفتاح الأسبوع (ISO week) =====
   معرّفة مرة واحدة هنا عشان السكربت العادي (واجهة الطالب) والموديول (Firebase) يستخدموا نفس الدالة
   بدل ما كل واحد يكون معرّفها في نطاق مختلف. */
window.RAFIQ_WEEK = (function () {
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function weekKey(d) {
    d = d || new Date();
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    var w = Math.ceil(((t - y0) / 86400000 + 1) / 7);
    return t.getUTCFullYear() + "-W" + pad(w);
  }
  return { pad: pad, weekKey: weekKey };
})();
