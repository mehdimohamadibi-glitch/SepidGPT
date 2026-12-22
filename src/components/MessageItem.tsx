import React, { lazy, Suspense, useState } from 'react';
import {
  AlertTriangle,
  Binary,
  Bot,
  Check,
  Copy,
  Download,
  FileText,
  Maximize2,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Sparkles,
  User,
  Volume2
} from 'lucide-react';
import { ChatMessage, Language } from '../types';
import { Translations } from '../i18n/translations';
const MarkdownRenderer = lazy(() =>
  import('./MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer }))
);
import { desktopBridge } from '../services/bridge';

interface MessageItemProps {
  message: ChatMessage;
  isLastAssistant: boolean;
  language: Language;
  t: Translations;
  onRegenerate?: () => void;
  onEditUserMessage?: (messageId: string, newContent: string) => void;
  onPreviewImage?: (img: { url: string; caption?: string }) => void;
  onUseInChatInput?: (text: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = React.memo(
  ({
    message,
    isLastAssistant,
    language,
    t,
    onRegenerate,
    onEditUserMessage,
    onPreviewImage,
    onUseInChatInput
  }) => {
    const [copied, setCopied] = useState(false);
    const [copiedVector, setCopiedVector] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(message.content);
    const [savingUrl, setSavingUrl] = useState<string | null>(null);

    const isUser = message.role === 'user';

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // Ignore clipboard failure
      }
    };

    const handleCopyVector = async () => {
      if (!message.embeddingResult) return;
      try {
        await navigator.clipboard.writeText(JSON.stringify(message.embeddingResult.vector));
        setCopiedVector(true);
        setTimeout(() => setCopiedVector(false), 1800);
      } catch {
        // Ignore
      }
    };

    const handleSaveEdit = () => {
      const trimmed = draft.trim();
      if (!trimmed || !onEditUserMessage) return;
      setEditing(false);
      onEditUserMessage(message.id, trimmed);
    };

    const handleDownloadImage = async (url: string, idx: number) => {
      setSavingUrl(url);
      try {
        await desktopBridge.saveImage(url, `sepidgpt-${Date.now()}-${idx + 1}.png`);
      } finally {
        setSavingUrl(null);
      }
    };

    const handleDownloadVideo = async (url: string, idx: number) => {
      setSavingUrl(url);
      try {
        await desktopBridge.saveVideo(url, `sepidgpt-video-${Date.now()}-${idx + 1}.mp4`);
      } finally {
        setSavingUrl(null);
      }
    };

    const handleDownloadAudio = async (url: string, format: string, idx: number) => {
      setSavingUrl(url);
      try {
        const ext = format === 'wav' ? 'wav' : format === 'opus' ? 'ogg' : 'mp3';
        await desktopBridge.saveAudio(url, `sepidgpt-audio-${Date.now()}-${idx + 1}.${ext}`);
      } finally {
        setSavingUrl(null);
      }
    };

    if (isUser) {
      return (
        <div className="group flex justify-start py-1.5 sm:py-2 animate-fade-in">
          <div className="flex w-full max-w-3xl items-start gap-2 sm:gap-3">
            <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 sm:h-8 sm:w-8">
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="rounded-2xl bg-[var(--user-bubble)] px-3 py-2.5 text-[var(--text-primary)] shadow-sm sm:px-4 sm:py-3">
                {message.attachments && message.attachments.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-2">
                    {message.attachments.map((att) =>
                      att.type === 'image' ? (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => onPreviewImage?.({ url: att.data, caption: att.name })}
                          title={t.zoomImage}
                          className="group/img relative overflow-hidden rounded-lg border border-[var(--border-color)]"
                        >
                          <img
                            src={att.data}
                            alt={att.name}
                            className="max-h-48 cursor-zoom-in object-cover transition group-hover/img:brightness-90"
                          />
                          <span className="absolute bottom-1.5 end-1.5 rounded-md bg-black/65 p-1 text-white opacity-0 transition group-hover/img:opacity-100">
                            <Maximize2 className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      ) : att.type === 'video' ? (
                        <video
                          key={att.id}
                          src={att.data}
                          controls
                          className="max-h-48 rounded-lg border border-[var(--border-color)] bg-black"
                        />
                      ) : att.type === 'audio' ? (
                        <div
                          key={att.id}
                          className="flex flex-col gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-2 text-xs"
                        >
                          <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                            <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                            <span className="max-w-[200px] truncate">{att.name}</span>
                          </div>
                          <audio src={att.data} controls className="h-8 max-w-[260px]" />
                        </div>
                      ) : (
                        <div
                          key={att.id}
                          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span className="max-w-[180px] truncate">{att.name}</span>
                        </div>
                      )
                    )}
                  </div>
                )}

                {editing ? (
                  <div className="space-y-2">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      dir="auto"
                      rows={3}
                      className="w-full resize-y rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-2.5 text-sm outline-none focus:border-[var(--accent)]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(message.content);
                          setEditing(false);
                        }}
                        className="rounded-lg px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                      >
                        {t.saveAndResend}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap text-[0.95rem] leading-7" dir="auto">
                    {message.content}
                  </div>
                )}
              </div>

              {!editing && (
                <div className="mt-1 flex items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={handleCopy}
                    title={t.copyMessage}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copied ? t.copied : t.copyText}</span>
                  </button>
                  {onEditUserMessage && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(message.content);
                        setEditing(true);
                      }}
                      title={t.editMessage}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{t.editMessage}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="group flex justify-start py-2.5 sm:py-3 animate-fade-in">
        <div className="flex w-full max-w-3xl items-start gap-2 sm:gap-3">
          <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent)]/30 sm:h-8 sm:w-8">
            {message.isStreaming ? (
              <Sparkles className="h-3.5 w-3.5 animate-pulse sm:h-4 sm:w-4" />
            ) : (
              <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-secondary)]">SepidGPT</span>
              {message.model && (
                <span
                  className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[11px]"
                  dir="ltr"
                >
                  {message.model}
                </span>
              )}
              {message.usage?.totalTokens && (
                <span className="text-[11px] opacity-80">
                  {message.usage.totalTokens.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')}{' '}
                  {t.tokensUnit}
                </span>
              )}
            </div>

            {message.error ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-400">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="whitespace-pre-wrap leading-6">{message.error}</div>
                </div>
                {onRegenerate && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="mt-3 flex items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/30"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t.retry}</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {message.isStreaming && !message.content ? (
                  <div className="flex items-center gap-2 py-2 text-sm text-[var(--text-muted)]">
                    <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse-soft" />
                    <span>{message.progressText || t.receivingResponse}</span>
                  </div>
                ) : (
                  <Suspense
                    fallback={<p className="whitespace-pre-wrap text-sm">{message.content}</p>}
                  >
                    <MarkdownRenderer
                      content={message.content}
                      isStreaming={message.isStreaming}
                      copyCodeLabel={t.copyCode}
                      copiedLabel={t.copied}
                      onPreviewImage={onPreviewImage}
                    />
                  </Suspense>
                )}

                {message.generatedImages && message.generatedImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {message.generatedImages.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      >
                        <div
                          onClick={() =>
                            onPreviewImage?.({
                              url: img.url,
                              caption: `${img.model} • ${img.size}`
                            })
                          }
                          title={t.zoomImage}
                          className="group/img relative cursor-zoom-in bg-black/20"
                        >
                          <img
                            src={img.url}
                            alt={img.prompt}
                            className="max-h-96 w-full object-contain transition group-hover/img:brightness-95"
                          />
                          <div className="absolute top-2 end-2 flex items-center gap-1 rounded-lg bg-black/65 px-2 py-1 text-[11px] text-white opacity-90 transition md:opacity-0 md:group-hover/img:opacity-100">
                            <Maximize2 className="h-3.5 w-3.5" />
                            <span>{t.fullscreen}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="truncate font-mono text-[var(--text-muted)]" dir="ltr">
                            {img.model} • {img.size}
                          </span>
                          <button
                            type="button"
                            disabled={savingUrl === img.url}
                            onClick={() => handleDownloadImage(img.url, idx)}
                            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{savingUrl === img.url ? t.savingImage : t.saveImage}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {message.generatedVideos && message.generatedVideos.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-3">
                    {message.generatedVideos.map((vid, idx) => (
                      <div
                        key={`${vid.url}-${idx}`}
                        className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      >
                        <video
                          src={vid.url}
                          controls
                          playsInline
                          className="max-h-[420px] w-full bg-black object-contain"
                        />
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="truncate font-mono text-[var(--text-muted)]" dir="ltr">
                            {vid.model} • {vid.size}
                            {vid.seconds ? ` • ${vid.seconds}s` : ''}
                          </span>
                          <button
                            type="button"
                            disabled={savingUrl === vid.url}
                            onClick={() => handleDownloadVideo(vid.url, idx)}
                            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{savingUrl === vid.url ? t.savingVideo : t.saveVideo}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {message.generatedAudios && message.generatedAudios.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {message.generatedAudios.map((aud, idx) => (
                      <div
                        key={`${aud.url.slice(0, 40)}-${idx}`}
                        className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3"
                      >
                        <audio src={aud.url} controls className="w-full" />
                        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-mono text-[var(--text-muted)]" dir="ltr">
                            {aud.model} • {aud.voice} • {aud.format}
                          </span>
                          <button
                            type="button"
                            disabled={savingUrl === aud.url}
                            onClick={() => handleDownloadAudio(aud.url, aud.format, idx)}
                            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{savingUrl === aud.url ? t.savingAudio : t.saveAudio}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {message.embeddingResult && (
                  <div className="mt-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                        <Binary className="h-4 w-4 text-cyan-400" />
                        <span>
                          {t.dimensionsLabel}:{' '}
                          <strong className="font-mono text-cyan-400">
                            {message.embeddingResult.dimensions}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyVector}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 font-medium hover:bg-[var(--bg-hover)]"
                      >
                        {copiedVector ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedVector ? t.copied : t.copyVectorJson}</span>
                      </button>
                    </div>
                    <div
                      dir="ltr"
                      className="overflow-x-auto rounded-lg bg-[var(--code-bg)] p-2.5 font-mono text-[11px] text-zinc-300"
                    >
                      [
                      {message.embeddingResult.vector
                        .slice(0, 14)
                        .map((n) => n.toFixed(6))
                        .join(', ')}
                      {message.embeddingResult.vector.length > 14 ? ', ...' : ''}]
                    </div>
                  </div>
                )}

                {!message.isStreaming && message.content && (
                  <div className="mt-2 flex flex-wrap items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copied ? t.copied : t.copyText}</span>
                    </button>

                    {onUseInChatInput && (
                      <button
                        type="button"
                        onClick={() => onUseInChatInput(message.content)}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        <span>{t.sendToChatInput}</span>
                      </button>
                    )}

                    {isLastAssistant && onRegenerate && (
                      <button
                        type="button"
                        onClick={onRegenerate}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{t.regenerate}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
);
