## سپید ۲.۲.۱

### کدام فایل را بگیرم؟

- **ویندوز:** فایل `SepidGPT_2.2.1_x64-setup.exe` را دانلود و نصب کن.
- **اندروید:** فایل `SepidGPT-Android.apk` را دانلود و نصب کن. این فایل Release است و با کلید ثابت برنامه امضا شده است.
- فایل ZIP وب، فایل `.sig`، فایل `latest.json` و Source code برای نصب معمولی لازم نیستند.

راهنمای قدم‌به‌قدم: [README](https://github.com/mehdimohamadibi-glitch/SepidGPT#readme).

### اگر اندروید قدیمی را نصب داری

نسخهٔ آزمایشی قدیمی با امضای دیگری ساخته شده بود. **قبل از حذف آن** از «پشتیبان‌گیری و بازیابی» یک فایل پشتیبان بگیر و بیرون برنامه نگه دار؛ کلید API را هم نزد خودت داشته باش. سپس فقط این یک بار، نسخهٔ قدیمی را حذف کن، این نسخه را نصب کن و چت‌ها را از پشتیبان بازیابی کن. حذف برنامه بدون پشتیبان، اطلاعات محلی را پاک می‌کند. نسخه‌های Release بعدی با همین کلید، بدون حذف برنامه ارتقا پیدا می‌کنند.

### به‌روزرسانی‌های بعدی

برنامه وجود نسخهٔ جدید را خودکار بررسی می‌کند و دکمهٔ «دانلود و نصب» نشان می‌دهد. در اندروید، اجازهٔ نصب و تأیید نهایی با خود سیستم‌عامل است. در ویندوز، آپدیتر رسمی Tauri امضای فایل را بررسی می‌کند و پس از نصب برنامه را دوباره باز می‌کند. نسخه‌های ویندوز قبل از ۲.۲.۰ نیاز دارند این نسخه را یک بار دستی نصب کنند.

امضای آپدیت ویندوز جای گواهی تجاری ناشر را نمی‌گیرد؛ ویندوز ممکن است ناشر نصاب را ناشناس نشان دهد. دسترسی به گیت‌هاب برای بررسی و دانلود آپدیت لازم است.

---

Android APK: fixed release signing key, verified by `apksigner` in CI. Windows updater artifacts:
signed with the pinned Tauri update key. Release includes updater metadata, detached installer
signature and SHA-256 checksums. Signing material is kept outside the repository and in Actions
Secrets. Native installation/update on a physical device is still a separate acceptance check.
