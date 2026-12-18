/* لو مكتبة Firebase مجابتش (مفيش نت) بعد 12 ثانية — رسالة واضحة بدل ما يقف مستني */
setTimeout(function () {
  if (window.__RAFIQ_GATE_READY) return;
  var b = document.getElementById('gate-body');
  if (!b || b.querySelector('form')) return;
  var msg = window.__RAFIQ_MODULE_LOADED
    ? 'التحميل واخد وقت. جرّب تحديث الصفحة.'
    : 'مش قادر أوصل للسيرفر. اتأكد إن فيه نت وجرّب تاني.';
  b.innerHTML = '<p class="gate-wait">' + msg + '</p>' +
    '<button class="btn btn-gold" type="button" onclick="location.reload()">جرّب تاني</button>';
}, 12000);
