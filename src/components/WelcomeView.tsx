import React from 'react';
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck, Sparkles, Wifi } from 'lucide-react';
import { Language } from '../types';
import { getQuickPrompts } from '../constants/models';
import { Translations } from '../i18n/translations';

interface WelcomeViewProps {
  hasApiKey: boolean;
  baseUrl: string;
  language: Language;
  t: Translations;
  onOpenSettings: () => void;
  onSelectPrompt: (prompt: string) => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  hasApiKey,
  baseUrl,
  language,
  t,
  onOpenSettings,
  onSelectPrompt
}) => {
  const quickPrompts = getQuickPrompts(language);
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  return (
    <div className="touch-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4 sm:py-8">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-full space-y-4 sm:space-y-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm ring-1 ring-[var(--accent)]/30 sm:h-14 sm:w-14">
            <Sparkles className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>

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
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
                  >
                    <span>{t.enterApiKeyBtn}</span>
                    <ArrowIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-500">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t.readyToAnswer}</span>
              <span className="text-[var(--text-muted)]">•</span>
              <span className="flex items-center gap-1 font-mono text-[11px]" dir="ltr">
                <Wifi className="h-3 w-3 shrink-0" />
                {baseUrl.replace(/^https?:\/\//, '')}
              </span>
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
        </div>
      </div>
    </div>
  );
};
