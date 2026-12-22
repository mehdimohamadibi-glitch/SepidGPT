import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Translations } from '../i18n/translations';

import { useDialog } from '../hooks/useDialog';

interface DeleteChatModalProps {
  chatTitle: string | null;
  t: Translations;
  onCancel: () => void;
  onMoveToTrash: () => void;
  onDeleteForever: () => void;
}

export const DeleteChatModal: React.FC<DeleteChatModalProps> = ({
  chatTitle,
  t,
  onCancel,
  onMoveToTrash,
  onDeleteForever
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, Boolean(chatTitle), onCancel);
  useEffect(() => {
    setPermanentChecked(false);
  }, [chatTitle]);
  const [permanentChecked, setPermanentChecked] = useState(false);

  if (!chatTitle) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.deleteConfirmTitle}
        tabIndex={-1}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>{t.deleteConfirmTitle}</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <p className="leading-6 text-[var(--text-primary)]">{t.deleteConfirmDesc(chatTitle)}</p>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-red-400">
            <input
              type="checkbox"
              checked={permanentChecked}
              onChange={(e) => setPermanentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-red-500"
            />
            <span className="leading-5 font-medium">{t.deletePermanentQuestion}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            {t.cancel}
          </button>

          {!permanentChecked && (
            <button
              type="button"
              onClick={onMoveToTrash}
              className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.moveToTrashBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDeleteForever}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              permanentChecked
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.deletePermanentlyBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
