import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Binary,
  Brain,
  Check,
  FileText,
  Film,
  Image as ImageIcon,
  MessageSquareText,
  Mic,
  Minus,
  Paperclip,
  Plus,
  Sparkles,
  Square,
  Video as VideoIcon,
  Volume2,
  Wand2,
  X
} from 'lucide-react';
import { Attachment, Language, ModelOption, SkillItem } from '../types';
import { Translations } from '../i18n/translations';
import { isMobileDevice } from '../services/bridge';
import { ModelPicker } from './ModelPicker';
import { modelSupportsVision } from '../constants/models';

export type ComposerMode = 'chat' | 'image' | 'video' | 'stt' | 'tts' | 'embedding';

interface ComposerProps {
  isStreaming: boolean;
  composerMode: ComposerMode;
  imageSize: string;
  videoSize: string;
  videoDuration: string;
  sttLanguage: string;
  ttsVoice: string;
  ttsFormat: string;
  sendOnEnter: boolean;
  hasApiKey: boolean;
  selectedModel: string;
  selectedImageModel: string;
  selectedVideoModel: string;
  selectedSttModel: string;
  selectedTtsModel: string;
  selectedEmbeddingModel: string;
  models: ModelOption[];
  favoriteModels: string[];
  syncingModels: boolean;
  syncStatusText?: string | null;
  draftText: string;
  language: Language;
  t: Translations;
  skills: SkillItem[];
  activeSkillIds: string[];
  memoryCount: number;
  memoryEnabled: boolean;
  memoryLimit: number;
  onDraftChange: (val: string) => void;
  onChangeImageSize: (size: string) => void;
  onChangeVideoSize: (size: string) => void;
  onChangeVideoDuration: (sec: string) => void;
  onChangeSttLanguage: (lang: string) => void;
  onChangeTtsVoice: (voice: string) => void;
  onChangeTtsFormat: (fmt: string) => void;
  onChangeMode: (mode: ComposerMode) => void;
  onToggleSkill: (skillId: string) => void;
  onSetMemory: (enabled: boolean, limit: number) => void;
  onOpenSkillsModal: () => void;
  onSelectModel: (modelId: string) => void;
  onSelectImageModel: (modelId: string) => void;
  onSelectVideoModel: (modelId: string) => void;
  onSelectSttModel: (modelId: string) => void;
  onSelectTtsModel: (modelId: string) => void;
  onSelectEmbeddingModel: (modelId: string) => void;
  onToggleFavoriteModel: (modelId: string) => void;
  onAddCustomModel: (modelId: string) => void;
  onSyncModels: () => void;
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
  onOpenSettings: () => void;
}

const IMAGE_SIZES: Array<{ value: string; labelFa: string; labelEn: string }> = [
  {
    value: '1024x1024',
    labelFa: '1024×1024 — مربع (1:1 • HD)',
    labelEn: '1024×1024 — Square (1:1 • HD)'
  },
  {
    value: '1536x1024',
    labelFa: '1536×1024 — افقی (3:2 • HD)',
    labelEn: '1536×1024 — Landscape (3:2 • HD)'
  },
  {
    value: '1024x1536',
    labelFa: '1024×1536 — عمودی (2:3 • HD)',
    labelEn: '1024×1536 — Portrait (2:3 • HD)'
  },
  {
    value: '1792x1024',
    labelFa: '1792×1024 — عریض (16:9 • Full HD)',
    labelEn: '1792×1024 — Widescreen (16:9 • Full HD)'
  },
  {
    value: '1024x1792',
    labelFa: '1024×1792 — استوری (9:16 • Full HD)',
    labelEn: '1024×1792 — Vertical (9:16 • Full HD)'
  }
];

const VIDEO_SIZES: Array<{ value: string; labelFa: string; labelEn: string }> = [
  {
    value: '1280x720',
    labelFa: '1280×720 — عریض (16:9 • HD)',
    labelEn: '1280×720 — Landscape (16:9 • HD)'
  },
  {
    value: '720x1280',
    labelFa: '720×1280 — استوری (9:16 • HD)',
    labelEn: '720×1280 — Portrait (9:16 • HD)'
  },
  {
    value: '1792x1024',
    labelFa: '1792×1024 — سینمایی (16:9 • Full HD)',
    labelEn: '1792×1024 — Cinematic (16:9 • Full HD)'
  },
  {
    value: '1024x1792',
    labelFa: '1024×1792 — عمودی (9:16 • Full HD)',
    labelEn: '1024×1792 — Vertical (9:16 • Full HD)'
  }
];

const VIDEO_DURATIONS = ['4', '5', '8', '10', '12'];
const TTS_VOICES = ['alloy', 'ash', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'];
const TTS_FORMATS = ['mp3', 'wav', 'opus'];
const MEMORY_PRESET_LIMITS = [1, 2, 4, 6, 10];

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export const Composer: React.FC<ComposerProps> = ({
  isStreaming,
  composerMode,
  imageSize,
  videoSize,
  videoDuration,
  sttLanguage,
  ttsVoice,
  ttsFormat,
  sendOnEnter,
  hasApiKey,
  selectedModel,
  selectedImageModel,
  selectedVideoModel,
  selectedSttModel,
  selectedTtsModel,
  selectedEmbeddingModel,
  models,
  favoriteModels,
  syncingModels,
  syncStatusText,
  draftText,
  language,
  t,
  skills,
  activeSkillIds,
  memoryCount,
  memoryEnabled,
  memoryLimit,
  onDraftChange,
  onChangeImageSize,
  onChangeVideoSize,
  onChangeVideoDuration,
  onChangeSttLanguage,
  onChangeTtsVoice,
  onChangeTtsFormat,
  onChangeMode,
  onToggleSkill,
  onSetMemory,
  onOpenSkillsModal,
  onSelectModel,
  onSelectImageModel,
  onSelectVideoModel,
  onSelectSttModel,
  onSelectTtsModel,
  onSelectEmbeddingModel,
  onToggleFavoriteModel,
  onAddCustomModel,
  onSyncModels,
  onSend,
  onStop,
  onOpenSettings
}) => {
  const [fileError, setFileError] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [skillsPopoverOpen, setSkillsPopoverOpen] = useState(false);
  const [memoryPopoverOpen, setMemoryPopoverOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [mobileInputMode, setMobileInputMode] = useState(() => isMobileDevice());

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const skillsPopoverRef = useRef<HTMLDivElement>(null);
  const memoryPopoverRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draftText]);

  useEffect(() => {
    if (!skillsPopoverOpen && !memoryPopoverOpen) return;
    const onDocClick = (e: Event) => {
      if (skillsPopoverRef.current && !skillsPopoverRef.current.contains(e.target as Node)) {
        setSkillsPopoverOpen(false);
      }
      if (memoryPopoverRef.current && !memoryPopoverRef.current.contains(e.target as Node)) {
        setMemoryPopoverOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocClick);
    return () => document.removeEventListener('pointerdown', onDocClick);
  }, [skillsPopoverOpen, memoryPopoverOpen]);

  useEffect(() => {
    const onResize = () => {
      setMobileInputMode(isMobileDevice());
      const el = textareaRef.current;
      if (el) {
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleToggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        setRecordSeconds(0);

        const blob = new Blob(recordChunksRef.current, { type: mimeType });
        if (blob.size > 0) {
          const dataUrl = await readBlobAsDataUrl(blob);
          const ext = mimeType.includes('ogg') ? 'ogg' : 'webm';
          setAttachments([
            {
              id: `${Date.now()}`,
              name: `voice-recording-${Date.now()}.${ext}`,
              type: 'audio',
              mimeType,
              size: blob.size,
              data: dataUrl
            }
          ]);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      // Mic permission unavailable
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded: Attachment[] = [];

    setFileError('');
    for (const file of Array.from(files)) {
      const kind = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
            ? 'audio'
            : 'text';
      const supported =
        composerMode === 'chat'
          ? kind === 'image' || kind === 'text'
          : composerMode === 'image'
            ? kind === 'image'
            : composerMode === 'video'
              ? kind === 'image' || kind === 'video'
              : composerMode === 'stt' && kind === 'audio';
      if (!supported) {
        setFileError(
          language === 'fa'
            ? 'این نوع فایل با حالت انتخاب‌شده سازگار نیست.'
            : 'This file type is not supported in the selected mode.'
        );
        continue;
      }
      if (file.size > 20 * 1024 * 1024 || attachments.length + loaded.length >= 8) {
        setFileError(
          language === 'fa'
            ? 'حداکثر ۸ پیوست، هر فایل تا ۲۰ مگابایت.'
            : 'Up to 8 attachments, 20 MB per file.'
        );
        continue;
      }
      try {
        if (file.type.startsWith('image/')) {
          const dataUrl = await readBlobAsDataUrl(file);
          loaded.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            type: 'image',
            mimeType: file.type,
            size: file.size,
            data: dataUrl
          });
        } else if (file.type.startsWith('video/')) {
          const dataUrl = await readBlobAsDataUrl(file);
          loaded.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            type: 'video',
            mimeType: file.type,
            size: file.size,
            data: dataUrl
          });
        } else if (file.type.startsWith('audio/')) {
          const dataUrl = await readBlobAsDataUrl(file);
          loaded.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            type: 'audio',
            mimeType: file.type,
            size: file.size,
            data: dataUrl
          });
        } else if (composerMode === 'chat') {
          if (
            !file.type.startsWith('text/') &&
            !/\.(txt|md|csv|json|xml|html?|css|[cm]?[jt]sx?|py|rs|go|java|c|cpp|h|sh|ya?ml|toml|sql|log)$/i.test(
              file.name
            )
          ) {
            setFileError(
              language === 'fa'
                ? 'برای PDF و فایل‌های باینری، ابتدا متن را استخراج کن؛ اینجا تصویر یا فایل متنی بفرست.'
                : 'Use images or text/code files. Extract PDF or binary text before attaching.'
            );
            continue;
          }
          if (file.size > 60000) {
            setFileError(
              language === 'fa'
                ? 'فایل متنی باید کمتر از ۶۰ کیلوبایت باشد؛ فایل کامل ارسال نشده است.'
                : 'Text files must be under 60 KB. The file was not attached.'
            );
            continue;
          }
          const text = await file.text();
          loaded.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            type: 'text',
            mimeType: file.type || 'text/plain',
            size: file.size,
            data: text.slice(0, 60000)
          });
        }
      } catch {
        setFileError(language === 'fa' ? 'خواندن فایل انجام نشد.' : 'Could not read file.');
      }
    }

    if ((composerMode === 'video' || composerMode === 'stt') && loaded.length > 0) {
      setAttachments([loaded[0]]);
      return;
    }

    setAttachments((prev) => [...prev, ...loaded]);
  };

  const handleSubmit = () => {
    if (isStreaming) return;
    if (!hasApiKey) {
      onOpenSettings();
      return;
    }
    const trimmed = draftText.trim();
    if (
      composerMode === 'chat' &&
      attachments.some((a) => a.type === 'image') &&
      !modelSupportsVision(selectedModel)
    ) {
      setFileError(
        language === 'fa'
          ? 'برای ارسال تصویر، یک مدل دارای قابلیت Vision انتخاب کن.'
          : 'Select a vision-capable model before sending an image.'
      );
      return;
    }
    if (composerMode === 'stt') {
      if (!attachments.some((a) => a.type === 'audio')) return;
    } else if (composerMode === 'tts' || composerMode === 'embedding') {
      if (!trimmed) return;
    } else if (!trimmed && attachments.length === 0) {
      return;
    }

    onSend(trimmed, attachments);
    onDraftChange('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    // On mobile/Android virtual keyboards, Enter inserts a newline; sending is explicit via the Send button
    if (isMobileDevice()) return;
    if (sendOnEnter && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const mediaFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (
        item.type.startsWith('image/') ||
        item.type.startsWith('video/') ||
        item.type.startsWith('audio/')
      ) {
        const file = item.getAsFile();
        if (file) mediaFiles.push(file);
      }
    }
    if (mediaFiles.length > 0) {
      const dt = new DataTransfer();
      mediaFiles.forEach((f) => dt.items.add(f));
      handleFiles(dt.files);
    }
  };

  const activeSkillsList = skills.filter((s) => activeSkillIds.includes(s.id));
  const hasRefImage = attachments.some((a) => a.type === 'image');
  const hasRefVideo = attachments.some((a) => a.type === 'video');
  const hasAudioAttachment = attachments.some((a) => a.type === 'audio');

  const memoryWarningText = !memoryEnabled
    ? t.memoryTokenWarningOff
    : memoryLimit > 0
      ? t.memoryTokenWarningLimited(memoryLimit)
      : t.memoryTokenWarningOn;

  const activeModeModel =
    composerMode === 'image'
      ? selectedImageModel
      : composerMode === 'video'
        ? selectedVideoModel
        : composerMode === 'stt'
          ? selectedSttModel
          : composerMode === 'tts'
            ? selectedTtsModel
            : composerMode === 'embedding'
              ? selectedEmbeddingModel
              : selectedModel;

  const handleActiveModeModelSelect = (id: string) => {
    if (composerMode === 'image') onSelectImageModel(id);
    else if (composerMode === 'video') onSelectVideoModel(id);
    else if (composerMode === 'stt') onSelectSttModel(id);
    else if (composerMode === 'tts') onSelectTtsModel(id);
    else if (composerMode === 'embedding') onSelectEmbeddingModel(id);
    else onSelectModel(id);
  };

  const providerFilterForMode =
    composerMode === 'image'
      ? 'Image'
      : composerMode === 'video'
        ? 'Video'
        : composerMode === 'stt'
          ? 'STT'
          : composerMode === 'tts'
            ? 'TTS'
            : composerMode === 'embedding'
              ? 'Embedding'
              : 'ALL';

  const acceptAttr =
    composerMode === 'image'
      ? 'image/*'
      : composerMode === 'video'
        ? 'image/*,video/mp4,video/webm,video/quicktime'
        : composerMode === 'stt'
          ? 'audio/*,.mp3,.wav,.m4a,.ogg,.webm,.flac'
          : 'image/*,.txt,.md,.json,.csv,.py,.js,.ts,.tsx,.jsx,.html,.css,.log,.yaml,.yml';

  const placeholderText = !hasApiKey
    ? t.placeholderNoKey
    : composerMode === 'image'
      ? hasRefImage
        ? t.placeholderImageEdit
        : t.placeholderImage
      : composerMode === 'video'
        ? t.placeholderVideo
        : composerMode === 'stt'
          ? t.placeholderStt
          : composerMode === 'tts'
            ? t.placeholderTts
            : composerMode === 'embedding'
              ? t.placeholderEmbedding
              : mobileInputMode
                ? t.placeholderChatMobile
                : t.placeholderChat;

  const canSend =
    !hasApiKey ||
    (composerMode === 'stt'
      ? hasAudioAttachment
      : composerMode === 'tts' || composerMode === 'embedding'
        ? Boolean(draftText.trim())
        : Boolean(draftText.trim() || attachments.length > 0));

  return (
    <div className="composer mx-auto w-full max-w-3xl shrink-0 px-2 pb-2 pt-1.5 sm:px-4 sm:pb-4 sm:pt-2">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-2 shadow-lg transition focus-within:border-[var(--accent)]/70 sm:p-2.5"
      >
        {/* Top Bar: Mode Switcher (horizontally swipeable on mobile) + Memory Control */}
        <div className="mb-2 flex flex-col gap-1.5 px-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:px-1">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-x-auto rounded-xl bg-[var(--bg-secondary)] p-0.5 text-[11px] sm:flex-initial sm:flex-wrap">
              <button
                type="button"
                onClick={() => onChangeMode('chat')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'chat'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{t.modeChat}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('image')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'image'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5 text-purple-400" />
                <span>{t.modeImage}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('video')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'video'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <VideoIcon className="h-3.5 w-3.5 text-pink-400" />
                <span>{t.modeVideo}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('stt')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'stt'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Mic className="h-3.5 w-3.5 text-emerald-400" />
                <span>{t.modeStt}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('tts')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'tts'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                <span>{t.modeTts}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('embedding')}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition sm:py-1 ${
                  composerMode === 'embedding'
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Binary className="h-3.5 w-3.5 text-cyan-400" />
                <span>{t.modeEmbedding}</span>
              </button>
            </div>

            {composerMode === 'chat' && (
              <div ref={memoryPopoverRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMemoryPopoverOpen((v) => !v)}
                  title={memoryWarningText}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-2.5 sm:py-1 ${
                    memoryEnabled
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Brain className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[96px] truncate sm:max-w-none">
                    {memoryEnabled ? t.memoryOnLabel(memoryCount, memoryLimit) : t.memoryOffLabel}
                  </span>
                </button>

                {memoryPopoverOpen && (
                  <div className="fixed inset-x-3 bottom-24 z-50 mx-auto max-h-[65dvh] w-auto max-w-sm overflow-y-auto touch-scroll rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-9 sm:start-0 sm:mx-0 sm:w-80">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {t.memoryControlTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetMemory(!memoryEnabled, memoryLimit)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          memoryEnabled
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                        }`}
                      >
                        {memoryEnabled ? t.activeLabel : t.inactiveLabel}
                      </button>
                    </div>

                    <div className="space-y-3 p-3.5 text-xs">
                      <button
                        type="button"
                        onClick={() => onSetMemory(true, 0)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-start transition ${
                          memoryEnabled && memoryLimit === 0
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-[var(--text-primary)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        <span className="font-medium">{t.memoryFullChatOption}</span>
                        {memoryEnabled && memoryLimit === 0 && (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                      </button>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                          <span>{t.memoryCustomLimitLabel}</span>
                          {memoryEnabled && memoryLimit > 0 && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onSetMemory(true, Math.max(1, memoryLimit - 1))}
                                className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-1 hover:bg-[var(--bg-hover)]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[42px] text-center font-mono font-bold text-[var(--accent)]">
                                {memoryLimit} {t.memoryMessagesUnit}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSetMemory(true, Math.min(50, memoryLimit + 1))}
                                className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-1 hover:bg-[var(--bg-hover)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {MEMORY_PRESET_LIMITS.map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => onSetMemory(true, n)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                                memoryEnabled && memoryLimit === n
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                              }`}
                            >
                              {n} {t.memoryMessagesUnit}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSetMemory(false, memoryLimit)}
                        className={`w-full rounded-xl border px-3 py-2 text-center text-[11px] font-medium transition ${
                          !memoryEnabled
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        {t.memoryOffLabel}
                      </button>

                      <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-[11px] leading-5 text-amber-500">
                        {memoryWarningText}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Media/Tool Options Bar */}
        {(composerMode === 'image' ||
          composerMode === 'video' ||
          composerMode === 'stt' ||
          composerMode === 'tts') && (
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/70 px-3 py-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              {composerMode === 'image' && (
                <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span>{t.sizeLabel}</span>
                  <select
                    value={imageSize}
                    onChange={(e) => onChangeImageSize(e.target.value)}
                    className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none"
                  >
                    {IMAGE_SIZES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {language === 'en' ? s.labelEn : s.labelFa}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {composerMode === 'video' && (
                <>
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span>{t.sizeLabel}</span>
                    <select
                      value={videoSize}
                      onChange={(e) => onChangeVideoSize(e.target.value)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none"
                    >
                      {VIDEO_SIZES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {language === 'en' ? s.labelEn : s.labelFa}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span>{t.durationLabel}</span>
                    <select
                      value={videoDuration}
                      onChange={(e) => onChangeVideoDuration(e.target.value)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] outline-none"
                    >
                      {VIDEO_DURATIONS.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}s
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {composerMode === 'stt' && (
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <span>{t.sttLanguageLabel}</span>
                  <select
                    value={sttLanguage}
                    onChange={(e) => onChangeSttLanguage(e.target.value)}
                    className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none"
                  >
                    <option value="auto">{t.sttLangAuto}</option>
                    <option value="fa">فارسی (fa)</option>
                    <option value="en">English (en)</option>
                    <option value="ar">العربية (ar)</option>
                  </select>
                </div>
              )}

              {composerMode === 'tts' && (
                <>
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span>{t.voiceLabel}</span>
                    <select
                      value={ttsVoice}
                      onChange={(e) => onChangeTtsVoice(e.target.value)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] outline-none"
                    >
                      {TTS_VOICES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span>{t.audioFormatLabel}</span>
                    <select
                      value={ttsFormat}
                      onChange={(e) => onChangeTtsFormat(e.target.value)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] outline-none"
                    >
                      {TTS_FORMATS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            {composerMode === 'image' && hasRefImage && (
              <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/15 px-2 py-0.5 font-medium text-purple-400">
                <Sparkles className="h-3 w-3" />
                {t.imageToImageActive}
              </span>
            )}
            {composerMode === 'video' && (hasRefImage || hasRefVideo) && (
              <span className="inline-flex items-center gap-1 rounded-md bg-pink-500/15 px-2 py-0.5 font-medium text-pink-400">
                <Sparkles className="h-3 w-3" />
                {hasRefVideo ? t.videoToVideoActive : t.imageToVideoActive}
              </span>
            )}
          </div>
        )}

        {/* Active Skills Pills (Chat mode) */}
        {composerMode === 'chat' && activeSkillsList.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 px-1">
            {activeSkillsList.map((skill) => {
              const title = language === 'en' && skill.nameEn ? skill.nameEn : skill.name;
              return (
                <span
                  key={skill.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
                >
                  <Wand2 className="h-3 w-3" />
                  <span>{title}</span>
                  <button
                    type="button"
                    onClick={() => onToggleSkill(skill.id)}
                    className="rounded-full p-0.5 hover:bg-black/15"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 px-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-1.5 text-xs"
              >
                {att.type === 'image' ? (
                  <img
                    src={att.data}
                    alt={att.name}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : att.type === 'video' ? (
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <Film className="h-4 w-4 text-pink-400" />
                    <span className="max-w-[140px] truncate">{att.name}</span>
                  </div>
                ) : att.type === 'audio' ? (
                  <div className="flex items-center gap-2 px-2 py-1">
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                    <audio src={att.data} controls className="h-7 max-w-[200px]" />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <FileText className="h-4 w-4 text-[var(--accent)]" />
                    <span className="max-w-[140px] truncate">{att.name}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                  }
                  className="rounded-full bg-black/50 p-0.5 text-white hover:bg-red-500"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {fileError && (
          <p role="alert" className="px-2 py-2 text-xs text-red-500">
            {fileError}
          </p>
        )}
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={draftText}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          dir="auto"
          enterKeyHint={mobileInputMode || !sendOnEnter ? 'enter' : 'send'}
          placeholder={placeholderText}
          aria-label={language === 'fa' ? 'متن پیام' : 'Message'}
          className="max-h-48 w-full resize-none bg-transparent px-2 py-1.5 text-[0.95rem] leading-7 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />

        {/* Bottom Controls */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5 px-0.5 pt-1 sm:px-1">
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {composerMode !== 'tts' && composerMode !== 'embedding' && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple={composerMode === 'chat' || composerMode === 'image'}
                  accept={acceptAttr}
                  className="hidden"
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={
                    composerMode === 'image'
                      ? t.attachRefImage
                      : composerMode === 'video'
                        ? t.attachRefMedia
                        : composerMode === 'stt'
                          ? t.attachAudio
                          : t.attachFile
                  }
                  className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <Paperclip className="h-4 w-4" />
                  <span>
                    {composerMode === 'image'
                      ? t.attachRefImage
                      : composerMode === 'video'
                        ? t.attachRefMedia
                        : composerMode === 'stt'
                          ? t.attachAudio
                          : t.attachFile}
                  </span>
                </button>
              </>
            )}

            {/* Mic recording button in STT mode */}
            {composerMode === 'stt' && (
              <button
                type="button"
                onClick={handleToggleRecording}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  isRecording
                    ? 'animate-pulse bg-red-500 text-white'
                    : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                }`}
              >
                {isRecording ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                <span>
                  {isRecording ? `${t.stopRecording} (${recordSeconds}s)` : t.recordAudio}
                </span>
              </button>
            )}

            {composerMode === 'chat' && (
              <div ref={skillsPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSkillsPopoverOpen((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs transition ${
                    activeSkillIds.length > 0
                      ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Wand2 className="h-4 w-4" />
                  <span>{t.activeSkillsCount(activeSkillIds.length)}</span>
                </button>

                {skillsPopoverOpen && (
                  <div className="fixed inset-x-3 bottom-16 z-50 mx-auto max-h-[60dvh] w-auto max-w-sm overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-11 sm:start-0 sm:mx-0 sm:w-72">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {t.skillsLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSkillsPopoverOpen(false);
                          onOpenSkillsModal();
                        }}
                        className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                      >
                        {t.manageSkills}
                      </button>
                    </div>

                    <div className="touch-scroll max-h-56 space-y-1 overflow-y-auto p-1.5 sm:max-h-60">
                      {skills.map((skill) => {
                        const active = activeSkillIds.includes(skill.id);
                        const label = language === 'en' && skill.nameEn ? skill.nameEn : skill.name;
                        const desc =
                          language === 'en' && skill.descriptionEn
                            ? skill.descriptionEn
                            : skill.description;
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            onClick={() => onToggleSkill(skill.id)}
                            className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-start text-xs transition ${
                              active
                                ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                  : 'border-[var(--border-color)]'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-[var(--text-primary)]">
                                {label}
                              </div>
                              {desc && (
                                <div className="truncate text-[10px] text-[var(--text-muted)]">
                                  {desc}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Dedicated Model Picker on left side of Composer bottom row */}
            <ModelPicker
              selectedModelId={activeModeModel}
              models={models}
              favoriteModels={favoriteModels}
              hasApiKey={hasApiKey}
              syncing={syncingModels}
              syncStatusText={syncStatusText}
              t={t}
              placement="up"
              chatOnly={composerMode === 'chat'}
              defaultProviderFilter={providerFilterForMode}
              onSelectModel={handleActiveModeModelSelect}
              onToggleFavorite={onToggleFavoriteModel}
              onAddCustomModel={onAddCustomModel}
              onSyncModels={onSyncModels}
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="flex items-center gap-1.5 rounded-xl bg-red-500/90 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-red-500"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>{t.stopGenerating}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSend}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                title={t.send}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-1.5 hidden space-y-0.5 text-center text-[11px] text-[var(--text-muted)] sm:block">
        {composerMode === 'chat' && (
          <div className={memoryEnabled ? 'text-amber-500/90' : 'text-[var(--text-muted)]'}>
            {memoryWarningText}
          </div>
        )}
        <div>{t.footerEncryptedNote}</div>
      </div>
    </div>
  );
};
