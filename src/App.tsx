import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Story,
  StoryFolder,
  StudioBackup,
  StudioModule,
  UserProfile,
  WorldProject,
} from './types/story';
import {
  deleteBackup,
  deleteStory,
  enterInstantDemoAccount,
  getActiveSessionStatus,
  getBackupsForUser,
  getFoldersForUser,
  getStoriesForUser,
  getWorldsForUser,
  restoreFromBackup,
  saveBackup,
  saveFoldersForUser,
  saveStory,
  saveWorld,
  setActiveSessionUserId,
} from './storage/db';
import { STORY_TEMPLATES } from './data/seedStories';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { StudioShell } from './components/StudioShell';
import { DashboardView } from './components/DashboardView';
import { StoryEditorView } from './components/StoryEditorView';
import { BranchingCanvasView } from './components/BranchingCanvasView';
import { WorldBuildingView } from './components/WorldBuildingView';
import { StoryPlayerView } from './components/StoryPlayerView';
import { ExportManagerView } from './components/ExportManagerView';

type AppRoute = 'landing' | 'auth' | 'studio';

const MODULE_HASHES: StudioModule[] = [
  'dashboard',
  'editor',
  'canvas',
  'world',
  'player',
  'export',
];

function parseHashLocation(hash: string):
  | { route: 'landing' }
  | { route: 'auth'; mode: 'login' | 'register' }
  | { route: 'studio'; module: StudioModule } {
  const clean = hash.trim();
  if (!clean || clean === '#' || clean === '#/') {
    return { route: 'landing' };
  }
  // Landing page in-page anchor links
  if (!clean.startsWith('#/')) {
    return { route: 'landing' };
  }
  const path = clean.slice(2).toLowerCase().split('?')[0];
  if (path === '' || path === 'home') {
    return { route: 'landing' };
  }
  if (path === 'login') {
    return { route: 'auth', mode: 'login' };
  }
  if (path === 'register') {
    return { route: 'auth', mode: 'register' };
  }
  if (path === 'studio') {
    return { route: 'studio', module: 'dashboard' };
  }
  if ((MODULE_HASHES as string[]).includes(path)) {
    return { route: 'studio', module: path as StudioModule };
  }
  return { route: 'landing' };
}

function setHashQuietly(targetHash: string) {
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
}

export default function App() {
  const initialSession = useMemo(() => getActiveSessionStatus(), []);
  const initialHash = useMemo(() => parseHashLocation(window.location.hash), []);

  const [user, setUser] = useState<UserProfile | null>(() =>
    initialSession.status === 'valid' ? initialSession.user : null
  );
  const [route, setRoute] = useState<AppRoute>(() => {
    if (initialSession.status === 'expired') return 'auth';
    if (initialSession.status === 'valid') {
      // Authenticated users on auth routes redirect straight to studio dashboard
      if (initialHash.route === 'auth') return 'studio';
      return initialHash.route === 'landing' && window.location.hash === ''
        ? 'studio'
        : initialHash.route;
    }
    // Unauthenticated users trying to open protected studio routes redirect to login
    if (initialHash.route === 'studio') return 'auth';
    return initialHash.route;
  });
  const [authMode, setAuthMode] = useState<'login' | 'register'>(() =>
    initialHash.route === 'auth' ? initialHash.mode : 'login'
  );
  const [authNotice, setAuthNotice] = useState<string | null>(() => {
    if (initialSession.status === 'expired') {
      return 'Your local studio session expired. Please sign in again to continue.';
    }
    if (initialSession.status !== 'valid' && initialHash.route === 'studio') {
      return 'Please sign in to access the StoryForge studio.';
    }
    return null;
  });
  const [postAuthModule, setPostAuthModule] = useState<StudioModule>(() =>
    initialHash.route === 'studio' ? initialHash.module : 'dashboard'
  );
  const [pendingTemplateId, setPendingTemplateId] = useState<string | undefined>(undefined);

