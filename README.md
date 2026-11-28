# إدارة مَعْلَم + خادم جدولة النشرات (Cloudflare Worker + D1)

## 1. تفعيل الواجهة (GitHub Pages)
ارفع محتويات هذا الملف إلى مستودع GitHub وفعّل GitHub Pages من `main / (root)` — التطبيق يدعم التثبيت كـ PWA.

## 2. تفعيل الخادم التلقائي (Cloudflare)
1. من لوحة Cloudflare أنشئ قاعدة بيانات **D1** باسم `malam-newsletters` وانسخ الـ `Database ID`.
2. في مستودع GitHub أضف هذه المفاتيح في **Settings → Secrets → Actions**:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `D1_DATABASE_ID`
3. شغّل Workflow النشر من تبويب **Actions**، ثم أضف متغير سري باسم `ADMIN_SECRET` في إعدادات الـ Worker على Cloudflare.
4. افتح **إدارة مَعْلَم ← إعدادات الخادم** وأدخل رابط الـ Worker و`ADMIN_SECRET`.
