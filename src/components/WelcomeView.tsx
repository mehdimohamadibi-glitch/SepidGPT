import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  GitBranch,
  KeyRound,
  ShieldCheck,
  Wifi
} from 'lucide-react';
import { Language } from '../types';
import { getQuickPrompts } from '../constants/models';
import { Translations } from '../i18n/translations';
import { GITHUB_REPO_URL, desktopBridge } from '../services/bridge';
import sepidLogo from '../assets/sepid-logo.png';

interface WelcomeViewProps {
  hasApiKey: boolean;
  baseUrl: string;
  language: Language;
  t: Translations;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onSelectPrompt: (prompt: string) => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  hasApiKey,
  baseUrl,
  language,
  t,
  onOpenSettings,
  onOpenGuide,
  onSelectPrompt
}) => {
  const quickPrompts = getQuickPrompts(language);
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  return (
    <div className="touch-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4 sm:py-8">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-full space-y-4 sm:space-y-6">
          <img
            src={sepidLogo}
            alt="SepidGPT"
            className="mx-auto h-14 w-14 rounded-2xl object-contain shadow-md sm:h-16 sm:w-16"
          />

          <div className="space-y-1.5 sm:space-y-2">
            <h1 className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              {t.welcomeTitle}
            </h1>
            <p className="text-xs leading-6 text-[var(--text-secondary)] sm:text-sm">
              {t.welcomeSubtitle}
            </p>
          </div>

          {!hasApiKey ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 text-start sm:p-5">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0 flex-1 space-y-2 text-xs leading-6 text-[var(--text-primary)]">
                  <div className="text-sm font-bold">{t.quickSetupTitle}</div>
                  <ol className="list-decimal space-y-1 ps-4 text-[var(--text-secondary)]">
                    <li>{t.quickSetupStep1}</li>
                    <li>{t.quickSetupStep2}</li>
                    <li>{t.quickSetupStep3}</li>
                  </ol>
                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
                    >
                      <span>{t.enterApiKeyBtn}</span>
                      <ArrowIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenGuide}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]/60"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{t.usageGuideBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-500">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{t.readyToAnswer}</span>
                <span className="text-[var(--text-muted)]">•</span>
                <span className="flex items-center gap-1 font-mono text-[11px]" dir="ltr">
                  <Wifi className="h-3 w-3 shrink-0" />
                  {baseUrl.replace(/^https?:\/\//, '')}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{t.usageGuideBtn}</span>
              </button>
            </div>
          )}

          {/* Quick Prompt Cards */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 text-start sm:grid-cols-2 sm:gap-3 sm:pt-2">
            {quickPrompts.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-start transition hover:border-[var(--accent)]/50 hover:bg-[var(--bg-hover)] sm:p-3.5"
              >
                <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                  {item.title}
                </div>
                <div className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                  {item.subtitle}
                </div>
              </button>
            ))}
          </div>

          {/* GitHub subtle link */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] transition hover:text-[var(--accent)]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>SepidGPT • GitHub</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
