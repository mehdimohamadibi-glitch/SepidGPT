import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Archive,
  BookOpen,
  Check,
  Download,
  GitBranch,
  KeyRound,
  MessageSquare,
  Moon,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Wand2,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import { AppSettings, ChatSession } from '../types';
import { Translations } from '../i18n/translations';
import { GITHUB_REPO_URL, desktopBridge } from '../services/bridge';

interface SidebarProps {
  isOpen: boolean;
  chats: ChatSession[];
  activeChatId: string | null;
  settings: AppSettings;
  connectionOk: boolean | null;
  t: Translations;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onRequestDeleteChat: (chatId: string) => void;
  onRestoreChat: (chatId: string) => void;
  onDeleteForever: (chatId: string) => void;
  onEmptyTrash: () => void;
  onTogglePin: (chatId: string) => void;
  onRenameChat: (chatId: string, newTitle: string) => void;
  onExportChat: (chatId: string) => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onOpenSkills: () => void;
  onOpenBackup: () => void;
  onToggleTheme: () => void;
  onCloseMobile: () => void;
}

function getDateGroup(timestamp: number, t: Translations): string {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - 6 * 86400000;

  if (timestamp >= startOfToday) return t.today;
  if (timestamp >= startOfYesterday) return t.yesterday;
  if (timestamp >= startOfWeek) return t.last7Days;
  return t.older;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  chats,
  activeChatId,
  settings,
  connectionOk,
  t,
  onSelectChat,
  onNewChat,
  onRequestDeleteChat,
  onRestoreChat,
  onDeleteForever,
  onEmptyTrash,
  onTogglePin,
  onRenameChat,
  onExportChat,
  onOpenSettings,
  onOpenGuide,
  onOpenSkills,
  onOpenBackup,
  onToggleTheme,
  onCloseMobile
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [showTrash, setShowTrash] = useState(false);

  const activeChats = useMemo(() => chats.filter((c) => !c.deletedAt), [chats]);
  const trashedChats = useMemo(
    () =>
      chats
        .filter((c) => Boolean(c.deletedAt))
        .sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0)),
    [chats]
  );

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...activeChats].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [activeChats, search]);

  const grouped = useMemo(() => {
    const pinned = filteredChats.filter((c) => c.pinned);
    const others = filteredChats.filter((c) => !c.pinned);
    const groups: Array<{ label: string; items: ChatSession[] }> = [];

    if (pinned.length > 0) {
      groups.push({ label: t.pinned, items: pinned });
    }

    const buckets = new Map<string, ChatSession[]>();
    for (const chat of others) {
      const label = getDateGroup(chat.updatedAt, t);
      const list = buckets.get(label) || [];
      list.push(chat);
      buckets.set(label, list);
    }
    for (const [label, items] of buckets.entries()) {
      groups.push({ label, items });
    }
    return groups;
  }, [filteredChats, t]);

  if (!isOpen) return null;

  const hasApiKey = Boolean(settings.apiKey?.trim());
  const isNational = settings.endpointPreset === 'national';
  const activeSkillsCount = settings.activeSkillIds?.length || 0;

  return (
    <aside className="fixed inset-y-0 start-0 z-40 flex h-full w-[min(85vw,18rem)] shrink-0 flex-col border-e border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-2xl transition-all md:static md:z-auto md:w-72 md:shadow-none">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-3.5 pt-3 pb-1">
        {showTrash ? (
          <button
            type="button"
            onClick={() => setShowTrash(false)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>{t.backToChats}</span>
          </button>
        ) : (
          <span className="text-xs font-semibold text-[var(--text-muted)]">{t.chatHistory}</span>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {showTrash ? (
        /* Trash View */
        <>
          <div className="flex items-center justify-between px-3 pt-2 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <Trash2 className="h-4 w-4 text-red-400" />
              <span>{t.trashBin}</span>
              <span className="rounded bg-[var(--bg-hover)] px-1.5 py-0.5 text-[10px]">
                {trashedChats.length}
              </span>
            </div>
            {trashedChats.length > 0 && (
              <button
                type="button"
                onClick={onEmptyTrash}
                className="rounded-lg bg-red-500/15 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/25"
              >
                {t.emptyTrash}
              </button>
            )}
          </div>

          <div className="touch-scroll min-h-0 flex-1 overflow-y-auto px-2 py-1">
            {trashedChats.length === 0 ? (
              <div className="px-3 py-10 text-center text-xs text-[var(--text-muted)]">
                {t.trashEmpty}
              </div>
            ) : (
              <div className="space-y-1">
                {trashedChats.map((chat) => (
                  <div
                    key={chat.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-[var(--text-primary)]">
                        {chat.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        {chat.messages.length} msgs
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        title={t.restoreChat}
                        onClick={() => onRestoreChat(chat.id)}
                        className="rounded-lg p-1.5 text-emerald-500 hover:bg-emerald-500/15"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={t.deleteForever}
                        onClick={() => onDeleteForever(chat.id)}
                        className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Normal Active Chats View */
        <>
          {/* New Chat Button */}
          <div className="px-3 pt-2 pb-2">
            <button
              type="button"
              onClick={onNewChat}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] shadow-sm transition hover:border-[var(--accent)]/50 hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-[var(--accent)]" />
                <span>{t.newChat}</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+N</span>
            </button>
          </div>

          {/* Search */}
          <div className="px-3 pb-2">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs">
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchChats}
                className="w-full bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Chat List */}
          <div className="touch-scroll min-h-0 flex-1 overflow-y-auto px-2 py-1">
            {grouped.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
                {search ? t.noChatsFound : t.noChatsYet}
              </div>
            ) : (
              grouped.map((group) => (
                <div key={group.label} className="mb-3">
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    {group.label}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((chat) => {
                      const isActive = chat.id === activeChatId;
                      const isEditing = editingId === chat.id;

                      return (
                        <div
                          key={chat.id}
                          onClick={() => {
                            if (!isEditing) onSelectChat(chat.id);
                          }}
                          className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                            isActive
                              ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/60 hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            {chat.pinned ? (
                              <Pin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            )}

                            {isEditing ? (
                              <input
                                autoFocus
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    onRenameChat(chat.id, editTitle.trim() || chat.title);
                                    setEditingId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingId(null);
                                  }
                                }}
                                onBlur={() => {
                                  onRenameChat(chat.id, editTitle.trim() || chat.title);
                                  setEditingId(null);
                                }}
                                className="w-full rounded bg-[var(--bg-primary)] px-1.5 py-0.5 text-xs outline-none ring-1 ring-[var(--accent)]"
                              />
                            ) : (
                              <span
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  setEditingId(chat.id);
                                  setEditTitle(chat.title);
                                }}
                                className="truncate"
                              >
                                {chat.title}
                              </span>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition md:opacity-0 md:group-hover:opacity-100">
                              <button
                                type="button"
                                title={chat.pinned ? t.unpinChat : t.pinChat}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTogglePin(chat.id);
                                }}
                                className="rounded p-1 hover:bg-[var(--bg-primary)]"
                              >
                                <Pin
                                  className={`h-3 w-3 ${chat.pinned ? 'text-[var(--accent)]' : ''}`}
                                />
                              </button>
                              <button
                                type="button"
                                title={t.exportMarkdown}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onExportChat(chat.id);
                                }}
                                className="rounded p-1 hover:bg-[var(--bg-primary)]"
                              >
                                <Download className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                title={t.deleteChat}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRequestDeleteChat(chat.id);
                                }}
                                className="rounded p-1 text-red-400 hover:bg-red-500/15"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Bottom Trash, Skills, Status & Settings */}
      <div className="space-y-2 border-t border-[var(--border-color)] p-3">
        <button
          type="button"
          onClick={onOpenBackup}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <Archive size={16} />
          <span>
            {settings.language === 'fa' ? 'پشتیبان‌گیری و بازیابی' : 'Backup and restore'}
          </span>
        </button>
        {/* Trash Bin toggle */}
        <button
          type="button"
          onClick={() => setShowTrash((v) => !v)}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
            showTrash
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent)]/50'
          }`}
        >
          <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <Trash2 className="h-4 w-4 text-red-400" />
            <span>{t.trashBin}</span>
          </span>
          <span className="rounded-md bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
            {trashedChats.length}
          </span>
        </button>

        {/* Skills quick entry */}
        <button
          type="button"
          onClick={onOpenSkills}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs transition hover:border-[var(--accent)]/50"
        >
          <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <Wand2 className="h-4 w-4 text-[var(--accent)]" />
            <span>{t.manageSkills}</span>
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
              activeSkillsCount > 0
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
            }`}
          >
            {activeSkillsCount > 0 ? activeSkillsCount : '0'}
          </span>
        </button>

        {/* Emergency / API Status Card */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs transition hover:border-[var(--accent)]/50"
        >
          <div className="flex min-w-0 items-center gap-2">
            {!hasApiKey ? (
              <KeyRound className="h-4 w-4 shrink-0 text-amber-500" />
            ) : connectionOk === false ? (
              <WifiOff className="h-4 w-4 shrink-0 text-red-400" />
            ) : connectionOk === true ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : (
              <Wifi className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            )}
            <div className="min-w-0 text-start">
              <div className="truncate font-medium text-[var(--text-primary)]">
                {!hasApiKey
                  ? t.apiNotConfigured
                  : isNational
                    ? t.nationalModeActive
                    : t.cdnCustomMode}
              </div>
              <div className="truncate font-mono text-[10px] text-[var(--text-muted)]" dir="ltr">
                {settings.baseUrl.replace(/^https?:\/\//, '')}
              </div>
            </div>
          </div>
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${hasApiKey ? 'text-emerald-500' : 'text-[var(--text-muted)]'}`}
          />
        </button>

        {/* Actions Row */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
          >
            <Settings className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="truncate">{t.settingsAndApiKey}</span>
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            title={t.usageGuideBtn}
            className="flex items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => desktopBridge.openExternal(GITHUB_REPO_URL)}
            title="GitHub"
            className="flex items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
          >
            <GitBranch className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title={settings.theme === 'dark' ? t.lightMode : t.darkMode}
            className="flex items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
