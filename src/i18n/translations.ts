import { Language } from '../types';

export interface Translations {
  appTitle: string;
  nationalBadge: string;
  chatHistory: string;
  newChat: string;
  searchChats: string;
  noChatsFound: string;
  noChatsYet: string;
  pinned: string;
  today: string;
  yesterday: string;
  last7Days: string;
  older: string;
  pinChat: string;
  unpinChat: string;
  exportMarkdown: string;
  deleteChat: string;
  apiNotConfigured: string;
  nationalModeActive: string;
  cdnCustomMode: string;
  settingsAndApiKey: string;
  lightMode: string;
  darkMode: string;
  toggleSidebarClose: string;
  toggleSidebarOpen: string;
  needApiKeyBadge: string;
  nationalServerShort: string;
  cdnCustomShort: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  quickSetupTitle: string;
  quickSetupStep1: string;
  quickSetupStep2: string;
  quickSetupStep3: string;
  enterApiKeyBtn: string;
  readyToAnswer: string;
  modeChat: string;
  modeImage: string;
  modeVideo: string;
  modeStt: string;
  modeTts: string;
  modeEmbedding: string;
  sizeLabel: string;
  durationLabel: string;
  voiceLabel: string;
  audioFormatLabel: string;
  sttLanguageLabel: string;
  sttLangAuto: string;
  attachFile: string;
  attachAudio: string;
  recordAudio: string;
  stopRecording: string;
  recordingNow: string;
  attachRefImage: string;
  attachRefMedia: string;
  imageToImageActive: string;
  imageToVideoActive: string;
  videoToVideoActive: string;
  skillsLabel: string;
  activeSkillsCount: (n: number) => string;
  manageSkills: string;
  placeholderNoKey: string;
  placeholderImage: string;
  placeholderImageEdit: string;
  placeholderVideo: string;
  placeholderStt: string;
  placeholderTts: string;
  placeholderEmbedding: string;
  placeholderChat: string;
  placeholderChatMobile: string;
  stopGenerating: string;
  send: string;
  footerEncryptedNote: string;
  copyMessage: string;
  copyText: string;
  copyCode: string;
  copied: string;
  editMessage: string;
  cancel: string;
  saveAndResend: string;
  regenerate: string;
  retry: string;
  receivingResponse: string;
  generatingVideoStatus: string;
  transcribingStatus: string;
  generatingAudioStatus: string;
  generatingEmbeddingStatus: string;
  tokensUnit: string;
  imageGeneratedSuccess: string;
  videoGeneratedSuccess: string;
  audioGeneratedSuccess: string;
  transcribeSuccess: string;
  embeddingSuccess: string;
  saveImage: string;
  savingImage: string;
  saveVideo: string;
  savingVideo: string;
  saveAudio: string;
  savingAudio: string;
  copyVectorJson: string;
  dimensionsLabel: string;
  sendToChatInput: string;
  sttBadge: string;
  ttsBadge: string;
  embeddingBadge: string;
  zoomImage: string;
  fullscreen: string;
  exitFullscreen: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  contextMemoryBadge: (count: number) => string;
  contextMemoryTooltip: string;
  memoryOnLabel: (count: number, limit: number) => string;
  memoryOffLabel: string;
  memoryTokenWarningOn: string;
  memoryTokenWarningLimited: (limit: number) => string;
  memoryTokenWarningOff: string;
  memoryToggleSetting: string;
  memoryToggleSettingHint: string;
  memoryControlTitle: string;
  memoryFullChatOption: string;
  memoryCustomLimitLabel: string;
  memoryMessagesUnit: string;
  // Trash bin & Delete confirmation
  trashBin: string;
  trashEmpty: string;
  backToChats: string;
  restoreChat: string;
  deleteForever: string;
  emptyTrash: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: (title: string) => string;
  deletePermanentQuestion: string;
  moveToTrashBtn: string;
  deletePermanentlyBtn: string;
  // Model Picker
  selectModel: string;
  searchModels: string;
  syncModels: string;
  syncingModels: string;
  modelsSyncedCount: (n: number) => string;
  addCustomModelPlaceholder: string;
  addBtn: string;
  favorites: string;
  allProviders: string;
  modelSwitchMemoryNote: string;
  noModelsMatch: string;
  visionBadge: string;
  imageBadge: string;
  videoBadge: string;
  reasoningBadge: string;
  customBadge: string;
  // Settings Modal
  settingsTitle: string;
  settingsSubtitle: string;
  tabConnection: string;
  tabBehavior: string;
  emergencyBannerTitle: string;
  emergencyBannerDesc: string;
  baseUrlLabel: string;
  apiKeyLabel: string;
  getApiKeyLink: string;
  testConnection: string;
  testingConnection: string;
  enterKeyFirst: string;
  connectionSuccess: (ms: number, count?: number) => string;
  backupProfilesTitle: string;
  profileNamePlaceholder: string;
  saveAsProfile: string;
  modelPricingLink: string;
  usageStatsLink: string;
  addCustomModelLabel: string;
  systemPromptLabel: string;
  temperatureLabel: string;
  maxTokensLabel: string;
  streamingToggle: string;
  sendOnEnterToggle: string;
  darkModeToggle: string;
  languageLabel: string;
  saveSettings: string;
  // Skills Modal
  skillsTitle: string;
  skillsSubtitle: string;
  createNewSkill: string;
  editSkill: string;
  skillNameLabel: string;
  skillNamePlaceholder: string;
  skillDescLabel: string;
  skillDescPlaceholder: string;
  skillPromptLabel: string;
  skillPromptPlaceholder: string;
  saveSkill: string;
  updateSkill: string;
  noActiveSkills: string;
  activeLabel: string;
  inactiveLabel: string;
  deleteSkill: string;
  builtInLabel: string;
  skillsHint: string;
  // Guide & GitHub
  usageGuideTitle: string;
  usageGuideBtn: string;
  tabGuide: string;
  githubLabel: string;
  githubRepoDesc: string;
  openGithubBtn: string;
  guideStep1Title: string;
  guideStep1Desc: string;
  guideStep1Btn: string;
  guideStep2Title: string;
  guideStep2Desc: string;
  guideStep3Title: string;
  guideStep3Desc: string;
  guideStep3Btn: string;
  guideStep4Title: string;
  guideStep4Desc: string;
  guideStep4Btn: string;
  guideTipsTitle: string;
  guideTip1: string;
  guideTip2: string;
  guideTip3: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fa: {
    appTitle: 'سپید جی‌پی‌تی',
    nationalBadge: 'نت ملی',
    chatHistory: 'تاریخچه گفتگوها',
    newChat: 'گفتگوی جدید',
    searchChats: 'جستجو در گفتگوها...',
    noChatsFound: 'گفتگویی با این عبارت پیدا نشد.',
    noChatsYet: 'هنوز گفتگویی ثبت نشده است.',
    pinned: 'سنجاق‌شده‌ها',
    today: 'امروز',
    yesterday: 'دیروز',
    last7Days: '۷ روز گذشته',
    older: 'قدیمی‌تر',
    pinChat: 'سنجاق کردن',
    unpinChat: 'برداشتن سنجاق',
    exportMarkdown: 'خروجی Markdown',
    deleteChat: 'حذف گفتگو',
    apiNotConfigured: 'کلید API تنظیم نشده',
    nationalModeActive: 'حالت نت ملی فعال',
    cdnCustomMode: 'اتصال CDN / سفارشی',
    settingsAndApiKey: 'تنظیمات و کلید API',
    lightMode: 'حالت روشن',
    darkMode: 'حالت تیره',
    toggleSidebarClose: 'بستن سایدبار',
    toggleSidebarOpen: 'باز کردن سایدبار',
    needApiKeyBadge: 'نیاز به کلید API',
    nationalServerShort: 'نت ملی (gapgpt.ir)',
    cdnCustomShort: 'CDN / سفارشی',
    welcomeTitle: 'چطور می‌توانم کمکتان کنم؟',
    welcomeSubtitle: 'دستیار هوشمند سپید جی‌پی‌تی (SepidGPT) برای استفاده پایدار از مدل‌های GPT، Claude و Gemini در شرایط نت ملی',
    quickSetupTitle: 'راهنمای شروع سریع (فقط در ۱ دقیقه)',
    quickSetupStep1: 'به سایت gapgpt.ir بروید و ثبت‌نام یا ورود کنید، سپس وارد بخش «توسعه‌دهندگان» شوید.',
    quickSetupStep2: 'از بخش «کلیدهای API» یک کلید بسازید و کپی کنید، سپس اینجا سرور «نت ملی» و کلید را وارد کنید.',
    quickSetupStep3: 'بدون نیاز به فیلترشکن از مدل‌های GPT، Claude، Gemini، تصویر، صوت و مدارها استفاده کنید.',
    enterApiKeyBtn: 'وارد کردن کلید API',
    readyToAnswer: 'آماده پاسخ‌گویی',
    modeChat: 'گفتگو',
    modeImage: 'تولید تصویر',
    modeVideo: 'تولید ویدیو',
    modeStt: 'صوت به متن',
    modeTts: 'متن به صوت',
    modeEmbedding: 'بردار',
    sizeLabel: 'ابعاد:',
    durationLabel: 'مدت:',
    voiceLabel: 'صدا:',
    audioFormatLabel: 'فرمت:',
    sttLanguageLabel: 'زبان صوت:',
    sttLangAuto: 'تشخیص خودکار',
    attachFile: 'پیوست فایل',
    attachAudio: 'انتخاب فایل صوتی',
    recordAudio: 'ضبط صدا',
    stopRecording: 'توقف ضبط',
    recordingNow: 'در حال ضبط صدا...',
    attachRefImage: 'ارسال عکس مرجع (عکس به عکس)',
    attachRefMedia: 'ارسال عکس یا ویدیو مرجع',
    imageToImageActive: 'حالت ویرایش و تبدیل عکس به عکس فعال است',
    imageToVideoActive: 'حالت تبدیل عکس به ویدیو فعال است',
    videoToVideoActive: 'حالت تبدیل ویدیو به ویدیو فعال است',
    skillsLabel: 'اسکیل‌ها',
    activeSkillsCount: (n) => (n > 0 ? `${n} اسکیل فعال` : 'اسکیل‌ها'),
    manageSkills: 'مدیریت و افزودن اسکیل',
    placeholderNoKey: 'ابتدا کلید API گپ‌جی‌پی‌تی را در تنظیمات وارد کنید...',
    placeholderImage: 'توضیح تصویر مورد نظر را بنویسید (یا عکس مرجع پیوست کنید)...',
    placeholderImageEdit: 'تغییراتی که می‌خواهید روی عکس انجام شود را بنویسید...',
    placeholderVideo: 'سناریو و جزئیات ویدیو را بنویسید (یا عکس/ویدیو مرجع پیوست کنید)...',
    placeholderStt: 'فایل صوتی پیوست کنید یا با میکروفون ضبط کنید (توضیح اختیاری برای دقت بیشتر)...',
    placeholderTts: 'متنی که می‌خواهید به صوت تبدیل شود را بنویسید...',
    placeholderEmbedding: 'متن مورد نظر برای تبدیل به بردار عددی (Embedding) را بنویسید...',
    placeholderChat: 'پیام خود را بنویسید... (Shift+Enter برای خط جدید)',
    placeholderChatMobile: 'پیام خود را بنویسید...',
    stopGenerating: 'توقف تولید',
    send: 'ارسال',
    footerEncryptedNote: 'ذخیره محلی امن روی دستگاه شما • حافظه گفتگو در تغییر مدل حفظ می‌شود',
    copyMessage: 'کپی پیام',
    copyText: 'کپی متن',
    copyCode: 'کپی کد',
    copied: 'کپی شد',
    editMessage: 'ویرایش',
    cancel: 'انصراف',
    saveAndResend: 'ذخیره و ارسال مجدد',
    regenerate: 'تولید مجدد',
    retry: 'تلاش مجدد',
    receivingResponse: 'در حال دریافت پاسخ...',
    generatingVideoStatus: 'در حال پردازش و تولید ویدیو...',
    transcribingStatus: 'در حال تبدیل صوت به متن...',
    generatingAudioStatus: 'در حال تبدیل متن به صوت...',
    generatingEmbeddingStatus: 'در حال تولید بردار (Embedding)...',
    tokensUnit: 'توکن',
    imageGeneratedSuccess: 'تصویر با موفقیت تولید شد:',
    videoGeneratedSuccess: 'ویدیو با موفقیت تولید شد:',
    audioGeneratedSuccess: 'فایل صوتی با موفقیت ساخته شد:',
    transcribeSuccess: 'متن استخراج‌شده از صوت:',
    embeddingSuccess: 'بردار عددی (Embedding) با موفقیت ساخته شد:',
    saveImage: 'ذخیره تصویر',
    savingImage: 'در حال ذخیره...',
    saveVideo: 'ذخیره ویدیو',
    savingVideo: 'در حال ذخیره...',
    saveAudio: 'ذخیره صوت',
    savingAudio: 'در حال ذخیره...',
    copyVectorJson: 'کپی بردار JSON',
    dimensionsLabel: 'ابعاد بردار',
    sendToChatInput: 'ارسال متن به کادر گفتگو',
    sttBadge: 'صوت به متن',
    ttsBadge: 'متن به صوت',
    embeddingBadge: 'بردار',
    zoomImage: 'بزرگ‌نمایی و تمام‌صفحه',
    fullscreen: 'تمام‌صفحه',
    exitFullscreen: 'خروج از تمام‌صفحه',
    zoomIn: 'بزرگ‌تر',
    zoomOut: 'کوچک‌تر',
    resetZoom: 'اندازه اصلی',
    contextMemoryBadge: (count) => `حافظه فعال (${count} پیام)`,
    contextMemoryTooltip: 'تمام پیام‌های قبلی این گفتگو حتی پس از تغییر مدل به مدل جدید ارسال می‌شوند.',
    memoryOnLabel: (count, limit) => {
      if (limit === 0) {
        return count > 0 ? `حافظه: ${count} پیام (کل چت)` : 'حافظه: کل چت';
      }
      const effective = count > 0 ? Math.min(count, limit) : limit;
      return count > 0 ? `حافظه: ${effective} از ${count} پیام` : `حافظه: ${limit} پیام`;
    },
    memoryOffLabel: 'حافظه: خاموش (کم‌مصرف)',
    memoryTokenWarningOn: 'حافظه کل چت روشن است: تمام پیام‌های قبلی ارسال می‌شوند و توکن (هزینه) بیشتری مصرف می‌کند.',
    memoryTokenWarningLimited: (limit) =>
      `حافظه محدود (${limit} پیام اخیر): برای کنترل مصرف توکن، فقط ${limit} پیام قبلی به مدل ارسال می‌شود.`,
    memoryTokenWarningOff: 'حافظه خاموش است: فقط پیام فعلی ارسال می‌شود (مصرف توکن کمتر، بدون یادآوری پیام‌های قبلی).',
    memoryToggleSetting: 'فعال‌سازی حافظه گفتگو (ارسال تاریخچه چت به مدل)',
    memoryToggleSettingHint: 'توجه: با فعال بودن حافظه، پیام‌های قبلی در هر درخواست ارسال می‌شوند و توکن بیشتری مصرف می‌شود.',
    memoryControlTitle: 'تنظیم حافظه گفتگو',
    memoryFullChatOption: 'کل چت (تمام پیام‌ها)',
    memoryCustomLimitLabel: 'تعداد پیام قبلی در حافظه:',
    memoryMessagesUnit: 'پیام',
    trashBin: 'سطل آشغال',
    trashEmpty: 'سطل آشغال خالی است.',
    backToChats: 'بازگشت به گفتگوها',
    restoreChat: 'بازیابی گفتگو',
    deleteForever: 'حذف همیشگی',
    emptyTrash: 'خالی کردن سطل آشغال',
    deleteConfirmTitle: 'حذف گفتگو',
    deleteConfirmDesc: (title) => `می‌خواهید گفتگوی «${title}» را حذف کنید؟`,
    deletePermanentQuestion: 'می‌خوای به صورت همیشگی پاک بشه و به سطل آشغال منتقل نشه؟',
    moveToTrashBtn: 'انتقال به سطل آشغال',
    deletePermanentlyBtn: 'بله، حذف همیشگی',
    selectModel: 'انتخاب مدل',
    searchModels: 'جستجوی مدل (مثلاً claude, gpt, gemini)...',
    syncModels: 'بروزرسانی از گپ‌جی‌پی‌تی',
    syncingModels: 'در حال دریافت...',
    modelsSyncedCount: (n) => `${n} مدل همگام‌سازی شد`,
    addCustomModelPlaceholder: 'شناسه مدل دلخواه (مثلاً gpt-5.6)',
    addBtn: 'افزودن',
    favorites: 'مدل‌های منتخب',
    allProviders: 'همه',
    modelSwitchMemoryNote: 'با تغییر مدل در میانه گفتگو، کل تاریخچه و حافظه همین چت حفظ می‌شود.',
    noModelsMatch: 'مدلی با این نام پیدا نشد. می‌توانید شناسه دلخواه را بالا اضافه کنید.',
    visionBadge: 'تصویر/متن',
    imageBadge: 'تولید تصویر',
    videoBadge: 'تولید ویدیو',
    reasoningBadge: 'استدلالی',
    customBadge: 'دلخواه',
    settingsTitle: 'تنظیمات اتصال و کلید API',
    settingsSubtitle: 'پیکربندی گپ‌جی‌پی‌تی برای نت ملی، شرایط اضطراری و مدیریت مدل‌ها',
    tabConnection: 'اتصال، کلید API و نت ملی',
    tabBehavior: 'مدل‌ها، زبان، پرامپت و ظاهر',
    emergencyBannerTitle: 'آماده برای شرایط نت ملی:',
    emergencyBannerDesc:
      'برای استفاده هنگام اختلال اینترنت بین‌الملل، سرور https://api.gapgpt.ir/v1 را انتخاب کنید و کلید API خود را ذخیره کنید. کلید شما به‌صورت محلی روی دستگاه خودتان ذخیره می‌شود.',
    baseUrlLabel: 'مسیر سرور (Base URL)',
    apiKeyLabel: 'کلید API گپ‌جی‌پی‌تی',
    getApiKeyLink: 'دریافت کلید از پنل گپ‌جی‌پی‌تی',
    testConnection: 'تست اتصال',
    testingConnection: 'در حال تست...',
    enterKeyFirst: 'لطفاً ابتدا کلید API خود را وارد کنید.',
    connectionSuccess: (ms, count) =>
      `اتصال برقرار شد! پینگ: ${ms} میلی‌ثانیه${count ? ` • ${count} مدل دریافت شد` : ''}`,
    backupProfilesTitle: 'پروفایل‌های کلید پشتیبان (تعویض سریع در شرایط اضطراری)',
    profileNamePlaceholder: 'نام پروفایل (مثلاً: کلید اصلی / کلید شرکت)',
    saveAsProfile: 'ذخیره به‌عنوان پروفایل',
    modelPricingLink: 'فهرست و قیمت مدل‌ها',
    usageStatsLink: 'آمار مصرف و هزینه‌ها',
    addCustomModelLabel: 'افزودن شناسه مدل دلخواه (Model ID)',
    systemPromptLabel: 'دستورالعمل پایه سیستم (System Prompt)',
    temperatureLabel: 'خلاقیت (Temperature)',
    maxTokensLabel: 'حداکثر توکن پاسخ',
    streamingToggle: 'نمایش کلمه‌به‌کلمه پاسخ (Streaming مانند ChatGPT/Claude)',
    sendOnEnterToggle: 'ارسال پیام با کلید Enter',
    darkModeToggle: 'پوسته تیره (Dark Mode)',
    languageLabel: 'زبان رابط کاربری (Interface Language)',
    saveSettings: 'ذخیره تنظیمات',
    skillsTitle: 'مدیریت اسکیل‌ها (Skills و دستورالعمل‌های هوشمند)',
    skillsSubtitle: 'دستورالعمل‌های شخصی خود را بسازید و با یک کلیک روی گفتگوها فعال کنید',
    createNewSkill: 'ساخت اسکیل جدید',
    editSkill: 'ویرایش اسکیل',
    skillNameLabel: 'نام اسکیل',
    skillNamePlaceholder: 'مثلاً: دستیار پاسخ کوتاه و نهایی',
    skillDescLabel: 'توضیح کوتاه',
    skillDescPlaceholder: 'مثلاً: فقط جواب نهایی را کوتاه و بدون حاشیه می‌دهد',
    skillPromptLabel: 'دستورالعمل اسکیل (System Instruction)',
    skillPromptPlaceholder: 'مثال: تو دستیار منی و باید فقط کوتاه جواب بدی و جواب نهایی رو بهم بدی...',
    saveSkill: 'افزودن اسکیل',
    updateSkill: 'بروزرسانی اسکیل',
    noActiveSkills: 'هیچ اسکیلی فعال نیست',
    activeLabel: 'فعال',
    inactiveLabel: 'غیرفعال',
    deleteSkill: 'حذف',
    builtInLabel: 'پیش‌فرض',
    skillsHint: 'هر اسکیلی که فعال باشد به ابتدای حافظه گفتگو تزریق می‌شود و با تغییر مدل هم پابرجا می‌ماند.',
    usageGuideTitle: 'راهنمای ساده استفاده',
    usageGuideBtn: 'راهنما و گیت‌هاب',
    tabGuide: 'راهنمای استفاده',
    githubLabel: 'مخزن گیت‌هاب سپید جی‌پی‌تی',
    githubRepoDesc: 'سورس کد کامل، گزارش باگ‌ها و دانلود آخرین نسخه‌های ویندوز و اندروید',
    openGithubBtn: 'باز کردن گیت‌هاب',
    guideStep1Title: '۱. ورود و ثبت‌نام در سایت گپ‌جی‌پی‌تی',
    guideStep1Desc: 'ابتدا وارد سایت gapgpt.ir شوید و یک حساب کاربری بسازید (یا وارد حسابتان شوید).',
    guideStep1Btn: 'باز کردن سایت GapGPT',
    guideStep2Title: '۲. رفتن به بخش توسعه‌دهندگان (Developers)',
    guideStep2Desc: 'بعد از ورود به حساب کاربری، از منوی بالای سایت وارد بخش «پلتفرم توسعه‌دهندگان» شوید.',
    guideStep3Title: '۳. دریافت و کپی کلید API',
    guideStep3Desc: 'در پنل توسعه‌دهندگان وارد قسمت «کلیدهای API» شوید، یک کلید جدید بسازید و کد آن (شروع با sk-...) را کپی کنید.',
    guideStep3Btn: 'صفحه کلیدهای API',
    guideStep4Title: '۴. وارد کردن کلید در سپید جی‌پی‌تی',
    guideStep4Desc: 'در تب «اتصال و کلید API» گزینه سرور «نت ملی» را انتخاب کنید، کلید را جای‌گذاری کرده و روی «تست اتصال» و سپس «ذخیره» بزنید.',
    guideStep4Btn: 'وارد کردن کلید API',
    guideTipsTitle: 'نکات کاربردی برنامه',
    guideTip1: 'حالت‌های مختلف: پایین کادر پیام می‌توانید بین گفتگو، تولید/ویرایش تصویر، صوت به متن (میکروفون)، متن به صوت و بردار انتخاب کنید.',
    guideTip2: 'کنترل هزینه با حافظه: با دکمه سبز «حافظه» مشخص کنید کل چت یا فقط چند پیام اخیر فرستاده شود.',
    guideTip3: 'ارسال پیام: در گوشی کلید Enter به خط جدید می‌رود و ارسال با دکمه ارسال است؛ در کامپیوتر کلید Enter پیام را می‌فرستد.'
  },
  en: {
    appTitle: 'SepidGPT',
    nationalBadge: 'National Net',
    chatHistory: 'Chat History',
    newChat: 'New Chat',
    searchChats: 'Search conversations...',
    noChatsFound: 'No matching conversations found.',
    noChatsYet: 'No conversations yet.',
    pinned: 'Pinned',
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Last 7 Days',
    older: 'Older',
    pinChat: 'Pin chat',
    unpinChat: 'Unpin chat',
    exportMarkdown: 'Export Markdown',
    deleteChat: 'Delete chat',
    apiNotConfigured: 'API Key not set',
    nationalModeActive: 'National Net Active',
    cdnCustomMode: 'CDN / Custom Endpoint',
    settingsAndApiKey: 'Settings & API Key',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    toggleSidebarClose: 'Collapse sidebar',
    toggleSidebarOpen: 'Expand sidebar',
    needApiKeyBadge: 'API Key Required',
    nationalServerShort: 'National (gapgpt.ir)',
    cdnCustomShort: 'CDN / Custom',
    welcomeTitle: 'How can I help you today?',
    welcomeSubtitle: 'SepidGPT (سپید جی‌پی‌تی) AI Client for GPT, Claude & Gemini via GapGPT — Resilient on National Net',
    quickSetupTitle: 'Quick Setup (Emergency Ready)',
    quickSetupStep1: 'Generate an API key from your GapGPT Developer Dashboard.',
    quickSetupStep2: 'Paste your API key in Settings and select the Iran Direct endpoint.',
    quickSetupStep3: 'Chat with GPT, Claude, Gemini & generate images without VPN.',
    enterApiKeyBtn: 'Configure API Key',
    readyToAnswer: 'Ready',
    modeChat: 'Chat',
    modeImage: 'Image Gen',
    modeVideo: 'Video Gen',
    modeStt: 'Audio → Text',
    modeTts: 'Text → Speech',
    modeEmbedding: 'Embedding',
    sizeLabel: 'Size:',
    durationLabel: 'Duration:',
    voiceLabel: 'Voice:',
    audioFormatLabel: 'Format:',
    sttLanguageLabel: 'Audio Lang:',
    sttLangAuto: 'Auto Detect',
    attachFile: 'Attach',
    attachAudio: 'Select Audio File',
    recordAudio: 'Record Voice',
    stopRecording: 'Stop Recording',
    recordingNow: 'Recording audio...',
    attachRefImage: 'Attach reference image (Image-to-Image)',
    attachRefMedia: 'Attach reference image or video',
    imageToImageActive: 'Image-to-Image editing mode active',
    imageToVideoActive: 'Image-to-Video mode active',
    videoToVideoActive: 'Video-to-Video mode active',
    skillsLabel: 'Skills',
    activeSkillsCount: (n) => (n > 0 ? `${n} Skill${n > 1 ? 's' : ''} Active` : 'Skills'),
    manageSkills: 'Manage & Add Skills',
    placeholderNoKey: 'Please configure your GapGPT API key in Settings first...',
    placeholderImage: 'Describe the image to generate (or attach an image to edit)...',
    placeholderImageEdit: 'Describe how you want to edit or transform the attached image...',
    placeholderVideo: 'Describe the video scene (or attach a reference image/video)...',
    placeholderStt: 'Attach an audio file or record with your mic (optional hint prompt)...',
    placeholderTts: 'Enter text to synthesize into spoken audio...',
    placeholderEmbedding: 'Enter text to convert into a numerical embedding vector...',
    placeholderChat: 'Message SepidGPT... (Shift+Enter for new line)',
    placeholderChatMobile: 'Message SepidGPT...',
    stopGenerating: 'Stop Generating',
    send: 'Send',
    footerEncryptedNote: 'Stored locally on your device • Chat memory persists across model switches',
    copyMessage: 'Copy message',
    copyText: 'Copy',
    copyCode: 'Copy code',
    copied: 'Copied',
    editMessage: 'Edit',
    cancel: 'Cancel',
    saveAndResend: 'Save & Resend',
    regenerate: 'Regenerate',
    retry: 'Retry',
    receivingResponse: 'Generating response...',
    generatingVideoStatus: 'Generating video...',
    transcribingStatus: 'Transcribing audio to text...',
    generatingAudioStatus: 'Synthesizing speech audio...',
    generatingEmbeddingStatus: 'Creating embedding vector...',
    tokensUnit: 'tokens',
    imageGeneratedSuccess: 'Image generated successfully:',
    videoGeneratedSuccess: 'Video generated successfully:',
    audioGeneratedSuccess: 'Audio synthesized successfully:',
    transcribeSuccess: 'Transcribed text:',
    embeddingSuccess: 'Embedding vector generated:',
    saveImage: 'Save Image',
    savingImage: 'Saving...',
    saveVideo: 'Save Video',
    savingVideo: 'Saving...',
    saveAudio: 'Save Audio',
    savingAudio: 'Saving...',
    copyVectorJson: 'Copy Vector JSON',
    dimensionsLabel: 'Dimensions',
    sendToChatInput: 'Use in Chat Box',
    sttBadge: 'STT',
    ttsBadge: 'TTS',
    embeddingBadge: 'Embedding',
    zoomImage: 'Zoom & Fullscreen',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    resetZoom: 'Reset Zoom',
    contextMemoryBadge: (count) => `Memory (${count} msgs)`,
    contextMemoryTooltip: 'All previous messages in this chat are preserved and sent even when switching AI models.',
    memoryOnLabel: (count, limit) => {
      if (limit === 0) {
        return count > 0 ? `Memory: ${count} msgs (Full Chat)` : 'Memory: Full Chat';
      }
      const effective = count > 0 ? Math.min(count, limit) : limit;
      return count > 0 ? `Memory: ${effective} of ${count} msgs` : `Memory: ${limit} msgs`;
    },
    memoryOffLabel: 'Memory: OFF (Low Tokens)',
    memoryTokenWarningOn: 'Full chat memory is ON: all previous messages are sent, consuming more tokens.',
    memoryTokenWarningLimited: (limit) =>
      `Limited memory (last ${limit} msg${limit > 1 ? 's' : ''}): sends only recent context to save tokens.`,
    memoryTokenWarningOff: 'Memory is OFF: only your current message is sent (lowest token usage, no prior context).',
    memoryToggleSetting: 'Enable Chat Memory (send prior conversation history)',
    memoryToggleSettingHint: 'Note: Enabling memory sends previous turns on every request and consumes more tokens.',
    memoryControlTitle: 'Chat Memory Settings',
    memoryFullChatOption: 'Full Chat (All messages)',
    memoryCustomLimitLabel: 'Previous messages to keep:',
    memoryMessagesUnit: 'msgs',
    trashBin: 'Trash',
    trashEmpty: 'Trash is empty.',
    backToChats: 'Back to Chats',
    restoreChat: 'Restore chat',
    deleteForever: 'Delete forever',
    emptyTrash: 'Empty Trash',
    deleteConfirmTitle: 'Delete Conversation',
    deleteConfirmDesc: (title) => `Do you want to delete "${title}"?`,
    deletePermanentQuestion: 'Delete permanently instead of moving to Trash?',
    moveToTrashBtn: 'Move to Trash',
    deletePermanentlyBtn: 'Delete Permanently',
    selectModel: 'Select Model',
    searchModels: 'Search models (e.g. claude, gpt, gemini)...',
    syncModels: 'Sync from GapGPT',
    syncingModels: 'Syncing...',
    modelsSyncedCount: (n) => `${n} models synced`,
    addCustomModelPlaceholder: 'Custom Model ID (e.g. gpt-5.6)',
    addBtn: 'Add',
    favorites: 'Favorites',
    allProviders: 'All',
    modelSwitchMemoryNote: 'Switching models mid-conversation preserves full chat history & memory.',
    noModelsMatch: 'No matching model found. Add a custom Model ID above.',
    visionBadge: 'Vision',
    imageBadge: 'Image Gen',
    videoBadge: 'Video Gen',
    reasoningBadge: 'Reasoning',
    customBadge: 'Custom',
    settingsTitle: 'Connection & API Key Settings',
    settingsSubtitle: 'Configure GapGPT endpoints for National Net, emergency profiles & models',
    tabConnection: 'Connection & API Key',
    tabBehavior: 'Models, Language & Behavior',
    emergencyBannerTitle: 'Ready for National Net:',
    emergencyBannerDesc:
      'Use https://api.gapgpt.ir/v1 during international internet restrictions. Your settings and API key are stored locally on your device.',
    baseUrlLabel: 'Server Base URL',
    apiKeyLabel: 'GapGPT API Key',
    getApiKeyLink: 'Get API key from GapGPT',
    testConnection: 'Test Connection',
    testingConnection: 'Testing...',
    enterKeyFirst: 'Please enter your API key first.',
    connectionSuccess: (ms, count) =>
      `Connected! Latency: ${ms}ms${count ? ` • ${count} models loaded` : ''}`,
    backupProfilesTitle: 'Backup API Key Profiles (Quick Emergency Switch)',
    profileNamePlaceholder: 'Profile name (e.g. Main Key / Work Key)',
    saveAsProfile: 'Save Profile',
    modelPricingLink: 'Models & Pricing',
    usageStatsLink: 'Usage Stats',
    addCustomModelLabel: 'Add Custom Model ID',
    systemPromptLabel: 'Base System Prompt',
    temperatureLabel: 'Temperature',
    maxTokensLabel: 'Max Response Tokens',
    streamingToggle: 'Stream responses word-by-word (ChatGPT/Claude style)',
    sendOnEnterToggle: 'Send message with Enter key',
    darkModeToggle: 'Dark Mode',
    languageLabel: 'Interface Language',
    saveSettings: 'Save Settings',
    skillsTitle: 'Skills Manager (Custom Prompt Instructions)',
    skillsSubtitle: 'Create reusable assistant skills and toggle them on any conversation',
    createNewSkill: 'Create New Skill',
    editSkill: 'Edit Skill',
    skillNameLabel: 'Skill Name',
    skillNamePlaceholder: 'e.g. Short & Final Answer Only',
    skillDescLabel: 'Short Description',
    skillDescPlaceholder: 'e.g. Always reply briefly with only the final answer',
    skillPromptLabel: 'Skill Instruction (Prompt)',
    skillPromptPlaceholder: 'Example: You are my assistant. Always answer briefly and give only the final answer...',
    saveSkill: 'Add Skill',
    updateSkill: 'Update Skill',
    noActiveSkills: 'No active skills',
    activeLabel: 'Active',
    inactiveLabel: 'Inactive',
    deleteSkill: 'Delete',
    builtInLabel: 'Built-in',
    skillsHint: 'Active skills are injected into the conversation system context and persist across model switches.',
    usageGuideTitle: 'Simple Usage Guide',
    usageGuideBtn: 'Guide & GitHub',
    tabGuide: 'Usage Guide',
    githubLabel: 'SepidGPT GitHub Repository',
    githubRepoDesc: 'Full source code, issue tracking, and Windows / Android releases',
    openGithubBtn: 'Open GitHub',
    guideStep1Title: '1. Sign Up on GapGPT',
    guideStep1Desc: 'Open gapgpt.ir and create an account or sign in.',
    guideStep1Btn: 'Open GapGPT Website',
    guideStep2Title: '2. Open the Developers Platform',
    guideStep2Desc: 'After signing in, go to the "Developers" (پلتفرم توسعه‌دهندگان) section from the menu.',
    guideStep3Title: '3. Create & Copy Your API Key',
    guideStep3Desc: 'Navigate to "API Keys", create a new token, and copy the key (starts with sk-...).',
    guideStep3Btn: 'Open API Keys Page',
    guideStep4Title: '4. Paste the Key in SepidGPT',
    guideStep4Desc: 'Go to the "Connection & API Key" tab, pick "National Net", paste your key, test connection, and save.',
    guideStep4Btn: 'Enter API Key Now',
    guideTipsTitle: 'Helpful Tips',
    guideTip1: 'Multimodal Tools: Use the bottom bar to switch between Chat, Image Gen/Edit, Speech-to-Text, TTS, and Embeddings.',
    guideTip2: 'Save Tokens with Memory: Tap the green Memory button to limit how many previous messages are sent.',
    guideTip3: 'Enter Key Behavior: On mobile/Android, Enter always inserts a new line; on desktop Windows, Enter sends (Shift+Enter for new line).'
  }
};
