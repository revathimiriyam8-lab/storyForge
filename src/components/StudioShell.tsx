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
