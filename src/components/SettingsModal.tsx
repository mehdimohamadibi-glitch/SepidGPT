import { currentVersion } from '../services/updates';
import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  Globe,
  Languages,
  Plus,
  ShieldAlert,
  Sliders,
  Trash2,
  X,
  XCircle
} from 'lucide-react';
import {
  ApiKeyProfile,
  AppSettings,
  ConnectionTestResult,
  EndpointPreset,
  Language
} from '../types';
import { ENDPOINT_PRESETS, SYSTEM_PROMPT_PRESETS } from '../constants/models';
import { Translations } from '../i18n/translations';
import { GITHUB_REPO_URL, desktopBridge } from '../services/bridge';
import { UsageGuideSection } from './UsageGuideSection';
import { useDialog } from '../hooks/useDialog';
import sepidLogo from '../assets/sepid-logo.png';

export type SettingsTab = 'connection' | 'behavior' | 'guide';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab?: SettingsTab;
  settings: AppSettings;
  t: Translations;
  onClose: () => void;
  onSave: (updated: AppSettings, discoveredModels?: string[]) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab = 'connection',
  settings,
  t,
  onClose,
  onSave
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [newModelId, setNewModelId] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
      setActiveTab(initialTab);
      setTestResult(null);
    }
  }, [isOpen, initialTab, settings]);

  if (!isOpen) return null;

  const isEn = draft.language === 'en';

  const handlePresetChange = (preset: EndpointPreset) => {
    setDraft((prev) => ({
      ...prev,
      endpointPreset: preset,
      baseUrl: preset === 'custom' ? prev.baseUrl : ENDPOINT_PRESETS[preset].url
    }));
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    if (!draft.apiKey.trim()) {
      setTestResult({
        ok: false,
        latencyMs: 0,
        error: t.enterKeyFirst
      });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await desktopBridge.testConnection(draft.baseUrl, draft.apiKey);
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  const handleAddCustomModel = () => {
    const id = newModelId.trim();
    if (!id) return;
    if (!draft.customModels.includes(id)) {
      setDraft((prev) => ({
        ...prev,
        customModels: [...prev.customModels, id],
        selectedModel: id
      }));
    }
    setNewModelId('');
  };

  const handleAddProfile = () => {
    if (!draft.apiKey.trim()) return;
    const name = newProfileName.trim() || `Profile ${(draft.profiles?.length || 0) + 1}`;
    const profile: ApiKeyProfile = {
      id: `${Date.now()}`,
      name,
      key: draft.apiKey.trim(),
      baseUrl: draft.baseUrl.trim()
    };
    setDraft((prev) => ({
      ...prev,
      profiles: [...(prev.profiles || []), profile],
      activeProfileId: profile.id
    }));
    setNewProfileName('');
  };

  const handleSelectProfile = (p: ApiKeyProfile) => {
    const preset: EndpointPreset = p.baseUrl.includes('gapgpt.ir')
      ? 'national'
      : p.baseUrl.includes('gapapi.com')
        ? 'cdn'
        : 'custom';
    setDraft((prev) => ({
      ...prev,
      apiKey: p.key,
      baseUrl: p.baseUrl,
      endpointPreset: preset,
      activeProfileId: p.id
    }));
    setTestResult(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await onSave(draft, testResult?.availableModels);
      onClose();
    } catch {
      setSaveError(
        isEn
          ? 'Settings could not be saved. Check device storage and secure credential access.'
          : 'تنظیمات ذخیره نشد. دسترسی به مخزن امن کلید و فضای دستگاه را بررسی کنید.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-sm animate-fade-in sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.settingsTitle}
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl"
      >
        {saveError && (
          <p role="alert" className="p-4 text-sm text-red-500">
            {saveError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] px-5 py-2 text-xs text-[var(--text-secondary)]">
          <span>SepidGPT {currentVersion}</span>
          <button
            className="rounded-lg px-3 py-2 hover:bg-[var(--bg-hover)]"
            onClick={() => {
              onClose();
              window.dispatchEvent(new Event('sepid-check-update'));
            }}
          >
            {isEn ? 'Check for updates' : 'بررسی به‌روزرسانی'}
          </button>
        </div>
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-color)] px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <img
              src={sepidLogo}
              alt="SepidGPT"
              className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
            />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settingsTitle}</h2>
              <p className="text-xs text-[var(--text-muted)]">{t.settingsSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid shrink-0 grid-cols-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-1.5 pt-1.5 sm:flex sm:px-5 sm:pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('connection')}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-1.5 py-2.5 text-[11px] font-semibold transition sm:justify-start sm:gap-2 sm:px-4 sm:text-xs ${
              activeTab === 'connection'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Globe className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate sm:hidden">{isEn ? 'API Key' : 'اتصال و کلید'}</span>
            <span className="hidden sm:inline">{t.tabConnection}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('behavior')}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-1.5 py-2.5 text-[11px] font-semibold transition sm:justify-start sm:gap-2 sm:px-4 sm:text-xs ${
              activeTab === 'behavior'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate sm:hidden">{isEn ? 'Settings' : 'مدل و ظاهر'}</span>
            <span className="hidden sm:inline">{t.tabBehavior}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-1.5 py-2.5 text-[11px] font-semibold transition sm:justify-start sm:gap-2 sm:px-4 sm:text-xs ${
              activeTab === 'guide'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate sm:hidden">{isEn ? 'Guide' : 'راهنما'}</span>
            <span className="hidden sm:inline">{t.tabGuide}</span>
          </button>
        </div>

        {/* Body */}
        <div className="touch-scroll min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'guide' ? (
            <UsageGuideSection
              language={draft.language || 'fa'}
              t={t}
              onGoToConnection={() => setActiveTab('connection')}
            />
          ) : activeTab === 'connection' ? (
            <>
              {/* Emergency Notice */}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs leading-6 text-emerald-700 dark:text-emerald-300">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <strong>{t.emergencyBannerTitle}</strong> {t.emergencyBannerDesc}
                  </div>
                </div>
              </div>

              {/* Endpoint Preset */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  {t.baseUrlLabel}
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['national', 'cdn', 'custom'] as EndpointPreset[]).map((preset) => {
                    const info = ENDPOINT_PRESETS[preset];
                    const selected = draft.endpointPreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handlePresetChange(preset)}
                        className={`rounded-xl border p-3 text-start transition ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          {isEn ? info.shortLabelEn : info.shortLabel}
                        </div>
                        <div className="mt-1 text-[11px] leading-4 text-[var(--text-muted)]">
                          {isEn ? info.descriptionEn : info.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  dir="ltr"
                  value={draft.baseUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      baseUrl: e.target.value,
                      endpointPreset: 'custom'
                    }))
                  }
                  placeholder="https://api.gapgpt.ir/v1"
                  className="mt-2 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* API Key Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    {t.apiKeyLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      desktopBridge.openExternal('https://gapgpt.ir/platform-v2/tokens')
                    }
                    className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline"
                  >
                    <span>{t.getApiKeyLink}</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <input
                      type={showKey ? 'text' : 'password'}
                      dir="ltr"
                      value={draft.apiKey}
                      onChange={(e) => setDraft((prev) => ({ ...prev, apiKey: e.target.value }))}
                      placeholder="sk-..."
                      className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] py-2.5 pe-10 ps-3.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      className="absolute inset-y-0 end-2.5 flex items-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTestConnection}
                    className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    <Activity className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
                    <span>{testing ? t.testingConnection : t.testConnection}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`mt-2 rounded-xl border p-3 text-xs ${
                      testResult.ok
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : 'border-red-500/30 bg-red-500/10 text-red-400'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {testResult.ok ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <div className="space-y-1">
                        {testResult.ok ? (
                          <div>
                            {t.connectionSuccess(testResult.latencyMs, testResult.modelsCount)}
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap">{testResult.error}</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Backup Key Profiles */}
              <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {t.backupProfilesTitle}
                  </span>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder={t.profileNamePlaceholder}
                    className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={handleAddProfile}
                    disabled={!draft.apiKey.trim()}
                    className="flex items-center justify-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-hover)] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.saveAsProfile}</span>
                  </button>
                </div>

                {draft.profiles && draft.profiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {draft.profiles.map((p) => (
                      <div
                        key={p.id}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                          draft.activeProfileId === p.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-primary)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectProfile(p)}
                          className="font-medium"
                        >
                          {p.name}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              profiles: prev.profiles.filter((item) => item.id !== p.id)
                            }))
                          }
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Useful GapGPT links */}
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--text-muted)]">
                <button
                  type="button"
                  onClick={() =>
                    desktopBridge.openExternal('https://gapgpt.ir/platform-v2/pricing')
                  }
                  className="flex items-center gap-1 hover:text-[var(--accent)]"
                >
                  <span>{t.modelPricingLink}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => desktopBridge.openExternal('https://gapgpt.ir/platform-v2/usage')}
                  className="flex items-center gap-1 hover:text-[var(--accent)]"
                >
                  <span>{t.usageStatsLink}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
                  className="flex items-center gap-1 hover:text-[var(--accent)]"
                >
                  <GitBranch className="h-3 w-3" />
                  <span>{t.openGithubBtn}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Language Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <Languages className="h-4 w-4 text-[var(--accent)]" />
                  <span>{t.languageLabel}</span>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-primary)] p-0.5 border border-[var(--border-color)]">
                  {(['fa', 'en'] as Language[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, language: lang }))}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        draft.language === lang
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {lang === 'fa' ? 'فارسی (RTL)' : 'English (LTR)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Models */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  {t.addCustomModelLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={newModelId}
                    onChange={(e) => setNewModelId(e.target.value)}
                    placeholder={t.addCustomModelPlaceholder}
                    className="min-w-0 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomModel}
                    className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.addBtn}</span>
                  </button>
                </div>
                {draft.customModels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {draft.customModels.map((m) => (
                      <span
                        key={m}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[11px]"
                      >
                        {m}
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              customModels: prev.customModels.filter((item) => item !== m)
                            }))
                          }
                          className="text-red-400 hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* System Prompt */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    {t.systemPromptLabel}
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {SYSTEM_PROMPT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, systemPrompt: preset.prompt }))
                        }
                        className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px] hover:border-[var(--accent)]"
                      >
                        {isEn ? preset.titleEn : preset.title}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  dir="auto"
                  value={draft.systemPrompt}
                  onChange={(e) => setDraft((prev) => ({ ...prev, systemPrompt: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs leading-6 outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Temperature & Max Tokens */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{t.temperatureLabel}</span>
                    <span className="font-mono text-[var(--accent)]">{draft.temperature}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.1"
                    value={draft.temperature}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, temperature: Number(e.target.value) }))
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
                <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{t.maxTokensLabel}</span>
                    <span className="font-mono text-[var(--accent)]">{draft.maxTokens}</span>
                  </div>
                  <input
                    type="number"
                    min={256}
                    max={32768}
                    step={256}
                    value={draft.maxTokens}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        maxTokens: Math.max(256, Number(e.target.value) || 4096)
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-xs outline-none"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
                <label className="flex cursor-pointer items-center justify-between">
                  <span>{t.streamingToggle}</span>
                  <input
                    type="checkbox"
                    checked={draft.streamEnabled}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, streamEnabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <div>
                    <div>{t.memoryToggleSetting}</div>
                    <div className="mt-0.5 text-[11px] text-amber-500/90">
                      {t.memoryToggleSettingHint}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.memoryEnabled !== false}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, memoryEnabled: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>{t.sendOnEnterToggle}</span>
                  <input
                    type="checkbox"
                    checked={draft.sendOnEnter}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, sendOnEnter: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>{t.darkModeToggle}</span>
                  <input
                    type="checkbox"
                    checked={draft.theme === 'dark'}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, theme: e.target.checked ? 'dark' : 'light' }))
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-color)] px-4 py-3 sm:px-5 sm:py-3.5">
          <button
            type="button"
            onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
            className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>GitHub</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)]"
            >
              {t.saveSettings}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
