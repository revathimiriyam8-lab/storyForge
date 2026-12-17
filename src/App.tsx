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

  const [stories, setStories] = useState<Story[]>([]);
  const [worlds, setWorlds] = useState<WorldProject[]>([]);
  const [folders, setFolders] = useState<StoryFolder[]>([]);
  const [backups, setBackups] = useState<StudioBackup[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const [activeModule, setActiveModule] = useState<StudioModule>(() =>
    initialHash.route === 'studio' ? initialHash.module : 'dashboard'
  );
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeWorldId, setActiveWorldId] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  // Enforce initial URL hash alignment on mount
  useEffect(() => {
    if (route === 'auth') {
      setHashQuietly(authMode === 'register' ? '#/register' : '#/login');
    } else if (route === 'studio') {
      setHashQuietly(`#/${activeModule}`);
    }
  }, []);

  // Hashchange listener enforcing protected routes and auth redirects
  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseHashLocation(window.location.hash);
      const session = getActiveSessionStatus();
      const authedUser = session.status === 'valid' ? session.user : null;

      if (session.status === 'expired' && user) {
        setUser(null);
        setStories([]);
        setWorlds([]);
        setAuthMode('login');
        setAuthNotice('Your local studio session expired. Please sign in again to continue.');
        setRoute('auth');
        setHashQuietly('#/login');
        return;
      }

      if (parsed.route === 'studio') {
        if (!authedUser) {
          setPostAuthModule(parsed.module);
          setAuthMode('login');
          setAuthNotice('Please sign in to access the StoryForge studio.');
          setRoute('auth');
          setHashQuietly('#/login');
          return;
        }
        setUser(authedUser);
        setActiveModule(parsed.module);
        setRoute('studio');
      } else if (parsed.route === 'auth') {
        if (authedUser) {
          setUser(authedUser);
          setActiveModule('dashboard');
          setRoute('studio');
          setHashQuietly('#/dashboard');
          return;
        }
        setAuthMode(parsed.mode);
        setRoute('auth');
      } else {
        setRoute('landing');
      }
    };

    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [user]);

  // Periodic & window-focus session expiry monitor
  useEffect(() => {
    if (!user) return;
    const verifySession = () => {
      const status = getActiveSessionStatus();
      if (status.status !== 'valid') {
        setUser(null);
        setStories([]);
        setWorlds([]);
        setActiveStoryId(null);
        setAuthMode('login');
        setAuthNotice(
          status.status === 'expired'
            ? 'Your local studio session expired. Please sign in again to continue.'
            : 'Session ended. Please sign in again.'
        );
        setRoute('auth');
        setHashQuietly('#/login');
      }
    };

    const intervalId = window.setInterval(verifySession, 15000);
    window.addEventListener('focus', verifySession);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', verifySession);
    };
  }, [user]);

  const navigateModule = useCallback((mod: StudioModule) => {
    setActiveModule(mod);
    setHashQuietly(`#/${mod}`);
  }, []);

  const hydrateUserWorkspace = useCallback(
    async (loggedInUser: UserProfile, templateIdToClone?: string) => {
      setLoadingWorkspace(true);
      setStorageError(null);
      try {
        let loadedStories = await getStoriesForUser(loggedInUser.id);
        const loadedWorlds = await getWorldsForUser(loggedInUser.id);
        const loadedFolders = getFoldersForUser(loggedInUser.id);
        const loadedBackups = await getBackupsForUser(loggedInUser.id);

        if (templateIdToClone) {
          const tpl = STORY_TEMPLATES.find((t) => t.id === templateIdToClone);
          if (tpl) {
            const cloned = tpl.buildStory(loggedInUser.id, loadedWorlds[0]?.id);
            await saveStory(cloned);
            loadedStories = [cloned, ...loadedStories];
            setActiveStoryId(cloned.id);
            setSelectedNodeId(cloned.nodes[0]?.id || null);
            navigateModule('editor');
          }
        } else if (loadedStories[0]) {
          setActiveStoryId((prev) =>
            prev && loadedStories.some((s) => s.id === prev) ? prev : loadedStories[0].id
          );
          setSelectedNodeId((prev) => prev || loadedStories[0].nodes[0]?.id || null);
        }

        setStories(loadedStories);
        setWorlds(loadedWorlds);
        setFolders(loadedFolders);
        setBackups(loadedBackups);
        if (loadedWorlds[0]) {
          setActiveWorldId((prev) => prev || loadedWorlds[0].id);
        }
      } catch {
        setStorageError('Could not load workspace data from IndexedDB in this browser.');
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [navigateModule]
  );

  useEffect(() => {
    if (user && route === 'studio') {
      hydrateUserWorkspace(user, pendingTemplateId);
      if (pendingTemplateId) setPendingTemplateId(undefined);
    }
  }, [user, route, hydrateUserWorkspace, pendingTemplateId]);

  const activeStory = useMemo(() => {
    return stories.find((s) => s.id === activeStoryId) || stories[0] || null;
  }, [stories, activeStoryId]);

  const linkedWorld = useMemo(() => {
    if (!activeStory?.worldId) return worlds[0] || null;
    return worlds.find((w) => w.id === activeStory.worldId) || worlds[0] || null;
  }, [activeStory, worlds]);

  const handleOpenAuth = (mode: 'login' | 'register', tplId?: string) => {
    const session = getActiveSessionStatus();
    if (session.status === 'valid') {
      setUser(session.user);
      if (tplId) setPendingTemplateId(tplId);
      setRoute('studio');
      navigateModule('dashboard');
      return;
    }
    setAuthNotice(null);
    setAuthMode(mode);
    setPendingTemplateId(tplId);
    setRoute('auth');
    setHashQuietly(mode === 'register' ? '#/register' : '#/login');
  };

  const handleEnterDemo = async (tplId?: string) => {
    setPendingTemplateId(tplId);
    const demoUser = await enterInstantDemoAccount();
    setAuthNotice(null);
    setUser(demoUser);
    setRoute('studio');
    navigateModule(tplId ? 'editor' : 'dashboard');
  };

  const handleAuthenticated = (loggedUser: UserProfile) => {
    setAuthNotice(null);
    setUser(loggedUser);
    const targetMod = pendingTemplateId ? 'editor' : postAuthModule || 'dashboard';
    setPostAuthModule('dashboard');
    setRoute('studio');
    navigateModule(targetMod);
  };

  const handleLogout = () => {
    setActiveSessionUserId(null);
    setUser(null);
    setStories([]);
    setWorlds([]);
    setActiveStoryId(null);
    setAuthNotice(null);
    setActiveModule('dashboard');
    setRoute('landing');
    setHashQuietly('#/');
  };

  const handleUpdateStory = useCallback((updated: Story) => {
    const stamped: Story = { ...updated, updatedAt: new Date().toISOString() };
    setStories((prev) => prev.map((s) => (s.id === stamped.id ? stamped : s)));
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await saveStory(stamped);
        setStorageError(null);
        setLastSavedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
      } catch {
        setStorageError('Autosave failed — check browser storage quota.');
      }
    }, 350);
  }, []);

  const handleCreateStory = async (created: Story) => {
    try {
      await saveStory(created);
      setStorageError(null);
      setStories((prev) => [created, ...prev]);
      setActiveStoryId(created.id);
      setSelectedNodeId(created.nodes[0]?.id || null);
      navigateModule('editor');
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch {
      setStorageError('Could not save the new story to IndexedDB.');
    }
  };

  const handleDuplicateStory = async (source: Story) => {
    const now = new Date().toISOString();
    const copy: Story = {
      ...JSON.parse(JSON.stringify(source)),
      id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Copy)`,
      completedEndingIds: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveStory(copy);
    setStories((prev) => [copy, ...prev]);
    setActiveStoryId(copy.id);
  };

  const handleDeleteStory = async (storyId: string) => {
    await deleteStory(storyId);
    setStories((prev) => {
      const next = prev.filter((s) => s.id !== storyId);
      if (activeStoryId === storyId) {
        setActiveStoryId(next[0]?.id || null);
        setSelectedNodeId(next[0]?.nodes[0]?.id || null);
      }
      return next;
    });
  };

  const handleSaveFolders = (nextFolders: StoryFolder[]) => {
    if (!user) return;
    setFolders(nextFolders);
    saveFoldersForUser(user.id, nextFolders);
  };

  const handleSaveWorld = async (updatedWorld: WorldProject) => {
    setWorlds((prev) => prev.map((w) => (w.id === updatedWorld.id ? updatedWorld : w)));
    await saveWorld(updatedWorld);
    setLastSavedAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
  };

  const handleCreateWorld = async (newWorld: WorldProject) => {
    await saveWorld(newWorld);
    setWorlds((prev) => [newWorld, ...prev]);
    setActiveWorldId(newWorld.id);
  };

  const handleImportStory = async (importedStory: Story, importedWorld?: WorldProject) => {
    if (importedWorld) {
      await saveWorld(importedWorld);
      setWorlds((prev) => [importedWorld, ...prev]);
    }
    await saveStory(importedStory);
    setStories((prev) => [importedStory, ...prev]);
    setActiveStoryId(importedStory.id);
    setSelectedNodeId(importedStory.nodes[0]?.id || null);
  };

  const handleCreateBackup = async (label: string) => {
    if (!user) return;
    const backup: StudioBackup = {
      id: `backup_${Date.now()}`,
      ownerId: user.id,
      label,
      createdAt: new Date().toISOString(),
      storyCount: stories.length,
      worldCount: worlds.length,
      stories: JSON.parse(JSON.stringify(stories)),
      worlds: JSON.parse(JSON.stringify(worlds)),
      folders: JSON.parse(JSON.stringify(folders)),
    };
    await saveBackup(backup);
    setBackups((prev) => [backup, ...prev]);
  };

  const handleRestoreBackup = async (backup: StudioBackup) => {
    if (!user) return;
    await restoreFromBackup(user.id, backup);
    await hydrateUserWorkspace(user);
  };

  const handleDeleteBackup = async (backupId: string) => {
    await deleteBackup(backupId);
    setBackups((prev) => prev.filter((b) => b.id !== backupId));
  };

  // Protected Route Guards
  if (route === 'auth') {
    if (user) {
      return null;
    }
    return (
      <AuthView
        initialMode={authMode}
        notice={authNotice}
        onModeChange={(m) => setHashQuietly(m === 'register' ? '#/register' : '#/login')}
        onBack={() => {
          setAuthNotice(null);
          setRoute('landing');
          setHashQuietly('#/');
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (!user || route === 'landing') {
    return (
      <LandingPage
        onOpenAuth={handleOpenAuth}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  return (
    <StudioShell
      user={user}
      onUserUpdated={setUser}
      onLogout={handleLogout}
      activeModule={activeModule}
      onSelectModule={navigateModule}
      stories={stories}
      activeStory={activeStory}
      onSelectStory={(id) => {
        setActiveStoryId(id);
        const found = stories.find((s) => s.id === id);
        setSelectedNodeId(found?.nodes[0]?.id || null);
      }}
      lastSavedAt={lastSavedAt}
      storageError={storageError}
    >
      {loadingWorkspace ? (
        <div className="flex h-full items-center justify-center text-sm text-[#B8AEBF]">
          Loading your local StoryForge studio...
        </div>
      ) : activeModule === 'dashboard' ? (
        <DashboardView
          ownerId={user.id}
          stories={stories}
          worlds={worlds}
          folders={folders}
          onOpenStory={(storyId, mod) => {
            setActiveStoryId(storyId);
            const found = stories.find((s) => s.id === storyId);
            setSelectedNodeId(found?.nodes[0]?.id || null);
            navigateModule(mod);
          }}
          onCreateStory={handleCreateStory}
          onUpdateStory={handleUpdateStory}
          onDuplicateStory={handleDuplicateStory}
          onDeleteStory={handleDeleteStory}
          onSaveFolders={handleSaveFolders}
          onSelectWorld={(wId) => {
            setActiveWorldId(wId);
            navigateModule('world');
          }}
        />
      ) : activeModule === 'editor' && activeStory ? (
        <StoryEditorView
          story={activeStory}
          world={linkedWorld}
          folders={folders}
          selectedNodeId={selectedNodeId}
          onSelectNodeId={setSelectedNodeId}
          onUpdateStory={handleUpdateStory}
        />
      ) : activeModule === 'canvas' && activeStory ? (
        <BranchingCanvasView
          story={activeStory}
          selectedNodeId={selectedNodeId}
          onSelectNodeId={setSelectedNodeId}
          onUpdateStory={handleUpdateStory}
          onOpenInEditor={(nodeId) => {
            setSelectedNodeId(nodeId);
            navigateModule('editor');
          }}
        />
      ) : activeModule === 'world' ? (
        <WorldBuildingView
          ownerId={user.id}
          worlds={worlds}
          activeWorldId={activeWorldId}
          onSelectWorldId={setActiveWorldId}
          onSaveWorld={handleSaveWorld}
          onCreateWorld={handleCreateWorld}
          activeStory={activeStory}
          onLinkWorldToStory={(wId) => {
            if (activeStory) {
              handleUpdateStory({ ...activeStory, worldId: wId });
            }
          }}
        />
      ) : activeModule === 'player' && activeStory ? (
        <StoryPlayerView
          story={activeStory}
          world={linkedWorld}
          defaultTheme={user.preferredReaderTheme}
          onUpdateStory={handleUpdateStory}
          onExitToEditor={() => navigateModule('editor')}
        />
      ) : activeModule === 'export' ? (
        <ExportManagerView
          ownerId={user.id}
          activeStory={activeStory}
          stories={stories}
          worlds={worlds}
          folders={folders}
          backups={backups}
          onImportStory={handleImportStory}
          onDuplicateStory={handleDuplicateStory}
          onCreateBackup={handleCreateBackup}
          onRestoreBackup={handleRestoreBackup}
          onDeleteBackup={handleDeleteBackup}
        />
      ) : (
        <div className="p-10 text-center space-y-4">
          <p className="text-sm text-[#B8AEBF]">
            Select or create a story from your Story Library to open this module.
          </p>
          <button
            type="button"
            onClick={() => navigateModule('dashboard')}
            className="rounded-lg bg-[#C94A67] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D65A76] cursor-pointer"
          >
            Go to Story Library
          </button>
        </div>
      )}
    </StudioShell>
  );
}
