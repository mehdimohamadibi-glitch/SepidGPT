import { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { checkForUpdate, currentVersion, type AppUpdate } from '../services/updates';
import type { Language } from '../types';

export function UpdateNotice({ language }: { language: Language }) {
  const en = language === 'en';
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const checking = useRef(false);
  const installing = useRef(false);
  const manualRequested = useRef(false);
  const currentUpdate = useRef<AppUpdate | null>(null);
  const check = async (manual = false) => {
    if (installing.current) return;
    if (manual) {
      manualRequested.current = true;
      setVisible(true);
      setMessage(en ? 'Checking for updates…' : 'در حال بررسی به‌روزرسانی…');
    }
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    try {
      const next = await checkForUpdate();
      await currentUpdate.current?.dispose?.().catch(() => {});
      currentUpdate.current = next;
      setUpdate(next);
      if (next || manualRequested.current) {
        setVisible(true);
        setMessage(next ? '' : en ? 'You have the latest version.' : 'آخرین نسخه را دارید.');
      }
    } catch {
      if (manualRequested.current) {
        setVisible(true);
        setMessage(
          en
            ? 'Cannot reach the update server. Check your connection and try again.'
            : 'سرور به‌روزرسانی در دسترس نیست. اتصال را بررسی کنید و دوباره تلاش کنید.'
        );
      }
    } finally {
      checking.current = false;
      manualRequested.current = false;
      setBusy(false);
    }
  };
  const checkRef = useRef(check);
  checkRef.current = check;
  useEffect(() => {
    const timer = setTimeout(() => void checkRef.current(), 10000);
    const manual = () => void checkRef.current(true);
    const online = () => void checkRef.current();
    const interval = setInterval(() => void checkRef.current(), 6 * 60 * 60 * 1000);
    window.addEventListener('sepid-check-update', manual);
    window.addEventListener('online', online);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener('sepid-check-update', manual);
      window.removeEventListener('online', online);
      void currentUpdate.current?.dispose?.().catch(() => {});
    };
  }, []);
  if (!visible) return null;
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-xs leading-6"
    >
      <Download size={16} className="text-[var(--accent)]" />
      <span>
        {update
          ? en
            ? `Version ${update.version} is available (installed: ${currentVersion}).`
            : `نسخهٔ ${update.version} آماده است؛ نسخهٔ فعلی: ${currentVersion}.`
          : message}
      </span>
      {update && (
        <button
          disabled={busy}
          className="primary-button !py-1.5"
          onClick={async () => {
            installing.current = true;
            setBusy(true);
            setMessage('');
            try {
              await update.install(setProgress);
              setMessage(
                en
                  ? 'Follow the system installation prompt.'
                  : 'نصب را در پنجرهٔ سیستم‌عامل تأیید کنید.'
              );
            } catch {
              setMessage(
                en
                  ? 'Update could not complete. On Android, allow this app to install updates in system settings, then retry.'
                  : 'به‌روزرسانی کامل نشد. در اندروید، اجازهٔ نصب از این برنامه را در تنظیمات سیستم فعال کنید و دوباره تلاش کنید.'
              );
            } finally {
              installing.current = false;
              setBusy(false);
              setProgress(null);
            }
          }}
        >
          {busy
            ? progress === null
              ? en
                ? 'Preparing…'
                : 'در حال آماده‌سازی…'
              : `${progress}%`
            : en
              ? 'Download and install'
              : 'دانلود و نصب'}
        </button>
      )}
      {message && update && <span>{message}</span>}
      {!busy && (
        <button
          className="icon-button !min-h-8 !min-w-8"
          title={en ? 'Check again' : 'بررسی دوباره'}
          onClick={() => void check(true)}
        >
          <RefreshCw size={14} />
        </button>
      )}
      <button
        disabled={busy}
        onClick={() => setVisible(false)}
        className="icon-button !min-h-8 !min-w-8"
        aria-label={en ? 'Dismiss' : 'بستن'}
      >
        <X size={16} />
      </button>
    </section>
  );
}
