<div dir="rtl">

# سپید جی‌پی‌تی (SepidGPT) — دستیار هوشمند فوق‌سبک ویندوز و اندروید برای شرایط نت ملی 🇮🇷

یک کلاینت مدرن، فوق‌سبک و متن‌باز برای **ویندوز (Tauri v2 + WebView2)** و **اندروید (Capacitor)** با رابط کاربری الهام‌گرفته از **ChatGPT** و **Claude**؛ طراحی‌شده برای کارکرد روان با زبان فارسی، رندر زنده استریم (Streaming)، فرمول‌های ریاضی و مدارهای مهندسی، و اتصال پایدار به سرویس **[گپ‌جی‌پی‌تی (GapGPT)](https://gapgpt.ir)** بدون نیاز به VPN در شرایط اینترنت ملی یا اضطراری.

---

## ✨ ویژگی‌های کلیدی

### 1. فوق‌سبک و بهینه (مهاجرت از Electron به Tauri v2)
- حذف کامل موتور سنگین Electron (~۱۲۲ مگابایت) و جایگزینی با **Tauri v2** (بک‌اند بومی **Rust** + **WebView2** ویندوز) برای دستیابی به نصابی چندمگابایتی، اجرای سریع‌تر و مصرف حافظه بسیار کمتر
- بسته‌بندی فقط زیرمجموعه‌های مورد نیاز فونت‌های آفلاین **Vazirmatn** (عربی/فارسی و لاتین) و **JetBrains Mono** (لاتین) بدون فونت‌های اضافی غیرلازم
- ذخیره‌سازی پایدار تنظیمات و تاریخچه گفتگوها به‌صورت بومی روی ویندوز و موبایل

### 2. راهنمای ساده شروع کار و آماده برای نت ملی
- دارای **بخش راهنمای ساده ۴ مرحله‌ای** در اولین ورود کاربر و تب اختصاصی **«راهنمای استفاده»** داخل تنظیمات + لینک مستقیم به **[مخزن گیت‌هاب پروژه](https://github.com/mehdimohamadibi-glitch/MeliGPT)**
- **تنظیم پیش‌فرض روی سرور مستقیم ایران** (`https://api.gapgpt.ir/v1`) و امکان سوئیچ به **CDN** (`https://api.gapapi.com/v1`) یا سرور دلخواه OpenAI-compatible
- چند پروفایل کلید API، دکمه **تست اتصال و سنجش پینگ (Latency)** و همگام‌سازی خودکار فهرست مدل‌ها

### 3. کاتالوگ ۱۰۵ مدل گپ‌جی‌پی‌تی + امکانات چندرسانه‌ای
- مدل‌های **OpenAI**، **Anthropic Claude**، **Google Gemini**، **DeepSeek** و سایر ارائه‌دهندگان همراه با جستجو، فیلتر ارائه‌دهنده، ستاره‌دار کردن مدل‌ها و افزودن Model ID دلخواه
- **گفتگو (Chat)** با استریم زنده (SSE)، توقف تولید، ارسال تصویر/فایل (Vision)، ویرایش پیام و تولید مجدد
- **تولید و ویرایش تصویر (Text-to-Image & Image-to-Image)**
- **تبدیل صوت به متن (STT)** با `gapgpt/whisper-1` و **ضبط مستقیم صدا با میکروفون**
- **تبدیل متن به صوت (TTS)** با `gemini-3.8-flash-tts` و **بردار متنی (Embeddings)** با `gemini-embedding-2`

### 4. نمایشگر حرفه‌ای ریاضی، جدول، مدار و تصاویر
- **رندر حرفه‌ای فرمول‌های ریاضی با `KaTeX`** درون کادرهای مرتب مشابه Word
- **جدول‌های خوانا** همراه با دکمه کپی، و **نمایش مدارهای الکترونیکی و نمودارها** (`SVG`، `Mermaid` و `ASCII`) در [DiagramBlock.tsx](src/components/DiagramBlock.tsx)
- **نمایشگر تمام‌صفحه تصاویر (Lightbox)** با فول‌اسکرین، زوم روی موس و کشیدن لمسی در [ImageLightboxModal.tsx](src/components/ImageLightboxModal.tsx)

### 5. تجربه موبایلی و بهره‌وری بهینه
- **بهینه‌سازی کامل اندروید:** رعایت بومی فاصله نوار وضعیت (Status Bar)، ناچ دوربین، نوار ناوبری پایین و کیبورد با `SystemBars`؛ اسکرول لمسی روان در تمام صفحات
- **رفتار هوشمند کلید Enter:** در نسخه موبایل و اندروید، زدن Enter به **خط جدید** می‌رود و پیام فقط با دکمه ارسال فرستاده می‌شود؛ در ویندوز دسکتاپ کلید Enter پیام را ارسال می‌کند (`Shift+Enter` خط جدید)
- **حافظه گفتگو قابل تنظیم** + **مدیریت اسکیل‌ها** + **سطل آشغال** با بازیابی و حذف دائمی

---

## 🚀 راهنمای استفاده خیلی ساده (شروع کار در ۴ قدم)

1. وارد سایت [`gapgpt.ir`](https://gapgpt.ir) شوید و **ثبت‌نام یا ورود** کنید.
2. از منوی سایت وارد بخش **«پلتفرم توسعه‌دهندگان» (Developers)** شوید.
3. به قسمت **«کلیدهای API»** بروید، یک کلید بسازید و کد آن (`sk-...`) را کپی کنید.
4. در **سپید جی‌پی‌تی** وارد **تنظیمات ← اتصال و کلید API** شوید، سرور **نت ملی** را انتخاب کنید، کلید را بگذارید، **تست اتصال** بزنید و ذخیره کنید!

---

## 🛠️ اجرا و ساخت از سورس (ویندوز Tauri و اندروید)

پیش‌نیازها: **Node.js 24+** (برای بیلد محلی دسکتاپ: **Rust + MSVC Build Tools**، و برای بیلد محلی اندروید: **Android SDK / Android Studio + Java 21**)

```bash
# نصب وابستگی‌ها
npm install

# بررسی تایپ‌های TypeScript
npm run typecheck

# اجرای نسخه توسعه وب
npm run dev

# اجرای نسخه توسعه دسکتاپ (Tauri)
npm run dev:tauri

# ساخت فایل نصابی سبک ویندوز (.exe با Tauri)
npm run build:tauri
```

### 📱 ساخت نسخه اندروید (`.apk`)

```bash
# بیلد وب و همگام‌سازی با پروژه اندروید
npm run android:sync

# باز کردن پروژه در Android Studio
npm run android:open
```

یا ساخت مستقیم APK در محیط دارای Android SDK:

```bash
cd android
./gradlew assembleDebug
```

### ⚙️ ساخت خودکار و انتشار Release روی گیت‌هاب

فایل [build.yml](.github/workflows/build.yml) به‌طور خودکار:
1. فایل نصابی سبک **ویندوز (`SepidGPT-Windows`)** را با **Tauri v2** می‌سازد.
2. فایل نصب **اندروید (`SepidGPT-Android-APK`)** را می‌سازد.
3. هنگام پوش‌کردن تگ نسخه (`v*`)، هر دو فایل را مستقیماً در بخش **Releases** گیت‌هاب منتشر می‌کند.

---

## 📁 ساختار پروژه

```text
├── .github/workflows/
│   └── build.yml                # ورک‌فلو ساخت خودکار ویندوز (Tauri) و اندروید (.apk)
├── android/                     # پروژه بومی Capacitor اندروید با آیکون و SystemBars بهینه
├── build/
│   └── icon.png                 # لوگوی اصلی SepidGPT
├── src-tauri/                   # هسته سبک Rust و پیکربندی Tauri v2 (جایگزین Electron)
│   ├── src/
│   │   ├── lib.rs               # دستورات امن ذخیره فایل/تنظیمات و دیالوگ بومی ویندوز
│   │   └── main.rs              # نقطه ورود ویندوز
│   ├── capabilities/
│   │   └── default.json         # مجوزهای امنیتی Tauri v2
│   ├── icons/                   # آیکون‌های دسکتاپ ویندوز
│   ├── Cargo.toml               # وابستگی‌های Rust با پروفایل کم‌حجم Release
│   └── tauri.conf.json          # تنظیمات پنجره و نصابی NSIS
├── src/
│   ├── assets/sepid-logo.png    # لوگوی درون‌برنامه‌ای SepidGPT
│   ├── components/
│   │   ├── Composer.tsx         # کادر ارسال پیام (تشخیص Enter موبایل/دسکتاپ + ضبط صدا)
│   │   ├── DeleteChatModal.tsx  # مدیریت سطل آشغال و حذف دائمی
│   │   ├── DiagramBlock.tsx     # رندر مدارهای SVG، Mermaid و نمودارهای ASCII
│   │   ├── ImageLightboxModal.tsx # نمایشگر تصویر تمام‌صفحه با زوم و کشیدن لمسی
│   │   ├── MarkdownRenderer.tsx # رندر Markdown، جدول، کد و جعبه‌های ریاضی KaTeX
│   │   ├── MessageItem.tsx      # نمایش پیام‌ها، تصاویر تولیدی و پخش‌کننده صوت TTS
│   │   ├── ModelPicker.tsx      # انتخاب‌گر مدل و باتم‌شیت موبایلی
│   │   ├── SettingsModal.tsx    # تنظیمات اتصال، رفتار و تب راهنمای استفاده
│   │   ├── Sidebar.tsx          # نوار کناری واکنش‌گرا + دسترسی سریع راهنما و گیت‌هاب
│   │   ├── SkillsModal.tsx      # مدیریت و فعال‌سازی اسکیل‌ها
│   │   ├── UsageGuideSection.tsx # راهنمای ساده ۴ مرحله‌ای + لینک گیت‌هاب
│   │   └── WelcomeView.tsx      # صفحه خوش‌آمدگویی با لوگو و راهنمای سریع
│   ├── constants/models.ts      # کاتالوگ ۱۰۵ مدل GapGPT و پرامپت‌ها
│   ├── i18n/translations.ts     # ترجمه‌های دوزبانه فارسی و انگلیسی
│   ├── services/bridge.ts       # لایه یکپارچه ارتباطی برای Tauri، Android و Web
│   ├── types/index.ts           # تایپ‌های TypeScript
│   ├── App.tsx                  # منطق اصلی، راهنمای اولین ورود و هدر
│   └── index.css                # استایل Tailwind، زیرمجموعه بهینه فونت‌ها و تم تیره/روشن
├── capacitor.config.ts          # پیکربندی Capacitor و SystemBars بومی اندروید
├── vite.config.ts               # پیکربندی بهینه‌سازی باندل Vite
└── package.json                 # اسکریپت‌ها و وابستگی‌ها
```

---

## 📄 لایسنس

این پروژه تحت مجوز [MIT](LICENSE) منتشر شده است.

</div>

---

## English Summary

**SepidGPT (سپید جی‌پی‌تی)** is a lightweight, open-source, bilingual (**Persian RTL / English LTR**) AI client built for **Windows Desktop (Tauri v2)** and **Android (Capacitor)** — re-engineered from Electron to Tauri v2 for dramatically smaller desktop installer size and lower memory usage, tailored for reliable access to **[GapGPT](https://gapgpt.ir)** (`https://api.gapgpt.ir/v1` National Net and `https://api.gapapi.com/v1` CDN).

- **Lightweight Tauri v2 Desktop**: Replaces Electron + Chromium bundling with native Windows WebView2 + Rust backend (`src-tauri/`)
- **Minimal offline font footprint**: Ships only required `arabic` + `latin` font subsets (`Vazirmatn` & `JetBrains Mono`)
- **Beginner-friendly onboarding & GitHub integration**: First-launch 4-step GapGPT API guide, dedicated Guide tab in Settings, and direct links to the [GitHub repository](https://github.com/mehdimohamadibi-glitch/MeliGPT)
- **Mobile-first Android UX**: Native `SystemBars` inset handling, smooth touch scrolling, mobile Enter-as-newline (`enterKeyHint="enter"`), bottom-sheet model picker, and custom SepidGPT launcher icons
- **105 GapGPT models & scientific rendering**: Streaming Chat, Vision, Image Gen/Edit, Whisper STT + Mic, TTS, Embeddings, KaTeX math cards, tables, SVG/Mermaid/ASCII schematics, and gesture lightbox
