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
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl space-y-6 text-center animate-fade-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm ring-1 ring-[var(--accent)]/30">
          <Sparkles className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t.welcomeTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{t.welcomeSubtitle}</p>
        </div>

        {!hasApiKey ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-5 text-start">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div className="space-y-2 text-xs leading-6 text-[var(--text-primary)]">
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
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-500">
            <ShieldCheck className="h-4 w-4" />
            <span>{t.readyToAnswer}</span>
            <span className="text-[var(--text-muted)]">•</span>
            <span className="flex items-center gap-1 font-mono text-[11px]" dir="ltr">
              <Wifi className="h-3 w-3" />
              {baseUrl.replace(/^https?:\/\//, '')}
            </span>
          </div>
        )}

        {/* Quick Prompt Cards */}
        <div className="grid grid-cols-1 gap-3 pt-2 text-start sm:grid-cols-2">
          {quickPrompts.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 transition hover:border-[var(--accent)]/50 hover:bg-[var(--bg-hover)]"
            >
              <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {item.title}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">{item.subtitle}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
