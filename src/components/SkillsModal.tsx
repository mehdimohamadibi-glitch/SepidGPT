import React, { useRef, useState } from 'react';
import { Check, Pencil, Plus, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { Language, SkillItem } from '../types';
import { Translations } from '../i18n/translations';

import { useDialog } from '../hooks/useDialog';

interface SkillsModalProps {
  isOpen: boolean;
  skills: SkillItem[];
  activeSkillIds: string[];
  language: Language;
  t: Translations;
  onClose: () => void;
  onSaveSkills: (skills: SkillItem[], activeIds: string[]) => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({
  isOpen,
  skills,
  activeSkillIds,
  language,
  t,
  onClose,
  onSaveSkills
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);
  const [draftSkills, setDraftSkills] = useState<SkillItem[]>(skills);
  const [draftActiveIds, setDraftActiveIds] = useState<string[]>(activeSkillIds);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [prompt, setPrompt] = useState('');

  if (!isOpen) return null;

  const toggleActive = (id: string) => {
    setDraftActiveIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrompt('');
  };

  const startEdit = (skill: SkillItem) => {
    setEditingId(skill.id);
    setName(language === 'en' && skill.nameEn ? skill.nameEn : skill.name);
    setDescription(
      language === 'en' && skill.descriptionEn ? skill.descriptionEn : skill.description
    );
    setPrompt(skill.prompt);
  };

  const handleAddOrUpdate = () => {
    const trimmedName = name.trim();
    const trimmedPrompt = prompt.trim();
    if (!trimmedName || !trimmedPrompt) return;

    if (editingId) {
      setDraftSkills((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                name: trimmedName,
                nameEn: language === 'en' ? trimmedName : s.nameEn,
                description: description.trim(),
                descriptionEn: language === 'en' ? description.trim() : s.descriptionEn,
                prompt: trimmedPrompt
              }
            : s
        )
      );
      resetForm();
      return;
    }

    const newId = `skill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newSkill: SkillItem = {
      id: newId,
      name: trimmedName,
      description: description.trim(),
      prompt: trimmedPrompt,
      builtIn: false
    };
    setDraftSkills((prev) => [newSkill, ...prev]);
    setDraftActiveIds((prev) => [...prev, newId]);
    resetForm();
  };

  const handleDelete = (id: string) => {
    setDraftSkills((prev) => prev.filter((s) => s.id !== id));
    setDraftActiveIds((prev) => prev.filter((x) => x !== id));
    if (editingId === id) resetForm();
  };

  const handleDone = () => {
    onSaveSkills(draftSkills, draftActiveIds);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-sm animate-fade-in sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={language === 'fa' ? 'مدیریت اسکیل‌ها' : 'Skills'}
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-color)] px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{t.skillsTitle}</h2>
              <p className="text-xs text-[var(--text-muted)]">{t.skillsSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="touch-scroll min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <div className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>{t.skillsHint}</span>
            </div>
          </div>

          {/* Add / Edit Skill Form */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--text-primary)]">
                {editingId ? t.editSkill : t.createNewSkill}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {t.cancel}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.skillNameLabel}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.skillNamePlaceholder}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.skillDescLabel}
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.skillDescPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                {t.skillPromptLabel}
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                dir="auto"
                placeholder={t.skillPromptPlaceholder}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-3 text-xs leading-6 outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!name.trim() || !prompt.trim()}
                onClick={handleAddOrUpdate}
                className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{editingId ? t.updateSkill : t.saveSkill}</span>
              </button>
            </div>
          </div>

          {/* Skills List */}
          <div className="space-y-2.5">
            {draftSkills.map((skill) => {
              const isActive = draftActiveIds.includes(skill.id);
              const displayName = language === 'en' && skill.nameEn ? skill.nameEn : skill.name;
              const displayDesc =
                language === 'en' && skill.descriptionEn ? skill.descriptionEn : skill.description;

              return (
                <div
                  key={skill.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(skill.id)}
                      className="flex flex-1 items-start gap-3 text-start"
                    >
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border-color)] bg-[var(--bg-primary)]'
                        }`}
                      >
                        {isActive && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            {displayName}
                          </span>
                          {skill.builtIn && (
                            <span className="rounded bg-[var(--bg-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {t.builtInLabel}
                            </span>
                          )}
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-[var(--bg-primary)] text-[var(--text-muted)]'
                            }`}
                          >
                            {isActive ? t.activeLabel : t.inactiveLabel}
                          </span>
                        </div>
                        {displayDesc && (
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {displayDesc}
                          </div>
                        )}
                        <div
                          className="rounded-lg bg-[var(--bg-primary)]/70 p-2 font-sans text-[11px] leading-5 text-[var(--text-muted)]"
                          dir="auto"
                        >
                          {skill.prompt}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(skill)}
                        title={t.editSkill}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(skill.id)}
                        title={t.deleteSkill}
                        className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)]"
          >
            {t.saveSettings}
          </button>
        </div>
      </div>
    </div>
  );
};
