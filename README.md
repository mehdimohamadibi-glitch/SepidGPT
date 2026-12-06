<div dir="rtl">

# MeliGPT — دستیار هوشمند دسکتاپ و اندروید برای شرایط نت ملی و اضطراری 🇮🇷

یک کلاینت مدرن، سریع و متن‌باز برای **ویندوز (Electron)** و **اندروید (Capacitor)** با الهام از رابط کاربری **ChatGPT** و **Claude**؛ طراحی‌شده برای کارکرد روان با زبان فارسی، رندر زنده استریم (Streaming)، فرمول‌های ریاضی و مدارهای مهندسی، و اتصال پایدار به سرویس **[گپ‌جی‌پی‌تی (GapGPT)](https://gapgpt.ir)** بدون نیاز به VPN در شرایط اینترنت ملی یا اضطراری.

---

## ✨ ویژگی‌های کلیدی

### 1. آماده برای نت ملی و شرایط اضطراری
- **تنظیم پیش‌فرض روی سرور مستقیم ایران** (`https://api.gapgpt.ir/v1`)
- امکان جابه‌جایی سریع به **CDN خارجی** (`https://api.gapapi.com/v1`) یا هر سرور دلخواه سازگار با استاندارد OpenAI
- بسته‌بندی کامل فونت‌های **Vazirmatn** و **JetBrains Mono** به‌صورت آفلاین درون برنامه (بدون وابستگی به اینترنت بین‌الملل یا Google Fonts)

### 2. مدیریت امن کلید API و تست اتصال
- رمزنگاری محلی کلید API روی ویندوز با مکانیزم امن سیستم‌عامل (`Electron safeStorage / DPAPI`)
- پشتیبانی از **چند پروفایل کلید API** (کلید اصلی و پشتیبان) برای تعویض فوری
- دکمه **تست اتصال و سنجش پینگ (Latency)** + همگام‌سازی خودکار لیست مدل‌ها

### 3. کاتالوگ ۱۰۵ مدل گپ‌جی‌پی‌تی + امکانات چندرسانه‌ای
- پشتیبانی کامل از مدل‌های **OpenAI**, **Anthropic Claude**, **Google Gemini**, **DeepSeek** و سایر ارائه‌دهندگان همراه با جستجو، فیلتر ارائه‌دهنده، ستاره‌دار کردن مدل‌های منتخب و افزودن Model ID دلخواه
- **گفتگو (Chat)** با استریم کلمه‌به‌کلمه (SSE)، دکمه توقف تولید، ارسال فایل/تصویر (Vision)، ویرایش پیام و تولید مجدد
- **تولید و ویرایش تصویر (Text-to-Image & Image-to-Image)** از مسیرهای `/images/generations` و `/images/edits`
- **تبدیل صوت به متن (Speech-to-Text)** با مدل `gapgpt/whisper-1` و **ضبط مستقیم صدا با میکروفون**
- **تبدیل متن به صوت (Text-to-Speech)** با مدل `gemini-3.8-flash-tts` همراه با پخش‌کننده صوت و ذخیره فایل
- **ساخت بردار متنی (Embeddings)** با مدل `gemini-embedding-2`
- *(تب تولید ویدیو به‌صورت آماده در رابط کاربری نگه داشته شده است تا در آینده به سرویس ویدیویی دلخواه متصل شود)*

### 4. نمایشگر حرفه‌ای ریاضی، جدول، مدار و تصاویر
- **رندر حرفه‌ای فرمول‌های ریاضی با `KaTeX`** درون کادرهای مرتب مشابه Word (پشتیبانی کامل از `\[...\]`، `\(...\)`، `$$...$$`، انتگرال، رادیکال، کسر و ماتریس)
- **جدول‌های خوانا** همراه با دکمه کپی فوری
- **نمایش مدارهای الکترونیکی و نمودارهای فنی** (`SVG`، `Mermaid` و نمودارهای `ASCII`) در [DiagramBlock.tsx](src/components/DiagramBlock.tsx)
- **نمایشگر تمام‌صفحه تصاویر (Lightbox)** با پشتیبانی از فول‌اسکرین واقعی، **زوم روی مکان اشاره‌گر موس** و جابه‌جایی (Pan) با نگه‌داشتن کلیک چپ در [ImageLightboxModal.tsx](src/components/ImageLightboxModal.tsx)

### 5. بهره‌وری، حافظه گفتگو و سطل آشغال
- **حافظه گفتگو قابل تنظیم** (کل چت یا پنجره تعداد پیام دلخواه + هشدار مصرف توکن) و حفظ تاریخچه حتی هنگام تغییر مدل در میانه گفتگو
- **مدیریت اسکیل‌ها (Skills Manager)** برای ذخیره و فعال‌سازی یک‌کلیک دستورالعمل‌های آماده
- **سطل آشغال (Trash Bin)** برای بازیابی چت‌های حذف‌شده یا حذف دائمی با تأییدیه
- **رابط کاربری واکنش‌گرا (Responsive)** مخصوص نمایشگر دسکتاپ و صفحه موبایل در اندروید + دوزبانه فوری (**فارسی RTL / انگلیسی LTR**) و تم تیره/روشن

---

## 🚀 راه‌اندازی سریع (دریافت کلید API)

1. به [پنل کلیدهای API گپ‌جی‌پی‌تی](https://gapgpt.ir/platform-v2/tokens) بروید و یک کلید API بسازید.
2. برنامه **MeliGPT** را روی ویندوز یا اندروید اجرا کنید و وارد **تنظیمات و کلید API** شوید.
3. کلید را وارد کنید، سرور **نت ملی (`https://api.gapgpt.ir/v1`)** را انتخاب نمایید و **تست اتصال** را بزنید.
4. تنظیمات را ذخیره کنید و گفتگو یا تولید محتوا را شروع کنید.

---

## 🛠️ اجرا و ساخت از سورس (ویندوز و اندروید)

پیش‌نیازها: **Node.js 20+** (و برای ساخت محلی اندروید: **Android Studio / Android SDK + Java 21**)

```bash
# نصب وابستگی‌ها
npm install

# بررسی تایپ‌های TypeScript
npm run typecheck

# اجرای نسخه توسعه دسکتاپ (Vite + Electron)
npm run dev

# ساخت نسخه تولید و پیش‌نمایش Electron
npm run build
npm run preview:electron

# ساخت فایل نصابی و نسخه پرتابل ویندوز (.exe) در پوشه release/
npm run dist:win
```

### 📱 ساخت نسخه اندروید (`.apk`)

پروژه بومی اندروید با **Capacitor** در پوشه `android/` آماده شده است:

```bash
# بیلد رابط وب و همگام‌سازی با پروژه اندروید
npm run android:sync

# باز کردن پروژه در Android Studio برای ساخت APK/AAB یا اجرا روی گوشی
npm run android:open
```

در سیستم‌هایی که **Android SDK** نصب است می‌توانید مستقیماً با Gradle نیز APK بسازید:

```bash
cd android
./gradlew assembleDebug
```

> فایل خروجی در مسیر `android/app/build/outputs/apk/debug/app-debug.apk` ایجاد می‌شود.

### ⚙️ ساخت خودکار روی گیت‌هاب (GitHub Actions)

فایل [build.yml](.github/workflows/build.yml) به‌طور خودکار با هر `push` روی شاخه `main`/`master` (یا اجرای دستی `workflow_dispatch`):
1. فایل نصابی و پرتابل **ویندوز (`.exe`)** را می‌سازد (`MeliGPT-Windows`).
2. فایل نصب **اندروید (`.apk`)** را می‌سازد (`MeliGPT-Android-APK`) و در بخش **Actions > Artifacts** برای دانلود قرار می‌دهد.

---

## 📁 ساختار پروژه

```text
├── .github/workflows/
│   └── build.yml                # ورک‌فلو ساخت خودکار ویندوز (.exe) و اندروید (.apk)
├── android/                     # پروژه بومی Capacitor اندروید (با مجوز اینترنت و میکروفون)
├── build/
│   └── icon.png                 # آیکون برنامه
├── electron/
│   ├── main.ts                  # هسته الکترون، رمزنگاری DPAPI، فول‌اسکرین، استریم SSE و APIها
│   └── preload.ts               # پل امن ارتباطی IPC بین Renderer و Main
├── src/
│   ├── components/
│   │   ├── Composer.tsx         # کادر ارسال پیام، حالت‌ها (گفتگو/تصویر/صوت/بردار) و ضبط صدا
│   │   ├── DeleteChatModal.tsx  # مدیریت سطل آشغال و حذف دائمی
│   │   ├── DiagramBlock.tsx     # رندر مدارهای SVG، Mermaid و نمودارهای ASCII
│   │   ├── ImageLightboxModal.tsx # نمایشگر تصویر تمام‌صفحه با زوم روی موس و Drag-Pan
│   │   ├── MarkdownRenderer.tsx # رندر Markdown، جدول، کد و جعبه‌های ریاضی KaTeX
│   │   ├── MessageItem.tsx      # نمایش پیام‌ها، تصاویر تولیدی و پخش‌کننده صوت TTS
│   │   ├── ModelPicker.tsx      # انتخاب‌گر پیشرفته مدل با فیلتر و جستجو
│   │   ├── SettingsModal.tsx    # تنظیمات کلید API، سرور نت ملی/CDN، پینگ و همگام‌سازی مدل‌ها
│   │   ├── Sidebar.tsx          # نوار کناری واکنش‌گرا (دراور موبایل در اندروید) و جستجوی چت
│   │   ├── SkillsModal.tsx      # مدیریت و فعال‌سازی اسکیل‌ها
│   │   └── WelcomeView.tsx      # صفحه خوش‌آمدگویی و نمونه‌های آماده
│   ├── constants/
│   │   └── models.ts            # کاتالوگ ۱۰۵ مدل GapGPT، پرامپت‌ها و تنظیمات پیش‌فرض
│   ├── i18n/
│   │   └── translations.ts      # ترجمه‌های دوزبانه فارسی و انگلیسی
│   ├── services/
│   │   └── bridge.ts            # لایه یکپارچه ارتباطی برای Electron و Android/Web
│   ├── types/
│   │   └── index.ts             # تایپ‌های TypeScript
│   ├── App.tsx                  # منطق اصلی وضعیت گفتگوها و رابط واکنش‌گرا
│   ├── index.css                # استایل Tailwind، فونت‌های آفلاین و تم تیره/روشن
│   └── main.tsx                 # نقطه ورود React
├── capacitor.config.ts          # پیکربندی Capacitor برای اندروید (ir.meligpt.app)
└── package.json                 # اسکریپت‌ها و پیکربندی Electron Builder
```

---

## 📄 لایسنس

این پروژه تحت مجوز [MIT](LICENSE) منتشر شده است.

</div>

---

## English Summary

**MeliGPT** is an open-source, bilingual (**Persian RTL / English LTR**) AI client built for **Windows Desktop (Electron)** and **Android (Capacitor)** with React, TypeScript, and Tailwind CSS — tailored for reliable operation via **[GapGPT](https://gapgpt.ir)** OpenAI-compatible endpoints (`https://api.gapgpt.ir/v1` National Net and `https://api.gapapi.com/v1` CDN) without requiring a VPN.

- **Offline-bundled typography**: `Vazirmatn` & `JetBrains Mono` bundled locally with zero external font calls
- **Secure key handling**: Encrypted local storage on Windows via Electron `safeStorage` (DPAPI), multiple backup key profiles, latency testing, and live `/v1/models` sync
- **105 synced GapGPT models & multimodal workflows**: Streaming Chat, Vision attachments, Image Generation & Image-to-Image (`/images/generations`, `/images/edits`), Speech-to-Text (`gapgpt/whisper-1` + mic recorder), Text-to-Speech (`gemini-3.8-flash-tts`), and Text Embeddings (`gemini-embedding-2`)
- **Rich technical rendering**: Word-style `KaTeX` math blocks, copyable tables, SVG/Mermaid/ASCII schematics, and a fullscreen cursor-zoom & drag-pan image lightbox
- **Productivity**: Configurable cross-model conversation memory, Skills Manager, Trash Bin with permanent-delete confirmation, and responsive mobile drawer UI for Android
- **Automated CI Builds**: GitHub Actions workflow in `.github/workflows/build.yml` compiles both Windows `.exe` installers and Android debug `.apk` packages
