import { useRef, useState } from 'react';
import { Archive, Download, Upload, X, CheckCircle2 } from 'lucide-react';
import type { ChatSession, Language } from '../types';
import { createBackup, MAX_BACKUP_BYTES, mergeChats, parseBackup } from '../services/backup';
import { desktopBridge } from '../services/bridge';
import { useDialog } from '../hooks/useDialog';

export function BackupModal({
  chats,
  language,
  restoreDisabled = false,
  onImport,
  onClose
}: {
  chats: ChatSession[];
  language: Language;
  restoreDisabled?: boolean;
  onImport: (chats: ChatSession[]) => Promise<void>;
  onClose: () => void;
}) {
  const en = language === 'en';
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<ChatSession[] | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useDialog(ref, true, onClose);
  const added = incoming?.filter((c) => !chats.some((local) => local.id === c.id)).length || 0;
  const read = async (file?: File) => {
    if (!file) return;
    setError('');
    setNotice('');
    setIncoming(null);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('size');
      setIncoming(parseBackup(await file.text()));
    } catch {
      setError(
        en
          ? 'Choose a valid SepidGPT JSON backup under 50 MB.'
          : 'یک فایل پشتیبان JSON معتبر سپید با حجم کمتر از ۵۰ مگابایت انتخاب کنید.'
      );
    }
  };
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        tabIndex={-1}
        className="w-full max-w-lg space-y-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="backup-title" className="flex items-center gap-2 text-lg font-bold">
            <Archive className="h-5 w-5 text-[var(--accent)]" />
            {en ? 'Your conversations, with you' : 'گفت‌وگوهایت، همراهت'}
          </h2>
          <button onClick={onClose} aria-label={en ? 'Close' : 'بستن'} className="icon-button">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm leading-7 text-[var(--text-secondary)]">
          {en
            ? 'Save a portable copy of your conversations and attachments. Connection settings and API keys are excluded. Keep the file private.'
            : 'از چت‌ها و پیوست‌ها یک نسخهٔ قابل انتقال بگیر. تنظیمات اتصال و کلید API در خروجی قرار نمی‌گیرند. فایل چت‌ها را خصوصی نگه دار.'}
        </p>
        <button
          disabled={busy || !chats.length}
          className="backup-action"
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              const result = await desktopBridge.exportFile(
                createBackup(chats),
                `sepidgpt-backup-${new Date().toISOString().slice(0, 10)}.json`,
                [{ name: 'JSON', extensions: ['json'] }]
              );
              if (!result.ok && !result.canceled) throw new Error();
            } catch {
              setError(
                en ? 'Export failed. Try again.' : 'دریافت پشتیبان انجام نشد. دوباره تلاش کنید.'
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <Download size={20} />
          <span>
            {en ? 'Download backup' : 'دریافت نسخهٔ پشتیبان'}
            <small>
              {en
                ? `${chats.length} conversations, including trash`
                : `${chats.length.toLocaleString('fa')} گفت‌وگو، شامل سطل آشغال`}
            </small>
          </span>
        </button>
        <button
          disabled={busy || restoreDisabled}
          className="backup-action"
          onClick={() => input.current?.click()}
        >
          <Upload size={20} />
          <span>
            {en ? 'Restore from a file' : 'بازیابی از فایل'}
            <small>
              {en ? 'Existing conversations are preserved' : 'گفت‌وگوهای فعلی حفظ می‌شوند'}
            </small>
          </span>
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {incoming && (
          <div className="space-y-3 rounded-xl bg-[var(--bg-secondary)] p-4 text-sm">
            <p>
              {en
                ? `${added} new conversations. ${incoming.length - added} duplicates will be skipped.`
                : `${added.toLocaleString('fa')} گفت‌وگوی جدید اضافه می‌شود؛ ${(incoming.length - added).toLocaleString('fa')} مورد تکراری رد می‌شود.`}
            </p>
            <button
              disabled={busy || restoreDisabled || !added}
              className="primary-button"
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  await onImport(mergeChats(chats, incoming));
                  setIncoming(null);
                  setNotice(en ? 'Conversations restored.' : 'گفت‌وگوها بازیابی شدند.');
                } catch {
                  setError(
                    en
                      ? 'Could not save. Free some device storage and retry.'
                      : 'ذخیره نشد. فضای دستگاه را آزاد کنید و دوباره تلاش کنید.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {en ? 'Add conversations' : 'افزودن گفت‌وگوها'}
            </button>
          </div>
        )}
        {notice && (
          <p role="status" className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle2 size={18} />
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
