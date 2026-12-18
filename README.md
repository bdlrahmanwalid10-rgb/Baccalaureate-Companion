# رفيق البكالوريا — مشروع واحد (صفحة البداية + التطبيق)

```
index.html            صفحة البداية (React + Vite + Tailwind)  ← الدليل الكامل
src/                  كود صفحة البداية (App.tsx, data.ts, ...)
public/app/           التطبيق نفسه (بيتنسخ زي ما هو داخل dist/app)
  index.html          هيكل التطبيق
  app.css             ستايل التطبيق الأصلي
  app-theme.css       توحيد الألوان والتأثيرات مع صفحة البداية  ← عدّل الألوان من هنا
  js/content.js       المحتوى (محاضرات/ملخصات/أسئلة)
  js/tracks.js        المسارات والمواد
  js/app.js           منطق التطبيق
  js/firebase.js      الحسابات والفرق (Firebase)
  js/theme-fx.js      تأثير الإضاءة على الكروت
```

## التشغيل
1. Node.js 20.19+ أو 22.12+
2. `npm install`
3. `npm run dev` للتجربة، أو `npm run build` ثم `npm run preview`

صفحة البداية على `/`، والتطبيق على `/app/index.html`.
أزرار "ادخل التطبيق" في الصفحة بتفتح التطبيق، وزر "الدليل" في شريط التطبيق بيرجع للصفحة.

## النشر
انشر **محتويات** `dist` كلها (فيها `index.html` ومجلد `app`).

## تحويله لـ APK (Capacitor)
```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "رفيق البكالوريا" com.rafiq.baccalorya --web-dir=dist
npm run build
npx cap add android
npx cap sync
npx cap open android   # ومن Android Studio: Build > Build APK
```
ملاحظة: لو عايز التطبيق يفتح مباشرة بدل الصفحة، غيّر `APP_URL` في `src/data.ts` أو اجعل `server.url`/نقطة الدخول `app/index.html`.

## بناء الـ APK من الموبايل (GitHub Actions)
ارفع المشروع على GitHub (فرع main)، والـ workflow في `.github/workflows/apk.yml`
هيبني APK لوحده. بعد ما يخلص: تبويب Actions > آخر تشغيل > Artifacts > rafiq-apk.

## النشر أونلاين (GitHub Pages)
في المستودع: Settings > Pages > Source = **GitHub Actions**. بعد أي push على main
الموقع بيتنشر لوحده على `https://اسمك.github.io/اسم-المستودع/`.
(بناء الـ APK بقى يدوي من Actions > Build APK > Run workflow.)
