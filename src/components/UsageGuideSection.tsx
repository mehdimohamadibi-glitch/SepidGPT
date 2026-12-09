import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  KeyRound,
  Lightbulb
} from 'lucide-react';
import { Language } from '../types';
import { Translations } from '../i18n/translations';
import { GITHUB_REPO_URL, desktopBridge } from '../services/bridge';
import sepidLogo from '../assets/sepid-logo.png';

interface UsageGuideSectionProps {
  language: Language;
  t: Translations;
  onGoToConnection?: () => void;
}

export const UsageGuideSection: React.FC<UsageGuideSectionProps> = ({
  language,
  t,
  onGoToConnection
}) => {
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-4">
      {/* SepidGPT Hero Card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img
            src={sepidLogo}
            alt="SepidGPT"
            className="h-12 w-12 shrink-0 rounded-xl object-contain shadow-sm"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.usageGuideTitle}</h3>
            <p className="mt-0.5 text-xs leading-5 text-[var(--text-secondary)]">
              {t.welcomeSubtitle}
            </p>
          </div>
        </div>
        {onGoToConnection && (
          <button
            type="button"
            onClick={onGoToConnection}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{t.guideStep4Btn}</span>
            <ArrowIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 4 Simple Steps */}
      <div className="space-y-2.5">
        {/* Step 1 */}
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--text-primary)]">{t.guideStep1Title}</span>
            <button
              type="button"
              onClick={() => desktopBridge.openExternal('https://gapgpt.ir')}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
            >
              <span>{t.guideStep1Btn}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-1.5 leading-6 text-[var(--text-secondary)]">{t.guideStep1Desc}</p>
        </div>

        {/* Step 2 */}
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
            <Code2 className="h-4 w-4 text-[var(--accent)]" />
            <span>{t.guideStep2Title}</span>
          </div>
          <p className="mt-1.5 leading-6 text-[var(--text-secondary)]">{t.guideStep2Desc}</p>
        </div>

        {/* Step 3 */}
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--text-primary)]">{t.guideStep3Title}</span>
            <button
              type="button"
              onClick={() => desktopBridge.openExternal('https://gapgpt.ir/platform-v2/tokens')}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
            >
              <span>{t.guideStep3Btn}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-1.5 leading-6 text-[var(--text-secondary)]">{t.guideStep3Desc}</p>
        </div>

        {/* Step 4 */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>{t.guideStep4Title}</span>
            </span>
            {onGoToConnection && (
              <button
                type="button"
                onClick={onGoToConnection}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
              >
                <span>{t.guideStep4Btn}</span>
                <ArrowIcon className="h-3 w-3" />
              </button>
            )}
          </div>
          <p className="mt-1.5 leading-6 text-[var(--text-secondary)]">{t.guideStep4Desc}</p>
        </div>
      </div>

      {/* Tips Card */}
      <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
          <Lightbulb className="h-4 w-4 text-amber-400" />
          <span>{t.guideTipsTitle}</span>
        </div>
        <ul className="list-disc space-y-1.5 ps-4 leading-5 text-[var(--text-secondary)]">
          <li>{t.guideTip1}</li>
          <li>{t.guideTip2}</li>
          <li>{t.guideTip3}</li>
        </ul>
      </div>

      {/* GitHub Repository Link Card */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-primary)] text-[var(--text-primary)]">
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[var(--text-primary)]">{t.githubLabel}</div>
            <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)]" dir="ltr">
              {GITHUB_REPO_URL}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{t.githubRepoDesc}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <span>{t.openGithubBtn}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
