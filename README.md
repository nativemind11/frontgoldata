# Questverse Studio — الفرونت (الموقع)

صفحات ثابتة (HTML + CSS + JavaScript) من غير أي أدوات بناء. بتكلّم الباك اند (ريبو `questverse-studio-api`) عن طريق عنوان واحد.
الموقع خاص: كل صفحة فيها `noindex` وفيه `robots.txt` بيمنع كل حاجة، ومفيش لينك ليه من الموقع العام.

## الإعداد الوحيد المطلوب
في `js/config.js` حط عنوان الباك اند (من غير `/` في الآخر):
```js
window.STUDIO_CONFIG = { apiBase: "https://<رابط-الباك>.vercel.app" };
```

## النشر (GitHub Pages — تلقائي)
- أي `push` على `main` بيشغّل `.github/workflows/pages.yml` وينشر الموقع.
- أول مرة بس: Settings ← Pages ← Source: **GitHub Actions**.
- مفيش `CNAME` في الريبو. لو هتربط دومين، ضيفه من Settings ← Pages ← Custom domain لما يتحدد.
- مفيش في الريبو أي سر (الـ `apiBase` عنوان عام أصلًا).
- الفرونت ده هيتنقل جوه الـ Workspace تحت `/studio/` في مرحلة لاحقة.

## اختبارات الواجهة (اختيارية)
```
npm install
npm test
```
