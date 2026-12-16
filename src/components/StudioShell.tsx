import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  GitBranch,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Settings,
  X,
} from 'lucide-react';
import { Story, StudioModule, UserProfile } from '../types/story';
import {
  extendActiveSession,
  getActiveSessionRecord,
  updateUserProfile,
} from '../storage/db';

interface StudioShellProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  activeModule: StudioModule;
  onSelectModule: (mod: StudioModule) => void;
  stories: Story[];
  activeStory: Story | null;
  onSelectStory: (storyId: string) => void;
  lastSavedAt: string | null;
  storageError?: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: StudioModule; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Story Library', icon: LayoutDashboard },
  { id: 'editor', label: 'Story Editor', icon: BookOpen },
  { id: 'canvas', label: 'Branching Canvas', icon: GitBranch },
  { id: 'world', label: 'World-Building', icon: Globe },
  { id: 'player', label: 'Story Player', icon: Play },
  { id: 'export', label: 'Export & Backups', icon: Download },
];

export const StudioShell: React.FC<StudioShellProps> = ({
  user,
  onUserUpdated,
  onLogout,
  activeModule,
  onSelectModule,
  stories,
  activeStory,
  onSelectStory,
  lastSavedAt,
  storageError,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [editName, setEditName] = useState(user.name);
  const [editPenName, setEditPenName] = useState(user.penName);
  const [editBio, setEditBio] = useState(user.bio);
  const [editTheme, setEditTheme] = useState<'midnight' | 'cream'>(user.preferredReaderTheme);
  const [profileError, setProfileError] = useState('');
  const [sessionExpiresLabel, setSessionExpiresLabel] = useState<string>('');

  const refreshSessionLabel = () => {
    const rec = getActiveSessionRecord();
    if (!rec) {
      setSessionExpiresLabel('Inactive');
      return;
    }
    const diffMin = Math.max(
      1,
      Math.round((new Date(rec.expiresAt).getTime() - Date.now()) / 60000)
    );
    setSessionExpiresLabel(
      `${new Date(rec.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (~${diffMin} min remaining)`
    );
  };

  const openProfile = () => {
    setEditName(user.name);
    setEditPenName(user.penName);
    setEditBio(user.bio);
    setEditTheme(user.preferredReaderTheme);
    setProfileError('');
    refreshSessionLabel();
    setProfileOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }
    const updated: UserProfile = {
      ...user,
      name: editName.trim(),
      penName: editPenName.trim() || editName.trim(),
      bio: editBio.trim(),
      preferredReaderTheme: editTheme,
    };
    updateUserProfile(updated);
    onUserUpdated(updated);
    setProfileOpen(false);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeModule)?.label || 'Studio';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#120E1A] border-r border-[#2C233E]">
      <div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2C233E]">
          <button
            type="button"
            onClick={() => onSelectModule('dashboard')}
            className="font-display text-lg font-semibold tracking-tight text-[#F3ECE1] whitespace-nowrap cursor-pointer"
          >
            StoryForge
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded p-1 text-[#B8AEBF] hover:text-[#F3ECE1]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3.5 border-b border-[#251D36]">
          <label htmlFor="active-story-select" className="block text-xs text-[#9E92A8] mb-1.5">
            Active Story
          </label>
          <select
            id="active-story-select"
            value={activeStory?.id || ''}
            onChange={(e) => onSelectStory(e.target.value)}
            className="w-full rounded-lg border border-[#352A4B] bg-[#1A1426] px-2.5 py-2 text-xs font-medium text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none truncate"
          >
            {stories.length === 0 ? (
              <option value="">No stories yet</option>
            ) : (
              stories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Studio modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const disabled = !activeStory && (item.id === 'editor' || item.id === 'canvas' || item.id === 'player');
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onSelectModule(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#3B204A] text-[#F3ECE1] border border-[#6E3B6E]'
                    : disabled
                    ? 'text-[#5E5369] cursor-not-allowed'
                    : 'text-[#B8AEBF] hover:bg-[#1D162B] hover:text-[#F3ECE1]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E88A9E]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#2C233E] p-3 space-y-1">
        <button
          type="button"
          onClick={openProfile}
          className="w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:bg-[#1D162B] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#F3ECE1] truncate">{user.name}</div>
            <div className="text-xs text-[#9E92A8] truncate">{user.penName}</div>
          </div>
          <Settings className="w-4 h-4 text-[#9E92A8] shrink-0" />
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#C4BACD] hover:bg-[#281624] hover:text-[#F5C2CE] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#0E0B14] text-[#F3ECE1]">
      <aside className="hidden lg:block w-[248px] shrink-0 no-print">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-[260px] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="flex items-center justify-between gap-6 border-b border-[#2C233E] bg-[#120E1A] px-5 py-3 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-[#B8AEBF] hover:bg-[#1E172C] hover:text-[#F3ECE1]"
              aria-label="Open studio navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#9E92A8] truncate">
              <span className="text-[#F3ECE1] font-medium whitespace-nowrap">StoryForge</span>
              <span aria-hidden="true">/</span>
              {activeStory && (
                <>
                  <span className="truncate max-w-[200px] text-[#C4BACD]">{activeStory.title}</span>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span className="text-[#E07A91] font-medium whitespace-nowrap">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {lastSavedAt && (
              <span className="hidden sm:inline text-xs text-[#9E92A8] font-mono-tabular whitespace-nowrap">
                Saved {lastSavedAt}
              </span>
            )}
            {activeStory && activeModule !== 'player' && (
              <button
                type="button"
                onClick={() => onSelectModule('player')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C94A67] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D65A76] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Play Story
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto min-h-0">
          {storageError && (
            <div className="mx-6 mt-4 rounded-lg border border-[#9E3D56] bg-[#301622] px-4 py-2.5 text-xs text-[#F5C2CE] no-print">
              {storageError}
            </div>
          )}
          {children}
        </main>
      </div>

      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Author Profile Settings"
        >
          <div className="w-full max-w-md rounded-xl border border-[#3B2E52] bg-[#161120] p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-semibold text-[#F3ECE1]">
                Author Profile Settings
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-lg p-1 text-[#B8AEBF] hover:bg-[#241C34] hover:text-[#F3ECE1] cursor-pointer"
                aria-label="Close profile settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setProfileError('');
                  }}
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Pen Name</label>
                <input
                  type="text"
                  value={editPenName}
                  onChange={(e) => setEditPenName(e.target.value)}
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1">Author Bio</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3 py-2 text-sm text-[#F3ECE1] focus:border-[#D65A76] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                  Default Reader Mode Theme
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditTheme('midnight')}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      editTheme === 'midnight'
                        ? 'border-[#D65A76] bg-[#2D1D3B] text-[#F3ECE1]'
                        : 'border-[#352A4B] bg-[#0E0B14] text-[#B8AEBF]'
                    }`}
                  >
                    Midnight Plum
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTheme('cream')}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      editTheme === 'cream'
                        ? 'border-[#D65A76] bg-[#F5EFE6] text-[#1B1424]'
                        : 'border-[#352A4B] bg-[#0E0B14] text-[#B8AEBF]'
                    }`}
                  >
                    Muted Cream Paper
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-[#352A4B] bg-[#110D19] p-3 text-xs text-[#9E92A8] space-y-2">
                <div>
                  Signed in locally as <span className="text-[#F3ECE1]">{user.email}</span>.
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#241C34]">
                  <span>Session expires: {sessionExpiresLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      extendActiveSession();
                      refreshSessionLabel();
                    }}
                    className="text-[#E07A91] hover:underline font-medium whitespace-nowrap cursor-pointer"
                  >
                    Extend +2h
                  </button>
                </div>
              </div>

              {profileError && (
                <div className="rounded-lg border border-[#9E3D56] bg-[#301622] px-3 py-2 text-xs text-[#F5C2CE]">
                  {profileError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-lg border border-[#3B2E52] px-4 py-2 text-xs font-medium text-[#F3ECE1] hover:bg-[#241C34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
