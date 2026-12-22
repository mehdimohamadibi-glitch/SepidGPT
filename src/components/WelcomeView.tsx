import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  ExternalLink,
  GitBranch,
  KeyRound,
  Languages,
  Play,
  Sigma
} from 'lucide-react';
import type { Language } from '../types';
import { getQuickPrompts } from '../constants/models';
import type { Translations } from '../i18n/translations';
import { GITHUB_REPO_URL, desktopBridge } from '../services/bridge';
import logo from '../assets/sepid-logo.png';

interface Props {
  hasApiKey: boolean;
  baseUrl: string;
  language: Language;
  t: Translations;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onSelectPrompt: (prompt: string) => void;
  onOpenDemo: () => void;
}
export function WelcomeView({
  hasApiKey,
  baseUrl,
  language,
  onOpenSettings,
  onOpenGuide,
  onSelectPrompt,
  onOpenDemo
}: Props) {
  const en = language === 'en';
  const Arrow = en ? ArrowRight : ArrowLeft;
  const icons = [Code2, Sigma, Cpu, Languages];
  return (
    <div className="welcome-scroll touch-scroll min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto flex min-h-full w-full max-w-[680px] flex-col justify-center gap-8 sm:gap-10">
        <div className="flex items-center gap-3">
          <img src={logo} width="42" height="42" alt="SepidGPT" className="rounded-xl" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {en ? 'A little space for big ideas' : 'یک فضای ساده، برای فکرهای بزرگ'}
          </span>
        </div>
        <div className="space-y-4">
          <h1 className="text-[30px] font-semibold leading-[1.55] tracking-tight sm:text-[40px]">
            {en ? 'What shall we work on?' : 'از کجا شروع کنیم؟'}
          </h1>
          <p className="max-w-lg text-sm leading-8 text-[var(--text-secondary)]">
            {en
              ? 'Write, build, and work through the details. Your models in one place, with Persian, equations, and diagrams that stay readable.'
              : 'بنویس، بساز، مسئله حل کن. مدل‌های دلخواهت در یک جا، با فارسی خوانا، فرمول‌های مرتب و نمودارهای واضح.'}
          </p>
        </div>
        {!hasApiKey ? (
          <div className="setup-panel flex flex-col gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <KeyRound size={20} className="mt-1 shrink-0 text-[var(--accent)]" />
              <div>
                <h2 className="text-sm font-semibold">
                  {en ? 'Bring your API key' : 'کلید API را وصل کن'}
                </h2>
                <p className="mt-1 text-xs leading-6 text-[var(--text-secondary)]">
                  {en
                    ? 'GapGPT or an OpenAI compatible provider.'
                    : 'گپ‌جی‌پی‌تی یا هر سرویس سازگار با OpenAI.'}
                </p>
              </div>
            </div>
            <button onClick={onOpenSettings} className="primary-button shrink-0">
              {en ? 'Set up connection' : 'تنظیم اتصال'}
              <Arrow size={16} />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <KeyRound size={15} className="text-[var(--accent)]" />
            <span>{en ? 'Configured endpoint' : 'سرور تنظیم‌شده'}</span>
            <bdi className="font-mono text-[11px]">{baseUrl.replace(/^https?:\/\//, '')}</bdi>
          </div>
        )}
        <div>
          <div className="mb-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{en ? 'Make it a starting point' : 'برای شروع یک ایده بردار'}</span>
            <span>{en ? 'Edit before sending' : 'قبل از ارسال ویرایش کن'}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {getQuickPrompts(language).map((item, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={item.title}
                  onClick={() => onSelectPrompt(item.prompt)}
                  className="prompt-option group flex items-start gap-3 rounded-xl p-3.5 text-start"
                >
                  <Icon
                    size={19}
                    className="mt-1 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium">{item.title}</span>
                    <p className="mt-1 text-xs leading-6 text-[var(--text-muted)]">
                      {item.subtitle}
                    </p>
                  </div>
                  <Arrow
                    size={15}
                    className="mt-1 text-[var(--text-muted)] opacity-0 group-hover:opacity-100"
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 border-t border-[var(--border-color)] pt-5 text-xs">
          <button
            onClick={onOpenDemo}
            className="inline-flex items-center gap-2 font-medium text-[var(--accent)]"
          >
            <Play size={14} />
            {en ? 'Explore a sample chat' : 'دیدن نمونهٔ گفت‌وگو'}
            <span className="text-[10px] font-normal text-[var(--text-muted)]">
              {en ? 'No API key needed' : 'بدون کلید API'}
            </span>
          </button>
          <button
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]"
          >
            <BookOpen size={14} />
            {en ? 'Quick guide' : 'راهنمای شروع'}
          </button>
          <button
            onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
            className="ms-auto inline-flex items-center gap-1.5 text-[var(--text-muted)]"
          >
            <GitBranch size={14} />
            GitHub
            <ExternalLink size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
