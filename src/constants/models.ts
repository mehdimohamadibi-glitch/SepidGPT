import {
  AppSettings,
  EndpointPreset,
  Language,
  ModelOption,
  ModelProvider,
  SkillItem
} from '../types';

export const ENDPOINT_PRESETS: Record<
  EndpointPreset,
  {
    label: string;
    labelEn: string;
    shortLabel: string;
    shortLabelEn: string;
    url: string;
    description: string;
    descriptionEn: string;
  }
> = {
  national: {
    label: 'سرور مستقیم ایران (نت ملی / اضطراری)',
    labelEn: 'Iran Direct Server (National Net / Emergency)',
    shortLabel: 'نت ملی (gapgpt.ir)',
    shortLabelEn: 'National (gapgpt.ir)',
    url: 'https://api.gapgpt.ir/v1',
    description: 'بهترین گزینه برای اتصال مستقیم از داخل ایران و زمان محدودیت اینترنت بین‌الملل',
    descriptionEn: 'Best for direct connection inside Iran during international internet restrictions'
  },
  cdn: {
    label: 'سرور CDN خارجی (gapapi.com)',
    labelEn: 'External CDN Server (gapapi.com)',
    shortLabel: 'CDN خارجی',
    shortLabelEn: 'External CDN',
    url: 'https://api.gapapi.com/v1',
    description: 'مناسب زمانی که از خارج کشور یا با ابزار تغییر IP به شبکه متصل هستید',
    descriptionEn: 'Ideal when connecting from outside Iran or through an external route'
  },
  custom: {
    label: 'آدرس دلخواه (OpenAI Compatible)',
    labelEn: 'Custom URL (OpenAI Compatible)',
    shortLabel: 'آدرس دلخواه',
    shortLabelEn: 'Custom URL',
    url: '',
    description: 'اتصال به هر سرویس‌دهنده سازگار با استاندارد OpenAI',
    descriptionEn: 'Connect to any OpenAI-compatible API endpoint'
  }
};

export function isSttModelId(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return id.includes('whisper') || id.includes('transcribe') || id.includes('stt');
}

export function isTtsModelId(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return id.includes('tts') || id.includes('speech');
}

export function isEmbeddingModelId(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return id.includes('embedding') || id.includes('embed');
}

export function isVideoModelId(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return (
    id.includes('sora') ||
    id.includes('veo') ||
    id.includes('kling') ||
    id.includes('runway') ||
    id.includes('luma') ||
    id.includes('seedance') ||
    id.includes('video') ||
    id.includes('wan2') ||
    id.includes('hailuo')
  );
}

export function isImageModelId(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return id.includes('image') || id.includes('dall-e') || id.includes('imagen') || id.includes('flux');
}

export function inferProvider(modelId: string): ModelProvider {
  const id = modelId.toLowerCase();
  if (isSttModelId(id)) return 'STT';
  if (isTtsModelId(id)) return 'TTS';
  if (isEmbeddingModelId(id)) return 'Embedding';
  if (isVideoModelId(id)) return 'Video';
  if (isImageModelId(id)) return 'Image';
  if (id.includes('claude')) return 'Anthropic';
  if (id.includes('gemini') || id.includes('gemma')) return 'Google';
  if (id.includes('deepseek')) return 'DeepSeek';
  if (id.includes('grok')) return 'xAI';
  if (
    id.startsWith('gpt-') ||
    id.startsWith('o1') ||
    id.startsWith('o3') ||
    id.startsWith('o4') ||
    id.includes('chatgpt')
  ) {
    return 'OpenAI';
  }
  return 'Other';
}

export function modelSupportsVision(modelId: string): boolean {
  const id = modelId.toLowerCase();
  if (
    isImageModelId(id) ||
    isVideoModelId(id) ||
    isSttModelId(id) ||
    isTtsModelId(id) ||
    isEmbeddingModelId(id)
  ) {
    return false;
  }
  if (id.includes('vision') || id.includes('jev-1.14')) return true;
  if (id.includes('deepseek')) return false;
  if (
    id.startsWith('gpt-4') ||
    id.startsWith('gpt-5') ||
    id.startsWith('gpt-6') ||
    id.startsWith('gpt-chat') ||
    id.startsWith('o3') ||
    id.startsWith('o4') ||
    id.includes('claude') ||
    id.includes('gemini')
  ) {
    return true;
  }
  return false;
}

function makeTextModel(
  id: string,
  label: string,
  provider: ModelProvider,
  opts?: { description?: string; supportsVision?: boolean; isReasoning?: boolean }
): ModelOption {
  return {
    id,
    label,
    provider,
    description: opts?.description,
    supportsVision: opts?.supportsVision ?? modelSupportsVision(id),
    isReasoning: opts?.isReasoning
  };
}

/**
 * Complete GapGPT model catalog synced from https://gapgpt.ir/platform-v2/pricing
 */
export const PRESET_MODELS: ModelOption[] = [
  // Featured & Popular Text Models
  makeTextModel('gpt-6.2-sol', 'GPT-6.2 Sol', 'OpenAI', {
    description: 'مدل اصلی و سریع خانواده GPT-6 برای کدنویسی و کارهای روزمره'
  }),
  makeTextModel('gpt-6-luna', 'GPT-6 Luna', 'OpenAI', {
    description: 'سریع‌ترین و مقرون‌به‌صرفه‌ترین مدل خانواده GPT-6 برای کارهای پرتعداد'
  }),
  makeTextModel('claude-sonnet-5-5', 'Claude Sonnet 5.5', 'Anthropic', {
    description: 'جدیدترین مدل Sonnet برای کدنویسی، عامل‌های هوشمند و کارهای حرفه‌ای'
  }),
  makeTextModel('claude-opus-5-5', 'Claude Opus 5.5', 'Anthropic', {
    description: 'جدیدترین مدل Opus برای استدلال عمیق، کدنویسی و تحلیل پیشرفته',
    isReasoning: true
  }),
  makeTextModel('gapgpt-deepseek-v4.1-flash', 'DeepSeek V4.1 Flash (میزبانی ایران)', 'DeepSeek', {
    description: 'میزبانی گپ‌جی‌پی‌تی در ایران برای مکالمه، استدلال و پردازش متن'
  }),
  makeTextModel('typesafe/jev-1.14', 'Jev 1.14', 'Other', {
    description: 'پاسخ ساختاریافته و طبقه‌بندی، با پشتیبانی از تصویر',
    supportsVision: true
  }),
  makeTextModel('gapgpt-gemma-26b-a4b', 'GapGPT Gemma 26B A4B', 'Google', {
    description: 'میزبانی مستقیم GapGPT در ایران'
  }),

  // OpenAI Text Models
  makeTextModel('gpt-6.1-terra', 'GPT-6.1 Terra', 'OpenAI'),
  makeTextModel('gpt-6-astra', 'GPT-6 Astra', 'OpenAI'),
  makeTextModel('gpt-6.1-sol', 'GPT-6.1 Sol', 'OpenAI'),
  makeTextModel('gpt-6-sol', 'GPT-6 Sol', 'OpenAI'),
  makeTextModel('gpt-5.6-sol', 'GPT-5.6 Sol', 'OpenAI'),
  makeTextModel('gpt-5.6-luna', 'GPT-5.6 Luna', 'OpenAI'),
  makeTextModel('gpt-5.6-terra', 'GPT-5.6 Terra', 'OpenAI'),
  makeTextModel('gpt-5.5', 'GPT-5.5', 'OpenAI'),
  makeTextModel('gpt-5.4', 'GPT-5.4', 'OpenAI'),
  makeTextModel('gpt-5.4-mini', 'GPT-5.4 Mini', 'OpenAI'),
  makeTextModel('gpt-5.4-nano', 'GPT-5.4 Nano', 'OpenAI'),
  makeTextModel('gpt-5.2-pro', 'GPT-5.2 Pro', 'OpenAI'),
  makeTextModel('gpt-5.2', 'GPT-5.2', 'OpenAI'),
  makeTextModel('gpt-5.1', 'GPT-5.1', 'OpenAI'),
  makeTextModel('gpt-5', 'GPT-5', 'OpenAI'),
  makeTextModel('gpt-5-mini', 'GPT-5 Mini', 'OpenAI'),
  makeTextModel('gpt-5-nano', 'GPT-5 Nano', 'OpenAI'),
  makeTextModel('gpt-4.1', 'GPT-4.1', 'OpenAI'),
  makeTextModel('gpt-4.1-mini', 'GPT-4.1 Mini', 'OpenAI'),
  makeTextModel('gpt-4.1-nano', 'GPT-4.1 Nano', 'OpenAI'),
  makeTextModel('gpt-4o', 'GPT-4o', 'OpenAI'),
  makeTextModel('gpt-4o-mini', 'GPT-4o Mini', 'OpenAI'),
  makeTextModel('gpt-chat-latest', 'GPT Chat Latest', 'OpenAI'),
  makeTextModel('o3', 'OpenAI o3', 'OpenAI', { isReasoning: true }),

  // Anthropic Claude Text Models
  makeTextModel('claude-haiku-5-5', 'Claude Haiku 5.5', 'Anthropic'),
  makeTextModel('claude-fable-5-2', 'Claude Fable 5.2', 'Anthropic'),
  makeTextModel('claude-opus-5', 'Claude Opus 5', 'Anthropic', { isReasoning: true }),
  makeTextModel('claude-sonnet-5', 'Claude Sonnet 5', 'Anthropic'),
  makeTextModel('claude-fable-5-1', 'Claude Fable 5.1', 'Anthropic'),
  makeTextModel('claude-fable-5', 'Claude Fable 5', 'Anthropic'),
  makeTextModel('claude-opus-4-8', 'Claude Opus 4.8', 'Anthropic', { isReasoning: true }),
  makeTextModel('claude-opus-4-7', 'Claude Opus 4.7', 'Anthropic', { isReasoning: true }),
  makeTextModel('claude-opus-4-6', 'Claude Opus 4.6', 'Anthropic', { isReasoning: true }),
  makeTextModel('claude-sonnet-4-6', 'Claude Sonnet 4.6', 'Anthropic'),
  makeTextModel('claude-opus-4-5', 'Claude Opus 4.5', 'Anthropic'),
  makeTextModel('claude-sonnet-4-5', 'Claude Sonnet 4.5', 'Anthropic'),
  makeTextModel('claude-haiku-4-5', 'Claude Haiku 4.5', 'Anthropic'),

  // Google Gemini & Gemma Text Models
  makeTextModel('gemini-4-hydrogen', 'Gemini 4 Hydrogen', 'Google'),
  makeTextModel('gemini-4-argon', 'Gemini 4 Argon', 'Google'),
  makeTextModel('gemini-4-carbon', 'Gemini 4 Carbon', 'Google'),
  makeTextModel('gemini-3.8-flash', 'Gemini 3.8 Flash', 'Google'),
  makeTextModel('gemini-3.7-flash', 'Gemini 3.7 Flash', 'Google'),
  makeTextModel('gemini-3.6-flash', 'Gemini 3.6 Flash', 'Google'),
  makeTextModel('gemini-3.5-flash', 'Gemini 3.5 Flash', 'Google'),
  makeTextModel('gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite', 'Google'),
  makeTextModel('gemini-3.1-pro-preview', 'Gemini 3.1 Pro Preview', 'Google'),
  makeTextModel('gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite', 'Google'),
  makeTextModel('gemini-3-flash-preview', 'Gemini 3 Flash Preview', 'Google'),
  makeTextModel('gemini-2.5-pro', 'Gemini 2.5 Pro', 'Google'),
  makeTextModel('gemini-2.5-flash', 'Gemini 2.5 Flash', 'Google'),
  makeTextModel('gemini-2.5-flash-lite', 'Gemini 2.5 Flash Lite', 'Google'),
  makeTextModel('gemini-flash-lite-latest', 'Gemini Flash Lite Latest', 'Google'),
  makeTextModel('gemma-3-27b-it', 'Gemma 3 27B IT', 'Google'),

  // DeepSeek Models
  makeTextModel('deepseek-v4.1-flash', 'DeepSeek V4.1 Flash', 'DeepSeek'),
  makeTextModel('deepseek-v4-pro', 'DeepSeek V4 Pro', 'DeepSeek'),
  makeTextModel('deepseek-v4-flash', 'DeepSeek V4 Flash', 'DeepSeek'),
  makeTextModel('deepseek-v4-flash-vision-exp', 'DeepSeek V4 Flash Vision', 'DeepSeek', {
    supportsVision: true
  }),
  makeTextModel('deepseek-r1', 'DeepSeek R1', 'DeepSeek', { isReasoning: true }),
  makeTextModel('deepseek-reasoner', 'DeepSeek Reasoner', 'DeepSeek', { isReasoning: true }),

  // xAI Grok Models
  makeTextModel('grok-4.6', 'Grok 4.6', 'xAI'),
  makeTextModel('grok-4.5', 'Grok 4.5', 'xAI'),
  makeTextModel('grok-4.3', 'Grok 4.3', 'xAI'),

  // Alibaba / Qwen, Zhipu GLM, Kimi, Jev, Mimo, MiniMax
  makeTextModel('typesafe/jev-1.13', 'Jev 1.13', 'Other'),
  makeTextModel('qwen3.8-flash', 'Qwen 3.8 Flash', 'Other'),
  makeTextModel('qwen3-coder', 'Qwen 3 Coder', 'Other'),
  makeTextModel('qwen3.6-35b-a3b', 'Qwen 3.6 35B A3B', 'Other'),
  makeTextModel('gapgpt-qwen-3.6', 'GapGPT Qwen 3.6', 'Other'),
  makeTextModel('gapgpt-qwen-3.6-thinking', 'GapGPT Qwen 3.6 Thinking', 'Other', {
    isReasoning: true
  }),
  makeTextModel('qwen-plus', 'Qwen Plus', 'Other'),
  makeTextModel('kimi-3', 'Kimi 3', 'Other'),
  makeTextModel('kimi-k3', 'Kimi K3', 'Other'),
  makeTextModel('glm-5.3', 'GLM 5.3', 'Other'),
  makeTextModel('glm-5.3-flash', 'GLM 5.3 Flash', 'Other'),
  makeTextModel('glm-5.2', 'GLM 5.2', 'Other'),
  makeTextModel('glm-4.7', 'GLM 4.7', 'Other'),
  makeTextModel('glm-4-flash', 'GLM 4 Flash', 'Other'),
  makeTextModel('mimo-v2.6-pro', 'MiMo V2.6 Pro', 'Other'),
  makeTextModel('mimo-v2.6-flash', 'MiMo V2.6 Flash', 'Other'),
  makeTextModel('minimax-m3', 'MiniMax M3', 'Other'),

  // Image Models (GapGPT Pricing)
  {
    id: 'gpt-image-2.6-sunburst',
    label: 'GPT Image 2.6 Sunburst',
    provider: 'Image',
    description: 'جدیدترین مدل تولید تصویر OpenAI با جزئیات بالا و ویرایش دقیق',
    isImageModel: true
  },
  {
    id: 'gapgpt/qwen-image-2.1',
    label: 'Qwen Image 2.1 (میزبانی GapGPT)',
    provider: 'Image',
    description: 'تولید تصویر با کیفیت بالا و هزینه بسیار پایین',
    isImageModel: true
  },
  {
    id: 'gpt-image-2',
    label: 'GPT Image 2',
    provider: 'Image',
    description: 'تولید و ویرایش تصویر استاندارد OpenAI',
    isImageModel: true
  },
  {
    id: 'gpt-image-2.6-flare',
    label: 'GPT Image 2.6 Flare',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gpt-image-2.5-sunburst',
    label: 'GPT Image 2.5 Sunburst',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gpt-image-2.5-flare',
    label: 'GPT Image 2.5 Flare',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gpt-image-1-mini',
    label: 'GPT Image 1 Mini',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Gemini 3.1 Flash Lite Image',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gemini-3-pro-image-preview',
    label: 'Gemini 3 Pro Image Preview',
    provider: 'Image',
    isImageModel: true
  },
  {
    id: 'gemini-2.5-flash-image',
    label: 'Gemini 2.5 Flash Image',
    provider: 'Image',
    isImageModel: true
  },

  // Speech-to-Text Models (GapGPT Pricing)
  {
    id: 'gapgpt/whisper-1',
    label: 'GapGPT Whisper',
    provider: 'STT',
    description: 'تبدیل گفتار به متن با دقت بالا و پشتیبانی از زبان فارسی',
    isSttModel: true
  },
  {
    id: 'whisper-1',
    label: 'OpenAI Whisper-1',
    provider: 'STT',
    description: 'تبدیل صوت به متن استاندارد OpenAI',
    isSttModel: true
  },

  // Text-to-Speech Models (GapGPT Pricing)
  {
    id: 'gemini-3.8-flash-tts',
    label: 'Gemini 3.8 Flash TTS',
    provider: 'TTS',
    description: 'تبدیل متن به گفتار طبیعی، کنترل‌پذیر و چندزبانه گوگل',
    isTtsModel: true
  },
  {
    id: 'gpt-4o-mini-tts',
    label: 'GPT-4o Mini TTS',
    provider: 'TTS',
    description: 'تبدیل متن به گفتار سریع OpenAI',
    isTtsModel: true
  },

  // Embedding Models (GapGPT Pricing)
  {
    id: 'gemini-embedding-2',
    label: 'Gemini Embedding 2',
    provider: 'Embedding',
    description: 'تبدیل متن به بردار عددی با کیفیت بالا (گوگل)',
    isEmbeddingModel: true
  },
  {
    id: 'text-embedding-3-small',
    label: 'Text Embedding 3 Small',
    provider: 'Embedding',
    description: 'بردارسازی سریع و اقتصادی OpenAI',
    isEmbeddingModel: true
  },
  {
    id: 'text-embedding-3-large',
    label: 'Text Embedding 3 Large',
    provider: 'Embedding',
    description: 'بردارسازی با دقت و ابعاد بالا OpenAI',
    isEmbeddingModel: true
  },
  {
    id: 'text-embedding-ada-002',
    label: 'Text Embedding Ada 002',
    provider: 'Embedding',
    isEmbeddingModel: true
  },
  {
    id: 'gemini-embedding-001',
    label: 'Gemini Embedding 001',
    provider: 'Embedding',
    isEmbeddingModel: true
  },

  // Video placeholders (for external/future video provider URLs)
  {
    id: 'sora-2',
    label: 'Sora 2',
    provider: 'Video',
    description: 'مدل ویدیو (برای استفاده با API خارجی)',
    isVideoModel: true
  },
  {
    id: 'veo-3.1-generate-preview',
    label: 'Google Veo 3.1',
    provider: 'Video',
    description: 'مدل ویدیو (برای استفاده با API خارجی)',
    isVideoModel: true
  }
];

export const DEFAULT_SKILLS: SkillItem[] = [
  {
    id: 'skill-concise-final',
    name: 'پاسخ کوتاه و جواب نهایی',
    nameEn: 'Short & Final Answer Only',
    description: 'فقط کوتاه جواب می‌دهد و جواب نهایی را بدون حاشیه برمی‌گرداند',
    descriptionEn: 'Answers briefly and outputs only the final answer without fluff',
    prompt:
      'تو دستیار هوشمند من هستی. همیشه بسیار کوتاه، مستقیم و بدون مقدمه‌چینی جواب بده و فقط جواب نهایی و دقیق را در کوتاه‌ترین شکل ممکن به من بده.',
    builtIn: true
  },
  {
    id: 'skill-math-teacher',
    name: 'استاد ریاضی با فرمول خوانا',
    nameEn: 'Clear Math & LaTeX Formatter',
    description: 'فرمول‌ها را مرحله‌به‌مرحله با نمادگذاری استاندارد ریاضی می‌نویسد',
    descriptionEn: 'Formats integrals, roots & equations cleanly with standard LaTeX math',
    prompt:
      'در حل مسائل ریاضی و فیزیک، همه فرمول‌ها را با LaTeX استاندارد ($$...$$ برای فرمول‌های مستقل و $...$ برای فرمول داخل متن) بنویس و مراحل حل را شفاف و منظم توضیح بده.',
    builtIn: true
  },
  {
    id: 'skill-senior-dev',
    name: 'مهندس نرم‌افزار ارشد',
    nameEn: 'Senior Software Engineer',
    description: 'کد تمیز، امن و مستقیم با توضیح نکات مهم',
    descriptionEn: 'Clean, production-ready code with concise engineering explanations',
    prompt:
      'تو یک مهندس نرم‌افزار ارشد هستی. کدهای تمیز، امن و آماده اجرا بنویس، باگ‌ها و ریسک‌ها را سریع مشخص کن و از توضیحات اضافه پرهیز کن.',
    builtIn: true
  },
  {
    id: 'skill-circuit-engineer',
    name: 'مهندس برق و رسم مدار',
    nameEn: 'Circuit & Schematic Designer',
    description: 'رسم شماتیک مدار با SVG تمیز + جدول مقادیر و تحلیل KVL/KCL',
    descriptionEn: 'Draws clean SVG circuit schematics + structured calculation tables',
    prompt:
      'تو یک مهندس برق و الکترونیک هستی. برای هر مدار الکتریکی یا منطقی: ۱) شماتیک مدار را در قالب یک کد ```svg استاندارد و خوانا (با viewBox مناسب، خطوط واضح رنگ #111827، نماد استاندارد مقاومت/خازن/سلف/منبع و برچسب قطعات مثل R1, C1, V1) رسم کن، ۲) پارامترها و نتایج را در جدول Markdown مرتب بنویس، و ۳) معادلات KVL/KCL را با $$...$$ در خطوط مجزا حل کن.',
    builtIn: true
  }
];

export const SYSTEM_PROMPT_PRESETS: Array<{ id: string; title: string; titleEn: string; prompt: string }> = [
  {
    id: 'general-fa',
    title: 'دستیار جامع و منظم (سبک ChatGPT)',
    titleEn: 'Structured Bilingual Assistant (ChatGPT Style)',
    prompt:
      'شما یک دستیار هوش مصنوعی دقیق، خوش‌برخورد و حرفه‌ای هستید. به زبان کاربر (فارسی روان یا انگلیسی) ساختاریافته و با باکس‌بندی منظم پاسخ دهید. در مسائل ریاضی، علمی و مهندسی: برای هر بخش از تیتر (###) استفاده کنید، مراحل حل را در خطوط مجزا بنویسید، هر فرمول یا معادله محاسباتی را در خط جداگانه با $$...$$ قرار دهید، مقایسه‌ها را با جدول Markdown استاندارد بنویسید، و برای رسم مدارهای الکتریکی یا دیاگرام‌ها از یک بلوک ```svg تمیز با viewBox استاندارد و خطوط تیره (#111827) و برچسب قطعات یا بلوک ```mermaid استفاده کنید.'
  },
  {
    id: 'coder',
    title: 'مهندس نرم‌افزار ارشد',
    titleEn: 'Senior Software Engineer',
    prompt:
      'شما یک مهندس نرم‌افزار ارشد هستید. کدهای تمیز، امن، بهینه و قابل نگهداری بنویسید و باگ‌ها را دقیق توضیح دهید.'
  },
  {
    id: 'translator',
    title: 'مترجم تخصصی فارسی/انگلیسی',
    titleEn: 'Bilingual Translator',
    prompt:
      'شما یک مترجم حرفه‌ای متون تخصصی و عمومی هستید. متون را با حفظ لحن و دقت معنایی به فارسی معیار یا انگلیسی طبیعی ترجمه کنید.'
  },
  {
    id: 'concise',
    title: 'خلاصه و اضطراری',
    titleEn: 'Ultra-Concise Emergency',
    prompt:
      'پاسخ‌ها را بسیار کوتاه، مستقیم، بولت‌پوینت و کم‌حجم بنویسید تا در شرایط محدودیت یا کار سریع، حداکثر کارایی را داشته باشد.'
  }
];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  apiKey: '',
  baseUrl: ENDPOINT_PRESETS.national.url,
  endpointPreset: 'national',
  selectedModel: 'gpt-4o',
  selectedImageModel: 'gpt-image-2',
  selectedVideoModel: 'sora-2',
  selectedSttModel: 'gapgpt/whisper-1',
  selectedTtsModel: 'gemini-3.8-flash-tts',
  selectedEmbeddingModel: 'gemini-embedding-2',
  customModels: [],
  cachedModels: [],
  favoriteModels: [
    'gpt-6.2-sol',
    'claude-sonnet-5-5',
    'gemini-4-hydrogen',
    'gapgpt-deepseek-v4.1-flash',
    'gpt-4o'
  ],
  systemPrompt: SYSTEM_PROMPT_PRESETS[0].prompt,
  temperature: 0.7,
  maxTokens: 4096,
  theme: 'dark',
  language: 'fa',
  streamEnabled: true,
  sendOnEnter: true,
  memoryEnabled: true,
  memoryLimit: 0,
  profiles: [],
  activeProfileId: '',
  skills: DEFAULT_SKILLS,
  activeSkillIds: []
};

export function getQuickPrompts(lang: Language): Array<{ title: string; subtitle: string; prompt: string }> {
  if (lang === 'en') {
    return [
      {
        title: 'Code & Debug',
        subtitle: 'Write clean scripts or diagnose bugs',
        prompt: 'Write a clean Python script that organizes files in a folder by extension and prints a summary.'
      },
      {
        title: 'Math & Integrals',
        subtitle: 'Step-by-step equations with crisp symbols',
        prompt: 'Solve the integral of ln(x) dx step by step and verify the result by differentiation.'
      },
      {
        title: 'Emergency Checklist',
        subtitle: 'Quick resilient workflow & offline backup',
        prompt: 'Give me a short practical checklist for backing up important project files safely on Windows.'
      },
      {
        title: 'Write & Translate',
        subtitle: 'Draft formal emails or translate accurately',
        prompt: 'Translate the following message into natural professional English and polish its tone:\n'
      }
    ];
  }
  return [
    {
      title: 'کدنویسی و دیباگ',
      subtitle: 'نوشتن اسکریپت یا رفع خطای کد',
      prompt: 'یک اسکریپت پایتون تمیز بنویس که فایل‌های یک پوشه را بر اساس پسوند دسته‌بندی کند و گزارش بدهد.'
    },
    {
      title: 'حل ریاضی و انتگرال',
      subtitle: 'نمایش فرمول‌ها با نمادهای استاندارد',
      prompt: 'انتگرال ln(x) dx را مرحله‌به‌مرحله با فرمول‌های خوانا حل کن و با مشتق‌گیری صحتش را نشان بده.'
    },
    {
      title: 'کمک در شرایط اضطراری',
      subtitle: 'دسترسی سریع به چک‌لیست و راهنما',
      prompt: 'یک چک‌لیست کوتاه و کاربردی برای پشتیبان‌گیری امن از داده‌های مهم روی ویندوز آماده کن.'
    },
    {
      title: 'نگارش و ترجمه',
      subtitle: 'تنظیم ایمیل رسمی یا ترجمه دقیق',
      prompt: 'این پیام را به یک ایمیل رسمی و حرفه‌ای به زبان انگلیسی تبدیل کن و نسخه فارسی آن را هم بنویس:'
    }
  ];
}
