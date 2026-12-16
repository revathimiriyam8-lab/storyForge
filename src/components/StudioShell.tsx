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
