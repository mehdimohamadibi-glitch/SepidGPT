import { UpdateNotice } from './components/UpdateNotice';
import { useChatEvents } from './hooks/useChatEvents';
import { createId, buildEffectiveSystemPrompt, buildApiMessages } from './services/conversation';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HelpCircle,
  Archive,
  AlertTriangle,
  Languages,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Settings,
  ShieldCheck,
  Wifi,
  WifiOff
} from 'lucide-react';
import {
  AppSettings,
  Attachment,
  ChatMessage,
  ChatSession,
  Language,
  ModelOption,
  SkillItem
} from './types';
import {
  DEFAULT_APP_SETTINGS,
  PRESET_MODELS,
  inferProvider,
  isEmbeddingModelId,
  isImageModelId,
  isSttModelId,
  isTtsModelId,
  isVideoModelId,
  modelSupportsVision
} from './constants/models';
import { TRANSLATIONS } from './i18n/translations';
import { desktopBridge } from './services/bridge';
import { Sidebar } from './components/Sidebar';
import { WelcomeView } from './components/WelcomeView';
import { MessageItem } from './components/MessageItem';
import { Composer, ComposerMode } from './components/Composer';
import type { SettingsTab } from './components/SettingsModal';
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
import { ModelPicker } from './components/ModelPicker';
const SkillsModal = lazy(() =>
  import('./components/SkillsModal').then((m) => ({ default: m.SkillsModal }))
);
import { DeleteChatModal } from './components/DeleteChatModal';
const ImageLightboxModal = lazy(() =>
  import('./components/ImageLightboxModal').then((m) => ({ default: m.ImageLightboxModal }))
);
import sepidLogo from './assets/sepid-logo.png';
import { createDemoChat } from './constants/demo';
const BackupModal = lazy(() =>
  import('./components/BackupModal').then((m) => ({ default: m.BackupModal }))
);

export function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('connection');
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [online, setOnline] = useState(navigator.onLine);

  const openSettingsModal = useCallback((tab: SettingsTab = 'connection') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);
  const [pendingDeleteChatId, setPendingDeleteChatId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; caption?: string } | null>(null);
  const [connectionOk, setConnectionOk] = useState<boolean | null>(null);
  const [syncingModels, setSyncingModels] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState<string | null>(null);

  const [composerMode, setComposerMode] = useState<ComposerMode>('chat');
  const [imageSize, setImageSize] = useState('1024x1024');
  const [videoSize, setVideoSize] = useState('1280x720');
  const [videoDuration, setVideoDuration] = useState('4');
  const [sttLanguage, setSttLanguage] = useState('auto');
  const [ttsVoice, setTtsVoice] = useState('alloy');
  const [ttsFormat, setTtsFormat] = useState('mp3');
  const [draftText, setDraftText] = useState('');
  const [activeStream, setActiveStream] = useState<{
    streamId: string;
    chatId: string;
    messageId: string;
  } | null>(null);

  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const loadedRef = useRef(false);
  const settingsRef = useRef(settings);
  const chatsRef = useRef(chats);
  settingsRef.current = settings;
  chatsRef.current = chats;

  const t = TRANSLATIONS[settings.language || 'fa'];

  const syncModelsFromApi = useCallback(
    async (targetSettings: AppSettings, showFeedback = false) => {
      if (!targetSettings.apiKey.trim()) return;
      setSyncingModels(true);
      try {
        const res = await desktopBridge.testConnection(
          targetSettings.baseUrl,
          targetSettings.apiKey
        );
        setConnectionOk(res.ok);
        if (res.ok && res.availableModels && res.availableModels.length > 0) {
          setSettings((prev) => {
            const updated = { ...prev, cachedModels: res.availableModels || prev.cachedModels };
            desktopBridge.saveSettings(updated);
            return updated;
          });
          if (showFeedback) {
            const tr = TRANSLATIONS[targetSettings.language || 'fa'];
            setSyncStatusText(tr.modelsSyncedCount(res.availableModels.length));
            setTimeout(() => setSyncStatusText(null), 3000);
          }
        }
      } finally {
        setSyncingModels(false);
      }
    },
    []
  );

  // Initial load from disk
  useEffect(() => {
    (async () => {
      let loadedSettings = DEFAULT_APP_SETTINGS;
      try {
        loadedSettings = await desktopBridge.getSettings();
      } catch {
        setStorageError('credentials');
      }
      let loadedChats: ChatSession[] = [];
      let historyLoaded = false;
      try {
        loadedChats = await desktopBridge.loadChats();
        historyLoaded = true;
      } catch {
        setStorageError('load');
      }
      setSettings(loadedSettings);
      await desktopBridge.setTheme(loadedSettings.theme);
      desktopBridge.setLanguage(loadedSettings.language || 'fa');
      setChats(loadedChats);
      const activeList = loadedChats.filter((c) => !c.deletedAt);
      if (activeList.length > 0) {
        const sorted = [...activeList].sort((a, b) => b.updatedAt - a.updatedAt);
        setActiveChatId(sorted[0].id);
      }
      loadedRef.current = historyLoaded;
      setReady(true);

      // Silently refresh GapGPT models & status on startup if key exists, else show friendly guide once
      if (loadedSettings.apiKey.trim()) {
        syncModelsFromApi(loadedSettings, false);
      }
    })();
  }, [syncModelsFromApi, openSettingsModal]);

  // Persist chats when changed + flush immediately on unload
  useEffect(() => {
    if (!loadedRef.current) return;
    const timer = setTimeout(() => {
      desktopBridge
        .saveChats(chats)
        .then(() => setStorageError((current) => (current === 'credentials' ? current : null)))
        .catch(() => setStorageError('save'));
    }, 450);
    return () => clearTimeout(timer);
  }, [chats]);

  useEffect(() => {
    const flush = () => {
      if (loadedRef.current) {
        void desktopBridge.saveChats(chatsRef.current).catch(() => {});
      }
    };
    const hide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setActiveChatId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useChatEvents(setChats, setActiveStream, setConnectionOk, chatsRef, loadedRef, setStorageError);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  // Smart auto-scroll: follow stream only if user is near bottom
  const handleMessagesScroll = () => {
    const el = messagesScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 110;
  };

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [
    activeChatId,
    activeChat?.messages.length,
    activeChat?.messages[activeChat.messages.length - 1]?.content
  ]);

  useEffect(() => {
    isNearBottomRef.current = true;
    const el = messagesScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeChatId]);

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      setConnectionOk(null);
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  // Combined model list: Curated Presets + Synced Cached Models + User Custom Models
  const allModelOptions = useMemo<ModelOption[]>(() => {
    const map = new Map<string, ModelOption>();
    for (const m of PRESET_MODELS) {
      map.set(m.id, m);
    }
    for (const remoteId of settings.cachedModels || []) {
      if (!map.has(remoteId)) {
        map.set(remoteId, {
          id: remoteId,
          label: remoteId,
          provider: inferProvider(remoteId),
          isImageModel: isImageModelId(remoteId),
          isVideoModel: isVideoModelId(remoteId),
          isSttModel: isSttModelId(remoteId),
          isTtsModel: isTtsModelId(remoteId),
          isEmbeddingModel: isEmbeddingModelId(remoteId),
          supportsVision: modelSupportsVision(remoteId)
        });
      }
    }
    for (const customId of settings.customModels || []) {
      if (!map.has(customId)) {
        map.set(customId, {
          id: customId,
          label: customId,
          provider: inferProvider(customId),
          isImageModel: isImageModelId(customId),
          isVideoModel: isVideoModelId(customId),
          isSttModel: isSttModelId(customId),
          isTtsModel: isTtsModelId(customId),
          isEmbeddingModel: isEmbeddingModelId(customId),
          supportsVision: modelSupportsVision(customId),
          isCustom: true
        });
      }
    }
    return Array.from(map.values());
  }, [settings.cachedModels, settings.customModels]);

  const isTextChatModel = useCallback(
    (id: string) =>
      !isImageModelId(id) &&
      !isVideoModelId(id) &&
      !isSttModelId(id) &&
      !isTtsModelId(id) &&
      !isEmbeddingModelId(id),
    []
  );

  const rawChatModel = activeChat?.model || settings.selectedModel;
  const currentModelId = isTextChatModel(rawChatModel)
    ? rawChatModel
    : isTextChatModel(settings.selectedModel)
      ? settings.selectedModel
      : 'gpt-4o';

  const handleSaveSettings = async (updated: AppSettings, modelsFromTest?: string[]) => {
    const merged: AppSettings = {
      ...updated,
      cachedModels:
        modelsFromTest && modelsFromTest.length > 0 ? modelsFromTest : updated.cachedModels
    };
    await desktopBridge.saveSettings(merged);
    setStorageError(null);
    setSettings(merged);
    await desktopBridge.setTheme(merged.theme);
    desktopBridge.setLanguage(merged.language || 'fa');
    if (modelsFromTest && modelsFromTest.length > 0) {
      setConnectionOk(true);
    }
  };

  const handleToggleLanguage = async () => {
    const nextLang: Language = settings.language === 'fa' ? 'en' : 'fa';
    const updated = { ...settings, language: nextLang };
    setSettings(updated);
    desktopBridge.setLanguage(nextLang);
    await desktopBridge.saveSettings(updated);
  };

  const handleToggleTheme = async () => {
    const nextTheme: 'dark' | 'light' = settings.theme === 'dark' ? 'light' : 'dark';
    const updated = { ...settings, theme: nextTheme };
    setSettings(updated);
    await desktopBridge.setTheme(nextTheme);
    await desktopBridge.saveSettings(updated);
  };

  const handleModelChange = async (modelId: string) => {
    if (isSttModelId(modelId)) {
      setComposerMode('stt');
      const updated = { ...settings, selectedSttModel: modelId };
      setSettings(updated);
      await desktopBridge.saveSettings(updated);
      return;
    }

    if (isTtsModelId(modelId)) {
      setComposerMode('tts');
      const updated = { ...settings, selectedTtsModel: modelId };
      setSettings(updated);
      await desktopBridge.saveSettings(updated);
      return;
    }

    if (isEmbeddingModelId(modelId)) {
      setComposerMode('embedding');
      const updated = { ...settings, selectedEmbeddingModel: modelId };
      setSettings(updated);
      await desktopBridge.saveSettings(updated);
      return;
    }

    if (isVideoModelId(modelId)) {
      setComposerMode('video');
      const updated = { ...settings, selectedVideoModel: modelId };
      setSettings(updated);
      await desktopBridge.saveSettings(updated);
      return;
    }

    if (isImageModelId(modelId)) {
      setComposerMode('image');
      const updated = { ...settings, selectedImageModel: modelId };
      setSettings(updated);
      await desktopBridge.saveSettings(updated);
      return;
    }

    if (composerMode !== 'chat') {
      setComposerMode('chat');
    }

    const updated = { ...settings, selectedModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);

    // Keep existing chat messages intact while switching the active chat's model!
    if (activeChatId) {
      setChats((prev) => prev.map((c) => (c.id === activeChatId ? { ...c, model: modelId } : c)));
    }
  };

  const handleSelectImageModel = async (modelId: string) => {
    const updated = { ...settings, selectedImageModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSelectVideoModel = async (modelId: string) => {
    const updated = { ...settings, selectedVideoModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSelectSttModel = async (modelId: string) => {
    const updated = { ...settings, selectedSttModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSelectTtsModel = async (modelId: string) => {
    const updated = { ...settings, selectedTtsModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSelectEmbeddingModel = async (modelId: string) => {
    const updated = { ...settings, selectedEmbeddingModel: modelId };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleToggleFavoriteModel = async (modelId: string) => {
    const currentFavs = settings.favoriteModels || [];
    const nextFavs = currentFavs.includes(modelId)
      ? currentFavs.filter((id) => id !== modelId)
      : [...currentFavs, modelId];
    const updated = { ...settings, favoriteModels: nextFavs };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleAddCustomModel = async (modelId: string) => {
    if (settings.customModels.includes(modelId)) return;
    const updated = {
      ...settings,
      customModels: [...settings.customModels, modelId]
    };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleToggleSkill = async (skillId: string) => {
    const current = settings.activeSkillIds || [];
    const next = current.includes(skillId)
      ? current.filter((id) => id !== skillId)
      : [...current, skillId];
    const updated = { ...settings, activeSkillIds: next };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSetMemory = async (enabled: boolean, limit: number) => {
    const updated = { ...settings, memoryEnabled: enabled, memoryLimit: limit };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const handleSaveSkills = async (skills: SkillItem[], activeIds: string[]) => {
    const updated = { ...settings, skills, activeSkillIds: activeIds };
    setSettings(updated);
    await desktopBridge.saveSettings(updated);
  };

  const runAssistantTurn = useCallback(
    async (
      chatId: string,
      historyForApi: ChatMessage[],
      modelToUse: string,
      basePrompt: string
    ) => {
      const currentSettings = settingsRef.current;
      const assistantMsgId = createId('msg');
      const streamId = assistantMsgId;
      isNearBottomRef.current = true;

      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true
      };

      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, updatedAt: Date.now(), messages: [...c.messages, placeholder] }
            : c
        )
      );

      setActiveStream({ streamId, chatId, messageId: assistantMsgId });

      const effectivePrompt = buildEffectiveSystemPrompt(
        basePrompt,
        currentSettings.skills || [],
        currentSettings.activeSkillIds || []
      );

      const memEnabled = currentSettings.memoryEnabled !== false;
      const memLimit =
        typeof currentSettings.memoryLimit === 'number' ? currentSettings.memoryLimit : 0;

      let messagesForContext: ChatMessage[];
      if (!memEnabled) {
        messagesForContext = historyForApi.slice(-1);
      } else if (memLimit > 0 && historyForApi.length > 1) {
        const previous = historyForApi.slice(0, -1).slice(-memLimit);
        const current = historyForApi[historyForApi.length - 1];
        messagesForContext = [...previous, current];
      } else {
        messagesForContext = historyForApi;
      }

      try {
        const apiMessages = buildApiMessages(messagesForContext, effectivePrompt, modelToUse);
        await desktopBridge.startChatStream({
          streamId,
          baseUrl: currentSettings.baseUrl,
          apiKey: currentSettings.apiKey,
          model: modelToUse,
          messages: apiMessages,
          temperature: currentSettings.temperature,
          maxTokens: currentSettings.maxTokens,
          stream: currentSettings.streamEnabled
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, isStreaming: false, error: errorMsg } : m
                  )
                }
              : c
          )
        );
        setActiveStream(null);
      }
    },
    []
  );

  const handleSend = async (text: string, attachments: Attachment[]) => {
    if (!settings.apiKey.trim()) {
      setSettingsOpen(true);
      return;
    }

    const modelToUse =
      composerMode === 'image'
        ? settings.selectedImageModel || 'gpt-image-2'
        : composerMode === 'video'
          ? settings.selectedVideoModel || 'sora-2'
          : composerMode === 'stt'
            ? settings.selectedSttModel || 'whisper-1'
            : composerMode === 'tts'
              ? settings.selectedTtsModel || 'tts-1'
              : composerMode === 'embedding'
                ? settings.selectedEmbeddingModel || 'text-embedding-3-small'
                : currentModelId;

    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: text,
      createdAt: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined
    };

    let targetChatId = activeChatId;
    let updatedHistory: ChatMessage[] = [];
    let chatSystemPrompt = settings.systemPrompt;

    if (!targetChatId) {
      targetChatId = createId('chat');
      const titleSource = text || attachments[0]?.name || t.newChat;
      const newTitle = titleSource.length > 38 ? `${titleSource.slice(0, 38)}...` : titleSource;
      const newChat: ChatSession = {
        id: targetChatId,
        title: newTitle,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        model: modelToUse,
        messages: [userMsg]
      };
      updatedHistory = [userMsg];
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(targetChatId);
    } else {
      const existing = chats.find((c) => c.id === targetChatId);
      chatSystemPrompt = existing?.systemPrompt ?? settings.systemPrompt;
      updatedHistory = [...(existing?.messages || []), userMsg];
      setChats((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          const shouldRename = c.messages.length === 0 && text;
          return {
            ...c,
            title: shouldRename ? (text.length > 38 ? `${text.slice(0, 38)}...` : text) : c.title,
            updatedAt: Date.now(),
            messages: [...c.messages, userMsg]
          };
        })
      );
    }

    if (composerMode === 'image') {
      const assistantMsgId = createId('msg');
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true
      };
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, placeholder] } : c
        )
      );
      setActiveStream({
        streamId: assistantMsgId,
        chatId: targetChatId,
        messageId: assistantMsgId
      });

      const referenceImages = attachments
        .filter((a) => a.type === 'image')
        .map((a) => ({ name: a.name, mimeType: a.mimeType, data: a.data }));

      const res = await desktopBridge.generateImage({
        streamId: assistantMsgId,
        baseUrl: settings.baseUrl,
        apiKey: settings.apiKey,
        model: modelToUse,
        prompt: text,
        size: imageSize,
        referenceImages
      });
      if (res.aborted) return;

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? res.ok && res.url
                      ? {
                          ...m,
                          isStreaming: false,
                          content: t.imageGeneratedSuccess,
                          generatedImages: [
                            { url: res.url, prompt: text, model: modelToUse, size: imageSize }
                          ]
                        }
                      : {
                          ...m,
                          isStreaming: false,
                          error: res.error || 'Image generation failed'
                        }
                    : m
                )
              }
            : c
        )
      );
      setActiveStream(null);
      setConnectionOk(res.ok);
      return;
    }

    if (composerMode === 'video') {
      const assistantMsgId = createId('msg');
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true,
        progressText: t.generatingVideoStatus
      };
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, placeholder] } : c
        )
      );
      setActiveStream({
        streamId: assistantMsgId,
        chatId: targetChatId,
        messageId: assistantMsgId
      });

      const refAttachment = attachments.find((a) => a.type === 'image' || a.type === 'video');
      const referenceMedia = refAttachment
        ? {
            name: refAttachment.name,
            type: refAttachment.type as 'image' | 'video',
            mimeType: refAttachment.mimeType,
            data: refAttachment.data
          }
        : undefined;

      const res = await desktopBridge.generateVideo({
        streamId: assistantMsgId,
        baseUrl: settings.baseUrl,
        apiKey: settings.apiKey,
        model: modelToUse,
        prompt: text,
        size: videoSize,
        seconds: videoDuration,
        referenceMedia
      });
      if (res.aborted) return;

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? res.ok && res.url
                      ? {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          content: t.videoGeneratedSuccess,
                          generatedVideos: [
                            {
                              url: res.url,
                              prompt: text,
                              model: modelToUse,
                              size: videoSize,
                              seconds: videoDuration
                            }
                          ]
                        }
                      : {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          error: res.error || 'Video generation failed'
                        }
                    : m
                )
              }
            : c
        )
      );
      setActiveStream(null);
      if (!res.aborted) {
        setConnectionOk(res.ok);
      }
      return;
    }

    if (composerMode === 'stt') {
      const audioAtt = attachments.find((a) => a.type === 'audio');
      if (!audioAtt) return;
      const assistantMsgId = createId('msg');
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true,
        progressText: t.transcribingStatus
      };
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, placeholder] } : c
        )
      );
      setActiveStream({
        streamId: assistantMsgId,
        chatId: targetChatId,
        messageId: assistantMsgId
      });

      const res = await desktopBridge.transcribeAudio({
        streamId: assistantMsgId,
        baseUrl: settings.baseUrl,
        apiKey: settings.apiKey,
        model: modelToUse,
        audio: { name: audioAtt.name, mimeType: audioAtt.mimeType, data: audioAtt.data },
        language: sttLanguage,
        prompt: text
      });
      if (res.aborted) return;

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? res.ok && typeof res.text === 'string'
                      ? {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          content: res.text
                        }
                      : {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          error: res.error || 'Transcription failed'
                        }
                    : m
                )
              }
            : c
        )
      );
      setActiveStream(null);
      setConnectionOk(res.ok);
      return;
    }

    if (composerMode === 'tts') {
      const assistantMsgId = createId('msg');
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true,
        progressText: t.generatingAudioStatus
      };
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, placeholder] } : c
        )
      );
      setActiveStream({
        streamId: assistantMsgId,
        chatId: targetChatId,
        messageId: assistantMsgId
      });

      const res = await desktopBridge.textToSpeech({
        streamId: assistantMsgId,
        baseUrl: settings.baseUrl,
        apiKey: settings.apiKey,
        model: modelToUse,
        input: text,
        voice: ttsVoice,
        format: ttsFormat
      });
      if (res.aborted) return;

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? res.ok && res.url
                      ? {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          content: t.audioGeneratedSuccess,
                          generatedAudios: [
                            {
                              url: res.url,
                              text,
                              model: modelToUse,
                              voice: ttsVoice,
                              format: ttsFormat
                            }
                          ]
                        }
                      : {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          error: res.error || 'Speech synthesis failed'
                        }
                    : m
                )
              }
            : c
        )
      );
      setActiveStream(null);
      setConnectionOk(res.ok);
      return;
    }

    if (composerMode === 'embedding') {
      const assistantMsgId = createId('msg');
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelToUse,
        isStreaming: true,
        progressText: t.generatingEmbeddingStatus
      };
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, placeholder] } : c
        )
      );
      setActiveStream({
        streamId: assistantMsgId,
        chatId: targetChatId,
        messageId: assistantMsgId
      });

      const res = await desktopBridge.createEmbedding({
        streamId: assistantMsgId,
        baseUrl: settings.baseUrl,
        apiKey: settings.apiKey,
        model: modelToUse,
        input: text
      });
      if (res.aborted) return;

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? res.ok && res.vector
                      ? {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          content: t.embeddingSuccess,
                          embeddingResult: {
                            model: modelToUse,
                            dimensions: res.dimensions || res.vector.length,
                            vector: res.vector,
                            totalTokens: res.totalTokens
                          },
                          usage: res.totalTokens ? { totalTokens: res.totalTokens } : undefined
                        }
                      : {
                          ...m,
                          isStreaming: false,
                          progressText: undefined,
                          error: res.error || 'Embedding failed'
                        }
                    : m
                )
              }
            : c
        )
      );
      setActiveStream(null);
      setConnectionOk(res.ok);
      return;
    }

    await runAssistantTurn(targetChatId, updatedHistory, modelToUse, chatSystemPrompt);
  };

  const handleStopStream = async () => {
    if (!activeStream) return;
    await desktopBridge.abortChatStream(activeStream.streamId);
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeStream.chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === activeStream.messageId ? { ...m, isStreaming: false } : m
              )
            }
          : c
      )
    );
    setActiveStream(null);
  };

  const handleRegenerate = useCallback(async () => {
    if (!activeChat || activeStream) return;
    const msgs = [...activeChat.messages];
    if (msgs.length === 0) return;

    if (msgs[msgs.length - 1].role === 'assistant') {
      msgs.pop();
    }
    if (msgs.length === 0) return;

    setChats((prev) => prev.map((c) => (c.id === activeChat.id ? { ...c, messages: msgs } : c)));
    await runAssistantTurn(
      activeChat.id,
      msgs,
      activeChat.model || settingsRef.current.selectedModel,
      activeChat.systemPrompt ?? settingsRef.current.systemPrompt
    );
  }, [activeChat, activeStream, runAssistantTurn]);

  const handleEditUserMessage = useCallback(
    async (messageId: string, newContent: string) => {
      if (!activeChat || activeStream) return;
      const idx = activeChat.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return;

      const sliced = activeChat.messages
        .slice(0, idx + 1)
        .map((m, i) => (i === idx ? { ...m, content: newContent } : m));

      setChats((prev) =>
        prev.map((c) => (c.id === activeChat.id ? { ...c, messages: sliced } : c))
      );
      await runAssistantTurn(
        activeChat.id,
        sliced,
        activeChat.model || settingsRef.current.selectedModel,
        activeChat.systemPrompt ?? settingsRef.current.systemPrompt
      );
    },
    [activeChat, activeStream, runAssistantTurn]
  );

  const handleExportChat = async (chatId: string) => {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    const lines = [
      `# ${chat.title}`,
      `Model: ${chat.model}`,
      '',
      ...chat.messages.map((m) => {
        const who = m.role === 'user' ? 'User' : `Assistant (${m.model || chat.model})`;
        return `### ${who}\n\n${m.content}\n`;
      })
    ];
    await desktopBridge.exportFile(lines.join('\n'), `${chat.title.slice(0, 30)}.md`, [
      { name: 'Markdown', extensions: ['md'] },
      { name: 'Text', extensions: ['txt'] }
    ]);
  };

  const lastAssistantId = useMemo(() => {
    if (!activeChat) return null;
    for (let i = activeChat.messages.length - 1; i >= 0; i--) {
      if (activeChat.messages[i].role === 'assistant') {
        return activeChat.messages[i].id;
      }
    }
    return null;
  }, [activeChat]);

  const validMemoryCount = useMemo(() => {
    if (!activeChat) return 0;
    return activeChat.messages.filter((m) => !m.error && !m.isStreaming && m.content).length;
  }, [activeChat]);

  return (
    <div className="app-shell flex h-full w-full flex-col overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 sm:h-[48px] sm:px-3.5">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? t.toggleSidebarClose : t.toggleSidebarOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-[18px] w-[18px]" />
            ) : (
              <PanelRightOpen className="h-[18px] w-[18px]" />
            )}
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <img
              src={sepidLogo}
              alt="SepidGPT"
              className="h-7 w-7 shrink-0 rounded-lg object-contain shadow-sm"
            />
            <span className="whitespace-nowrap text-sm font-bold text-[var(--text-primary)]">
              {t.appTitle}
            </span>
          </div>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={handleToggleLanguage}
            title={t.languageLabel}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)] sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-xs"
          >
            <Languages className="h-3.5 w-3.5 text-[var(--accent)] sm:h-4 sm:w-4" />
            <span>{settings.language === 'fa' ? 'FA' : 'EN'}</span>
          </button>

          <div className="hidden md:block">
            <ModelPicker
              selectedModelId={currentModelId}
              models={allModelOptions}
              favoriteModels={settings.favoriteModels || []}
              hasApiKey={Boolean(settings.apiKey.trim())}
              syncing={syncingModels}
              syncStatusText={syncStatusText}
              t={t}
              size="md"
              chatOnly
              onSelectModel={handleModelChange}
              onToggleFavorite={handleToggleFavoriteModel}
              onAddCustomModel={handleAddCustomModel}
              onSyncModels={() => syncModelsFromApi(settings, true)}
            />
          </div>
        </div>

        {/* End side actions */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            title={settings.language === 'fa' ? 'پشتیبان‌گیری و بازیابی' : 'Backup and restore'}
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] sm:flex"
          >
            <Archive size={18} />
          </button>
          <button
            type="button"
            onClick={() => openSettingsModal('connection')}
            title={t.settingsAndApiKey}
            className={`flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] font-medium sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
              !settings.apiKey
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                : connectionOk === false
                  ? 'border-red-500/40 bg-red-500/10 text-red-400'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
            }`}
          >
            {!settings.apiKey ? (
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
            ) : settings.endpointPreset === 'national' ? (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Wifi className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="sm:hidden">
              {!settings.apiKey
                ? 'API'
                : settings.endpointPreset === 'national'
                  ? t.nationalBadge
                  : 'CDN'}
            </span>
            <span className="hidden sm:inline">
              {!settings.apiKey
                ? t.needApiKeyBadge
                : settings.endpointPreset === 'national'
                  ? t.nationalServerShort
                  : t.cdnCustomShort}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openSettingsModal('guide')}
            title={t.usageGuideBtn}
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--accent)] sm:flex"
          >
            <HelpCircle className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setActiveChatId(null)}
            title={`${t.newChat} (Ctrl+N)`}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
          >
            <Plus className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => openSettingsModal('connection')}
            title={t.settingsAndApiKey}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {(!online || storageError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs leading-6 text-[var(--text-primary)]"
        >
          <AlertTriangle size={15} />
          <span>
            {storageError
              ? settings.language === 'fa'
                ? storageError === 'credentials'
                  ? 'کلید ذخیره‌شده باز نشد. آن را دوباره در تنظیمات اتصال وارد کنید.'
                  : storageError === 'load'
                    ? 'تاریخچه باز نشد؛ برای جلوگیری از بازنویسی، ذخیرهٔ خودکار متوقف است.'
                    : 'چت ذخیره نشد. فضای دستگاه را بررسی کنید و پشتیبان بگیرید.'
                : storageError === 'load'
                  ? 'History could not load. Automatic saving is paused to protect existing data.'
                  : 'History could not save. Check device storage and download a backup.'
              : settings.language === 'fa'
                ? 'اتصال شبکه در دسترس نیست. چت‌های ذخیره‌شده همچنان قابل مشاهده‌اند.'
                : 'You are offline. Saved conversations are still available.'}
          </span>
          <button className="underline" onClick={() => setBackupOpen(true)}>
            {settings.language === 'fa' ? 'پشتیبان‌گیری' : 'Backup'}
          </button>
        </div>
      )}
      <UpdateNotice language={settings.language} />
      {/* Main Layout */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
          />
        )}
        <Sidebar
          isOpen={sidebarOpen}
          chats={chats}
          activeChatId={activeChatId}
          settings={settings}
          connectionOk={connectionOk}
          t={t}
          onSelectChat={(id) => {
            setActiveChatId(id);
            if (window.innerWidth < 768) setSidebarOpen(false);
          }}
          onNewChat={() => {
            setActiveChatId(null);
            if (window.innerWidth < 768) setSidebarOpen(false);
          }}
          onRequestDeleteChat={(id) => setPendingDeleteChatId(id)}
          onRestoreChat={(id) => {
            setChats((prev) => prev.map((c) => (c.id === id ? { ...c, deletedAt: undefined } : c)));
          }}
          onDeleteForever={(id) => {
            setChats((prev) => prev.filter((c) => c.id !== id));
            if (activeChatId === id) setActiveChatId(null);
          }}
          onEmptyTrash={() => {
            setChats((prev) => prev.filter((c) => !c.deletedAt));
          }}
          onTogglePin={(id) =>
            setChats((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
          }
          onRenameChat={(id, newTitle) =>
            setChats((prev) => prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c)))
          }
          onExportChat={handleExportChat}
          onOpenSettings={() => openSettingsModal('connection')}
          onOpenGuide={() => openSettingsModal('guide')}
          onOpenSkills={() => setSkillsOpen(true)}
          onOpenBackup={() => setBackupOpen(true)}
          onToggleTheme={handleToggleTheme}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        {/* Chat Workspace */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-primary)]">
          {!ready ? (
            <div
              role="status"
              className="grid flex-1 place-items-center text-sm text-[var(--text-muted)]"
            >
              {settings.language === 'fa' ? 'در حال باز کردن گفت‌وگوها…' : 'Opening conversations…'}
            </div>
          ) : !activeChat || activeChat.messages.length === 0 ? (
            <WelcomeView
              hasApiKey={Boolean(settings.apiKey.trim())}
              baseUrl={settings.baseUrl}
              language={settings.language || 'fa'}
              t={t}
              onOpenSettings={() => openSettingsModal('connection')}
              onOpenGuide={() => openSettingsModal('guide')}
              onSelectPrompt={(prompt) => setDraftText(prompt)}
              onOpenDemo={() => {
                const demo = createDemoChat(settings.language);
                setChats((prev) =>
                  prev.some((c) => c.id === demo.id)
                    ? prev.map((c) => (c.id === demo.id ? { ...c, deletedAt: undefined } : c))
                    : [...prev, demo]
                );
                setActiveChatId(demo.id);
                if (window.innerWidth < 768) setSidebarOpen(false);
              }}
            />
          ) : (
            <div
              ref={messagesScrollRef}
              onScroll={handleMessagesScroll}
              className="touch-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-3 sm:px-4 sm:py-4"
            >
              <div className="mx-auto max-w-3xl divide-y divide-transparent">
                {activeChat.messages.map((msg) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    isLastAssistant={msg.id === lastAssistantId}
                    language={settings.language || 'fa'}
                    t={t}
                    onRegenerate={handleRegenerate}
                    onEditUserMessage={handleEditUserMessage}
                    onPreviewImage={(img) => setPreviewImage(img)}
                    onUseInChatInput={(txt) => {
                      setComposerMode('chat');
                      setDraftText(txt);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <Composer
            isStreaming={Boolean(activeStream)}
            composerMode={composerMode}
            imageSize={imageSize}
            videoSize={videoSize}
            videoDuration={videoDuration}
            sttLanguage={sttLanguage}
            ttsVoice={ttsVoice}
            ttsFormat={ttsFormat}
            sendOnEnter={settings.sendOnEnter}
            hasApiKey={Boolean(settings.apiKey.trim())}
            selectedModel={currentModelId}
            selectedImageModel={settings.selectedImageModel || 'gpt-image-2'}
            selectedVideoModel={settings.selectedVideoModel || 'sora-2'}
            selectedSttModel={settings.selectedSttModel || 'whisper-1'}
            selectedTtsModel={settings.selectedTtsModel || 'tts-1'}
            selectedEmbeddingModel={settings.selectedEmbeddingModel || 'text-embedding-3-small'}
            models={allModelOptions}
            favoriteModels={settings.favoriteModels || []}
            syncingModels={syncingModels}
            syncStatusText={syncStatusText}
            draftText={draftText}
            language={settings.language || 'fa'}
            t={t}
            skills={settings.skills || []}
            activeSkillIds={settings.activeSkillIds || []}
            memoryCount={validMemoryCount}
            memoryEnabled={settings.memoryEnabled !== false}
            memoryLimit={typeof settings.memoryLimit === 'number' ? settings.memoryLimit : 0}
            onDraftChange={setDraftText}
            onChangeImageSize={setImageSize}
            onChangeVideoSize={setVideoSize}
            onChangeVideoDuration={setVideoDuration}
            onChangeSttLanguage={setSttLanguage}
            onChangeTtsVoice={setTtsVoice}
            onChangeTtsFormat={setTtsFormat}
            onChangeMode={(mode) => setComposerMode(mode)}
            onToggleSkill={handleToggleSkill}
            onSetMemory={handleSetMemory}
            onOpenSkillsModal={() => setSkillsOpen(true)}
            onSelectModel={handleModelChange}
            onSelectImageModel={handleSelectImageModel}
            onSelectVideoModel={handleSelectVideoModel}
            onSelectSttModel={handleSelectSttModel}
            onSelectTtsModel={handleSelectTtsModel}
            onSelectEmbeddingModel={handleSelectEmbeddingModel}
            onToggleFavoriteModel={handleToggleFavoriteModel}
            onAddCustomModel={handleAddCustomModel}
            onSyncModels={() => syncModelsFromApi(settings, true)}
            onSend={handleSend}
            onStop={handleStopStream}
            onOpenSettings={() => openSettingsModal('connection')}
          />
        </main>
      </div>

      <Suspense
        fallback={
          <div
            role="status"
            className="fixed inset-x-0 top-0 z-50 bg-[var(--bg-secondary)] p-3 text-center text-sm"
          >
            {settings.language === 'fa' ? 'در حال آماده‌سازی…' : 'Loading…'}
          </div>
        }
      >
        {/* Settings & Usage Guide Modal */}
        {settingsOpen && (
          <SettingsModal
            isOpen={settingsOpen}
            initialTab={settingsTab}
            settings={settings}
            t={t}
            onClose={() => setSettingsOpen(false)}
            onSave={handleSaveSettings}
          />
        )}

        {/* Skills Modal */}
        {skillsOpen && (
          <SkillsModal
            isOpen={skillsOpen}
            skills={settings.skills || []}
            activeSkillIds={settings.activeSkillIds || []}
            language={settings.language || 'fa'}
            t={t}
            onClose={() => setSkillsOpen(false)}
            onSaveSkills={handleSaveSkills}
          />
        )}

        {/* Delete Chat / Trash Confirmation Modal */}
        <DeleteChatModal
          chatTitle={chats.find((c) => c.id === pendingDeleteChatId)?.title || null}
          t={t}
          onCancel={() => setPendingDeleteChatId(null)}
          onMoveToTrash={() => {
            if (!pendingDeleteChatId) return;
            setChats((prev) =>
              prev.map((c) =>
                c.id === pendingDeleteChatId ? { ...c, deletedAt: Date.now(), pinned: false } : c
              )
            );
            if (activeChatId === pendingDeleteChatId) setActiveChatId(null);
            setPendingDeleteChatId(null);
          }}
          onDeleteForever={() => {
            if (!pendingDeleteChatId) return;
            setChats((prev) => prev.filter((c) => c.id !== pendingDeleteChatId));
            if (activeChatId === pendingDeleteChatId) setActiveChatId(null);
            setPendingDeleteChatId(null);
          }}
        />

        {/* Fullscreen & Zoom Image Lightbox */}
        {previewImage && (
          <ImageLightboxModal image={previewImage} t={t} onClose={() => setPreviewImage(null)} />
        )}
        {backupOpen && (
          <BackupModal
            chats={chats}
            language={settings.language}
            restoreDisabled={Boolean(activeStream)}
            onClose={() => setBackupOpen(false)}
            onImport={async (restored) => {
              await desktopBridge.saveChats(restored);
              loadedRef.current = true;
              setStorageError(null);
              setChats(restored);
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
