import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Binary,
  Check,
  ChevronDown,
  Cpu,
  Eye,
  Image as ImageIcon,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Video as VideoIcon,
  Volume2
} from 'lucide-react';
import { ModelOption, ModelProvider } from '../types';
import { Translations } from '../i18n/translations';

interface ModelPickerProps {
  selectedModelId: string;
  models: ModelOption[];
  favoriteModels: string[];
  hasApiKey: boolean;
  syncing: boolean;
  syncStatusText?: string | null;
  t: Translations;
  placement?: 'down' | 'up';
  size?: 'sm' | 'md';
  defaultProviderFilter?: 'ALL' | ModelProvider;
  chatOnly?: boolean;
  onSelectModel: (modelId: string) => void;
  onToggleFavorite: (modelId: string) => void;
  onAddCustomModel: (modelId: string) => void;
  onSyncModels: () => void;
}

const PROVIDERS: Array<'ALL' | ModelProvider> = [
  'ALL',
  'OpenAI',
  'Anthropic',
  'Google',
  'DeepSeek',
  'Image',
  'STT',
  'TTS',
  'Embedding',
  'Video',
  'Other'
];

export const ModelPicker: React.FC<ModelPickerProps> = ({
  selectedModelId,
  models,
  favoriteModels,
  hasApiKey,
  syncing,
  syncStatusText,
  t,
  placement = 'down',
  size = 'sm',
  defaultProviderFilter = 'ALL',
  chatOnly = false,
  onSelectModel,
  onToggleFavorite,
  onAddCustomModel,
  onSyncModels
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState<'ALL' | ModelProvider>(defaultProviderFilter);
  const [customInput, setCustomInput] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setProviderFilter(defaultProviderFilter);
  }, [defaultProviderFilter]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: Event) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const scopedModels = useMemo(() => {
    if (!chatOnly) return models;
    return models.filter(
      (m) =>
        !m.isImageModel &&
        !m.isVideoModel &&
        !m.isSttModel &&
        !m.isTtsModel &&
        !m.isEmbeddingModel
    );
  }, [models, chatOnly]);

  const activeModel = useMemo(
    () =>
      scopedModels.find((m) => m.id === selectedModelId) ||
      models.find((m) => m.id === selectedModelId) || {
        id: selectedModelId,
        label: selectedModelId,
        provider: 'Other' as ModelProvider
      },
    [scopedModels, models, selectedModelId]
  );

  const availableProviders = useMemo(() => {
    const present = new Set(scopedModels.map((m) => m.provider));
    return PROVIDERS.filter((p) => p === 'ALL' || present.has(p));
  }, [scopedModels]);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedModels.filter((m) => {
      if (providerFilter !== 'ALL' && m.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedModels, search, providerFilter]);

  const favoriteList = useMemo(
    () => filteredModels.filter((m) => favoriteModels.includes(m.id)),
    [filteredModels, favoriteModels]
  );

  const regularList = useMemo(
    () => filteredModels.filter((m) => !favoriteModels.includes(m.id)),
    [filteredModels, favoriteModels]
  );

  const handleAddCustom = () => {
    const id = customInput.trim();
    if (!id) return;
    onAddCustomModel(id);
    onSelectModel(id);
    setCustomInput('');
    setOpen(false);
  };

  const renderRow = (model: ModelOption) => {
    const isSelected = model.id === selectedModelId;
    const isFav = favoriteModels.includes(model.id);

    return (
      <div
        key={model.id}
        onClick={() => {
          onSelectModel(model.id);
          setOpen(false);
        }}
        className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
          isSelected
            ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent)]/40'
            : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-mono text-[12px] font-semibold text-[var(--text-primary)]" dir="ltr">
              {model.id}
            </span>
            <span className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
              {model.provider}
            </span>
            {model.isImageModel && (
              <span className="flex items-center gap-0.5 rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] text-purple-400">
                <ImageIcon className="h-2.5 w-2.5" />
                {t.imageBadge}
              </span>
            )}
            {model.isVideoModel && (
              <span className="flex items-center gap-0.5 rounded bg-pink-500/15 px-1.5 py-0.5 text-[10px] text-pink-400">
                <VideoIcon className="h-2.5 w-2.5" />
                {t.videoBadge}
              </span>
            )}
            {model.isSttModel && (
              <span className="flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-400">
                <Mic className="h-2.5 w-2.5" />
                {t.sttBadge}
              </span>
            )}
            {model.isTtsModel && (
              <span className="flex items-center gap-0.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-400">
                <Volume2 className="h-2.5 w-2.5" />
                {t.ttsBadge}
              </span>
            )}
            {model.isEmbeddingModel && (
              <span className="flex items-center gap-0.5 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-400">
                <Binary className="h-2.5 w-2.5" />
                {t.embeddingBadge}
              </span>
            )}
            {model.supportsVision && (
              <span className="flex items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-400">
                <Eye className="h-2.5 w-2.5" />
                {t.visionBadge}
              </span>
            )}
            {model.isReasoning && (
              <span className="flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-400">
                <Sparkles className="h-2.5 w-2.5" />
                {t.reasoningBadge}
              </span>
            )}
            {model.isCustom && (
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-400">
                {t.customBadge}
              </span>
            )}
          </div>
          {model.description && (
            <div className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
              {model.description}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(model.id);
            }}
            className={`rounded p-1.5 transition ${
              isFav
                ? 'text-amber-400'
                : 'text-[var(--text-muted)] opacity-100 hover:text-amber-400 md:opacity-0 md:group-hover:opacity-100'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
          </button>
          {isSelected && <Check className="h-4 w-4 text-[var(--accent)]" />}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="titlebar-no-drag relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={t.selectModel}
        className={`flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] font-medium text-[var(--text-primary)] shadow-sm transition hover:border-[var(--accent)]/60 hover:bg-[var(--bg-hover)] ${
          size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <Cpu className={size === 'md' ? 'h-4 w-4 text-[var(--accent)]' : 'h-3.5 w-3.5 text-[var(--accent)]'} />
        <span className={`max-w-[120px] truncate font-mono sm:max-w-[170px] ${size === 'md' ? 'text-xs' : 'text-[11px]'}`} dir="ltr">
          {activeModel.id}
        </span>
        <span className="hidden rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] sm:inline">
          {activeModel.provider}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-[var(--text-muted)] transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] sm:hidden"
          />
          <div
            className={`${
              placement === 'up'
                ? 'fixed inset-x-3 bottom-16 z-50 mx-auto sm:mx-0 sm:inset-x-auto sm:absolute sm:bottom-11 sm:end-0'
                : 'fixed start-3 top-[52px] z-50 sm:top-[50px]'
            } flex max-h-[68dvh] w-auto max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl sm:max-h-[70vh] sm:w-[410px]`}
          >
          {/* Header & Sync */}
          <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
            <span className="text-xs font-bold text-[var(--text-primary)]">{t.selectModel}</span>
            <div className="flex items-center gap-2">
              {syncStatusText && (
                <span className="text-[11px] text-emerald-500">{syncStatusText}</span>
              )}
              <button
                type="button"
                disabled={!hasApiKey || syncing}
                onClick={onSyncModels}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]/50 disabled:opacity-40"
              >
                <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin text-[var(--accent)]' : ''}`} />
                <span>{syncing ? t.syncingModels : t.syncModels}</span>
              </button>
            </div>
          </div>

          {/* Search & Provider Tabs */}
          <div className="space-y-2 border-b border-[var(--border-color)] p-3">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs">
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                autoFocus={typeof window !== 'undefined' && window.innerWidth >= 768}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchModels}
                className="w-full bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {availableProviders.map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setProviderFilter(prov)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                    providerFilter === prov
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {prov === 'ALL' ? t.allProviders : prov}
                </button>
              ))}
            </div>
          </div>

          {/* Model List */}
          <div className="touch-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
            {filteredModels.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                {t.noModelsMatch}
              </div>
            ) : (
              <>
                {favoriteList.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-2 text-[10px] font-semibold uppercase tracking-wide text-amber-400">
                      ★ {t.favorites}
                    </div>
                    {favoriteList.map(renderRow)}
                  </div>
                )}

                {regularList.length > 0 && (
                  <div className="space-y-1">
                    {favoriteList.length > 0 && (
                      <div className="px-2 pt-1 text-[10px] font-semibold text-[var(--text-muted)]">
                        {providerFilter === 'ALL' ? t.allProviders : providerFilter}
                      </div>
                    )}
                    {regularList.map(renderRow)}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Add Custom Model Quick Row + Memory Footer */}
          <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                dir="ltr"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustom();
                }}
                placeholder={t.addCustomModelPlaceholder}
                className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleAddCustom}
                disabled={!customInput.trim()}
                className="flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.addBtn}</span>
              </button>
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">{t.modelSwitchMemoryNote}</div>
          </div>
        </div>
        </>
      )}
    </div>
  );
};
