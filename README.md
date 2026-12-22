<div dir="rtl">

# سپید | SepidGPT

**یک فضای ساده برای گفت‌وگو، حل مسئله و ساختن.**

کلاینت متن‌باز فارسی و انگلیسی برای APIهای سازگار با OpenAI، با تمرکز بر نمایش خوانای ریاضی، مدار و تصویر. ساخته‌شده با **React، TypeScript، Tauri و Capacitor** برای وب، ویندوز و اندروید.

سپید برای سرویس‌های واسطه‌ای مانند [گپ‌جی‌پی‌تی](https://gapgpt.ir) طراحی شده است. پاسخ‌ها روی سرور ارائه‌دهنده تولید می‌شوند؛ برنامه مدل محلی یا API رایگان ارائه نمی‌کند. کارکرد در اینترنت ملی به در دسترس بودن دامنهٔ API، DNS و زیرساخت ارائه‌دهنده بستگی دارد و تضمین‌شدنی نیست.

## بدون کلید API امتحان کن

در صفحهٔ شروع، **«دیدن نمونهٔ گفت‌وگو»** را انتخاب کن. نمونهٔ نیم‌جمع‌کننده شامل فرمول بولی، جدول درستی، شماتیک SVG، نمودار Mermaid و کد پایتون است. نمونه همراه برنامه است و پاسخ زندهٔ مدل نیست.

برای استفادهٔ واقعی، کلید را از ارائه‌دهنده بگیر، در «تنظیمات اتصال» آدرس پایه و کلید را وارد کن و «تست اتصال» را بزن. آدرس پیش‌فرض پروژه `https://api.gapgpt.ir/v1` است؛ آدرس فعلی را از ارائه‌دهنده بررسی کن. مدل‌های در دسترس حسابت از `/models` دریافت می‌شوند. هزینه و قابلیت‌ها به سرویس و مدل انتخاب‌شده وابسته است.

## امکانات

| بخش | رفتار |
| --- | --- |
| گفت‌وگو | استریم SSE، توقف درخواست، ویرایش پیام، تولید مجدد، تغییر مدل با حفظ تاریخچه |
| فارسی و انگلیسی | RTL/LTR، تشخیص جهت متن، فونت وزیرمتن همراه برنامه |
| ریاضی | KaTeX، فرمول درون متن و مستقل، پشتیبانی از `$…$`، `$$…$$`، `\(…\)` و `\[…\]` |
| مدار و نمودار | SVG پاک‌سازی‌شده در تصویر ایزوله، Mermaid و مدار متنی با حفظ فاصله‌ها |
| تصویر | پیوست، تصویر تولیدشده و تصویر Markdown؛ زوم با موس و دو انگشت، کشیدن و ذخیره |
| فایل | تصویر و فایل متنی/کد با محدودیت روشن حجم و تعداد؛ بدون خواندن فایل باینری به‌عنوان متن |
| تاریخچه | جست‌وجو، تغییر نام، سنجاق، سطل آشغال، خروجی Markdown و پشتیبان JSON |
| حافظهٔ مدل | کل گفتگو، تعداد محدود پیام یا فقط پیام فعلی؛ کنترل مصرف توکن |
| چندرسانه‌ای | تصویر، ویدیو، گفتار به متن، متن به صوت و بردار، در صورت پشتیبانی ارائه‌دهنده |
| ظاهر | حالت روشن و تیره، چیدمان واکنش‌گرا، مدیریت فوکوس پنجره‌ها و کاهش حرکت مطابق تنظیم سیستم |

روی دسکتاپ، Enter پیام را می‌فرستد و Shift+Enter خط جدید می‌سازد؛ در موبایل، Enter خط جدید است. تنظیم ارسال با Enter قابل تغییر است. تأیید تایپ با IME باعث ارسال ناخواسته نمی‌شود.

## تاریخچه و حریم خصوصی

در Tauri، تاریخچه در مسیر دادهٔ برنامه ذخیره می‌شود. در وب و اندروید از **IndexedDB** استفاده می‌شود؛ پیوست‌ها در مخزن جدا با شناسه ذخیره می‌شوند و رکورد چت فقط ارجاع دارد؛ تاریخچهٔ قدیمی localStorage خودکار منتقل می‌شود. خطای بارگذاری یا ذخیره به کاربر اعلام می‌شود. اگر تاریخچه نامعتبر باشد، ذخیرهٔ خودکار متوقف می‌شود تا دادهٔ قبلی بازنویسی نشود.

«پشتیبان‌گیری و بازیابی» در منوی کناری، چت‌ها، پیوست‌ها و سطل آشغال را در JSON صادر می‌کند. **تنظیمات اتصال و کلیدهای API** در خروجی نیستند؛ محتوای خود چت‌ها ممکن است خصوصی باشد. بازیابی ساختار فایل را بررسی می‌کند، موارد جدید را اضافه می‌کند و شناسه‌های تکراری را دست‌نخورده نگه می‌دارد. وارد کردن فایل تا ۵۰ مگابایت پشتیبانی می‌شود؛ هنگام تولید پاسخ، بازیابی موقتاً غیرفعال است.

کلید فعال و کلیدهای پروفایل در ویندوز با **Windows Credential Manager** و در اندروید با **Android Keystore** نگه‌داری می‌شوند؛ مهاجرت کلیدهای قدیمی پس از ذخیرهٔ امن موفق انجام می‌شود. تاریخچه و کلیدهای نسخهٔ وب رمزگذاری در حالت ذخیره ندارند. کلید در تنظیمات محلی نگه‌داری می‌شود و هنگام درخواست به سرور API انتخاب‌شده ارسال می‌شود. فونت‌ها و موتور رندر از CDN عمومی دریافت نمی‌شوند. تصویر با URL خارجی همچنان به میزبانش نیاز دارد و ممکن است منقضی شود؛ برای نگهداری دائمی از «ذخیره تصویر» استفاده کن.

## کم‌حجم بودن

- Tauri از WebView سیستم استفاده می‌کند و Chromium را همراه نصاب بسته‌بندی نمی‌کند.
- تنظیمات، نمایشگر تصویر، Markdown و موتور نمودار هنگام نیاز بارگذاری می‌شوند.
- فقط فونت‌های WOFF2 در خروجی قرار می‌گیرند؛ همهٔ فونت‌ها محلی‌اند.
- **Mermaid Tiny** محلی برای کاهش حجم استفاده می‌شود. فلوچارت و نمودارهای متداول پشتیبانی می‌شوند؛ Mindmap، Architecture، ELK و فرمول‌های داخلی Mermaid در این نسخه موجود نیستند. ریاضی متن گفتگو همچنان با KaTeX نمایش داده می‌شود.
- اندازهٔ RAM، نصاب ویندوز و APK باید روی بیلد نهایی اندازه‌گیری شود؛ اندازهٔ خروجی وب معادل اندازهٔ نصاب نیست.

## اجرا و ساخت

پیش‌نیاز: **Node.js 24+** و npm.

```sh
npm ci
npm run dev        # http://localhost:5173
npm run typecheck  # بررسی TypeScript
npm test           # تست‌های رگرسیون
npm run build      # خروجی وب در dist/
npm run preview    # مشاهدهٔ خروجی ساخته‌شده
npm run check      # تایپ، تست و بیلد
```

ویندوز به Rust stable، MSVC Build Tools و WebView2 نیاز دارد:

```sh
npm run dev:tauri
npm run build:tauri
```

اندروید به Java 21 و Android SDK سازگار با پروژه نیاز دارد:

```sh
npm run android:sync
npm run android:open
# داخل پوشه android:
./gradlew assembleDebug
```

در ویندوز از `gradlew.bat assembleDebug` استفاده کن. APK دیباگ برای آزمایش است؛ انتشار رسمی به امضا و تنظیمات ریلیز نیاز دارد.

## معماری و کیفیت

```text
src/App.tsx               مدیریت گفتگو، مدل و وضعیت درخواست
src/components/           رابط، Markdown، مدار، تصویر و پشتیبان
src/services/bridge.ts    یکپارچه‌سازی پلتفرم و ذخیره‌سازی
src/services/providers/  آداپتور OpenAI-compatible
src/services/credentials.ts مخزن امن کلیدهای بومی
src/services/assets.ts    تفکیک پیوست از تاریخچه
src/services/conversation.ts ساخت پیام و پرامپت
src/hooks/useChatEvents.ts رویدادهای پاسخ و وضعیت درخواست
src/services/stream.ts    پردازش SSE و پایان/قطع پاسخ
src/services/storage.ts   IndexedDB و صف ذخیره
src/services/backup.ts    اعتبارسنجی و ادغام پشتیبان
src/services/diagrams.ts  موتور محلی Mermaid و پاک‌سازی SVG
src/hooks/useDialog.ts    فوکوس و صفحه‌کلید پنجره‌ها
src/constants/demo.ts     نمونهٔ بدون API
tests/                   Vitest و jsdom
src-tauri/               پوستهٔ ویندوز با Rust
android/                 پوستهٔ اندروید با Capacitor
```

تست‌ها قطعه‌قطعه شدن بایت‌های فارسی در SSE، پایان بدون newline، خطای API، قطع ارتباط، پاسخ JSON، توقف، پشتیبان، ترتیب ذخیره، پیوست حجیم، فرمول، جدول، کد، SVG و زوم دو انگشتی را بررسی می‌کنند. نتایج و محدودیت‌های بررسی در [گزارش اعتبارسنجی](docs/validation.md) ثبت شده‌اند.

[GitHub Actions](.github/workflows/build.yml) بررسی کیفیت، خروجی وب، نصاب ویندوز و APK اندروید را می‌سازد. انتشار تگ `v*` پس از موفقیت بررسی‌ها، فایل‌های بومی را به Release اضافه می‌کند. راهنمای مشارکت: [CONTRIBUTING.md](CONTRIBUTING.md).

## محدودیت‌های روشن

- کاتالوگ آمادهٔ مدل‌ها تضمین دسترسی نیست؛ پاسخ `/models` و حساب ارائه‌دهنده مرجع دسترسی واقعی‌اند.
- برنامه نمایشگر است، نه شبیه‌ساز یا اعتبارسنج علمی مدار. محاسبه، مدار و کد تولیدشده نیاز به بررسی دارند.
- PDF و Office مستقیماً استخراج نمی‌شوند؛ متن استخراج‌شده یا تصویر صفحه را بفرست.
- نسخهٔ وب به CORS مجاز از طرف سرور API نیاز دارد. در اندروید، برای خطای اولیهٔ شبکه، مسیر HTTP بومی با پاسخ غیر استریم در نظر گرفته شده است.
- توقف سمت کاربر تضمین لغو پردازش یا هزینهٔ سرور نیست. پس از دریافت بخشی از پاسخ، درخواست خودکار تکرار نمی‌شود.
- تاریخچه در برنامهٔ نصب‌شده بدون شبکه قابل مشاهده است؛ پاسخ جدید به API نیاز دارد. به‌روزرسانی خودکار امضاشده تا تأمین کلید امضای ناشر فعال نیست. نسخهٔ وب service worker ندارد و باز کردن مجدد آن آفلاین تضمین نشده است.
- تست API با پاسخ ساختگی جای آزمایش زنده با کلید معتبر را نمی‌گیرد. بیلد بومی، کیبورد و ژست‌ها به آزمایش روی دستگاه واقعی هم نیاز دارند.
- `npm audit --omit=dev` برای بررسی وابستگی‌های زمان اجراست. ابزارهای توسعهٔ Capacitor هنوز هشدار زنجیرهٔ `plist` دارند؛ رفع اجباری با downgrade ناسازگار CLI انجام نشده است.

مجوز: [MIT](LICENSE).

</div>

## English

**SepidGPT** is an open-source, bilingual AI API client for web, Windows (Tauri) and Android
(Capacitor). It focuses on Persian RTL, readable KaTeX equations, Markdown tables, isolated SVG
schematics, Mermaid diagrams and a touch-friendly image viewer. An included half-adder example
lets reviewers explore rendering without an API key.

History uses native files on Tauri and IndexedDB on web/Android, with legacy migration, visible
save failures and validated JSON backup/restore that preserves existing conversation IDs.
Connection settings are excluded from backups. Native API keys use Windows Credential Manager or Android Keystore. Web keys and chat history are not encrypted at rest.

Fonts and rendering scripts ship locally. Mermaid Tiny loads on demand; mindmaps, architecture,
ELK and Mermaid's internal math are excluded to reduce the distribution. External image URLs
can expire and require their host to be reachable.

Requires Node.js 24+. Run `npm ci`, `npm run dev`, and `npm run check`. Native builds additionally
require Rust/MSVC or Android/Java toolchains. CI validates the web app and builds native artifacts
separately. Android artifacts in the existing workflow are debug builds.

A reachable provider and a valid API account are required for live generation. Availability under
restricted networking is not guaranteed; web usage also depends on CORS. This app renders model
output and does not verify calculations or simulate circuits. See [CONTRIBUTING.md](CONTRIBUTING.md).
