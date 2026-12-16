import { Story, StoryFolder, StudioBackup, UserProfile, WorldProject } from '../types/story';
import { createSeedDataForUser } from '../data/seedStories';

const DB_NAME = 'StoryForgeDB';
const DB_VERSION = 1;
const STORE_STORIES = 'stories';
const STORE_WORLDS = 'worlds';
const STORE_BACKUPS = 'backups';

const LS_USERS = 'storyforge_users_v1';
const LS_SESSION = 'storyforge_session_v1';
const LS_FOLDERS = 'storyforge_folders_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STORIES)) {
        const s = db.createObjectStore(STORE_STORIES, { keyPath: 'id' });
        s.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_WORLDS)) {
        const w = db.createObjectStore(STORE_WORLDS, { keyPath: 'id' });
        w.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
        const b = db.createObjectStore(STORE_BACKUPS, { keyPath: 'id' });
        b.createIndex('ownerId', 'ownerId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGetAllByOwner<T extends { ownerId: string }>(storeName: string, ownerId: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index('ownerId');
    const req = index.getAll(ownerId);
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, item: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(storeName: string, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Simple deterministic local hash for demo auth (explicitly disclosed as non-production)
export function hashDemoPassword(password: string): string {
  let hash = 5381;
  for (let i = 0; i < password.length; i++) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return `demo_${(hash >>> 0).toString(16)}`;
}

export function getRegisteredUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(LS_USERS);
    return raw ? (JSON.parse(raw) as UserProfile[]) : [];
  } catch {
    return [];
  }
}

function saveRegisteredUsers(users: UserProfile[]): void {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

export interface SessionRecord {
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export const DEFAULT_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function getActiveSessionRecord(): SessionRecord | null {
  try {
    const raw = localStorage.getItem(LS_SESSION);
    if (!raw) return null;
    if (!raw.startsWith('{')) {
      // Upgrade legacy bare userId string into timed session
      const now = Date.now();
      const upgraded: SessionRecord = {
        userId: raw,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + DEFAULT_SESSION_TTL_MS).toISOString(),
      };
      localStorage.setItem(LS_SESSION, JSON.stringify(upgraded));
      return upgraded;
    }
    const parsed = JSON.parse(raw) as SessionRecord;
    if (!parsed || !parsed.userId || !parsed.expiresAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getActiveSessionStatus():
  | { status: 'valid'; user: UserProfile; session: SessionRecord }
  | { status: 'expired' }
  | { status: 'none' } {
  const session = getActiveSessionRecord();
  if (!session) return { status: 'none' };

  const expiresMs = new Date(session.expiresAt).getTime();
  if (Number.isNaN(expiresMs) || Date.now() >= expiresMs) {
    localStorage.removeItem(LS_SESSION);
    return { status: 'expired' };
  }

  const users = getRegisteredUsers();
  const user = users.find((u) => u.id === session.userId);
  if (!user) {
    localStorage.removeItem(LS_SESSION);
    return { status: 'none' };
  }

  return { status: 'valid', user, session };
}

export function getActiveSessionUser(): UserProfile | null {
  const res = getActiveSessionStatus();
  return res.status === 'valid' ? res.user : null;
}

export function setActiveSessionUserId(
  userId: string | null,
  ttlMs: number = DEFAULT_SESSION_TTL_MS
): SessionRecord | null {
  if (userId) {
    const now = Date.now();
    const record: SessionRecord = {
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlMs).toISOString(),
    };
    localStorage.setItem(LS_SESSION, JSON.stringify(record));
    return record;
  } else {
    localStorage.removeItem(LS_SESSION);
    return null;
  }
}

export function extendActiveSession(ttlMs: number = DEFAULT_SESSION_TTL_MS): SessionRecord | null {
  const status = getActiveSessionStatus();
  if (status.status !== 'valid') return null;
  return setActiveSessionUserId(status.user.id, ttlMs);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function registerDemoUser(params: {
  name: string;
  email: string;
  password: string;
  penName?: string;
}): Promise<{ user?: UserProfile; error?: string }> {
  const cleanName = params.name.trim();
  if (cleanName.length < 2) {
    return { error: 'Enter your full name (at least 2 characters).' };
  }
  const email = params.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return { error: 'Enter a valid email address.' };
  }
  if (params.password.length < 4) {
    return { error: 'Demo passphrase must be at least 4 characters.' };
  }
  const users = getRegisteredUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'An account with this email already exists.' };
  }

  const newUser: UserProfile = {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    penName: params.penName?.trim() || cleanName,
    email,
    passwordHash: hashDemoPassword(params.password),
    bio: 'Interactive fiction author and worldbuilder.',
    preferredReaderTheme: 'midnight',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveRegisteredUsers(users);
  setActiveSessionUserId(newUser.id);
  await seedUserWorkspaceIfEmpty(newUser.id);
  return { user: newUser };
}

export async function loginDemoUser(email: string, password: string): Promise<{ user?: UserProfile; error?: string }> {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    return { error: 'Enter a valid email address.' };
  }
  if (!password) {
    return { error: 'Enter your demo passphrase.' };
  }
  const users = getRegisteredUsers();
  const found = users.find((u) => u.email === normalized);
  if (!found) {
    return { error: 'No local account found for that email.' };
  }
  if (found.passwordHash !== hashDemoPassword(password)) {
    return { error: 'Incorrect passphrase for this local account.' };
  }
  setActiveSessionUserId(found.id);
  await seedUserWorkspaceIfEmpty(found.id);
  return { user: found };
}

export async function enterInstantDemoAccount(): Promise<UserProfile> {
  const demoEmail = 'clara.vance@storyforge.demo';
  const users = getRegisteredUsers();
  let demoUser = users.find((u) => u.email === demoEmail);
  if (!demoUser) {
    demoUser = {
      id: 'user_demo_clara',
      name: 'Clara Vance',
      penName: 'C. E. Vance',
      email: demoEmail,
      passwordHash: hashDemoPassword('storyforge'),
      bio: 'Speculative & gothic interactive fiction writer crafting multi-ending chronicles.',
      preferredReaderTheme: 'midnight',
      createdAt: new Date().toISOString(),
    };
    users.push(demoUser);
    saveRegisteredUsers(users);
  }
  setActiveSessionUserId(demoUser.id);
  await seedUserWorkspaceIfEmpty(demoUser.id);
  return demoUser;
}

export function updateUserProfile(updated: UserProfile): void {
  const users = getRegisteredUsers();
  const idx = users.findIndex((u) => u.id === updated.id);
  if (idx >= 0) {
    users[idx] = updated;
    saveRegisteredUsers(users);
  }
}

export async function seedUserWorkspaceIfEmpty(ownerId: string): Promise<void> {
  const existingStories = await getStoriesForUser(ownerId);
  const existingWorlds = await getWorldsForUser(ownerId);
  if (existingStories.length === 0 && existingWorlds.length === 0) {
    const seed = createSeedDataForUser(ownerId);
    for (const w of seed.worlds) {
      await saveWorld(w);
    }
    for (const s of seed.stories) {
      await saveStory(s);
    }
    saveFoldersForUser(ownerId, seed.folders);
  }
}

export function getFoldersForUser(ownerId: string): StoryFolder[] {
  try {
    const raw = localStorage.getItem(`${LS_FOLDERS}_${ownerId}`);
    if (raw) return JSON.parse(raw) as StoryFolder[];
  } catch {
    // fallback
  }
  return [];
}

export function saveFoldersForUser(ownerId: string, folders: StoryFolder[]): void {
  localStorage.setItem(`${LS_FOLDERS}_${ownerId}`, JSON.stringify(folders));
}

export async function getStoriesForUser(ownerId: string): Promise<Story[]> {
  const list = await idbGetAllByOwner<Story>(STORE_STORIES, ownerId);
  return list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function saveStory(story: Story): Promise<void> {
  await idbPut(STORE_STORIES, story);
}

export async function deleteStory(storyId: string): Promise<void> {
  await idbDelete(STORE_STORIES, storyId);
}

export async function getWorldsForUser(ownerId: string): Promise<WorldProject[]> {
  const list = await idbGetAllByOwner<WorldProject>(STORE_WORLDS, ownerId);
  return list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function saveWorld(world: WorldProject): Promise<void> {
  await idbPut(STORE_WORLDS, world);
}

export async function deleteWorld(worldId: string): Promise<void> {
  await idbDelete(STORE_WORLDS, worldId);
}

export async function getBackupsForUser(ownerId: string): Promise<StudioBackup[]> {
  const list = await idbGetAllByOwner<StudioBackup>(STORE_BACKUPS, ownerId);
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveBackup(backup: StudioBackup): Promise<void> {
  await idbPut(STORE_BACKUPS, backup);
}

export async function deleteBackup(backupId: string): Promise<void> {
  await idbDelete(STORE_BACKUPS, backupId);
}

export async function restoreFromBackup(ownerId: string, backup: StudioBackup): Promise<void> {
  const currentStories = await getStoriesForUser(ownerId);
  const currentWorlds = await getWorldsForUser(ownerId);
  for (const s of currentStories) {
    await deleteStory(s.id);
  }
  for (const w of currentWorlds) {
    await deleteWorld(w.id);
  }
  for (const w of backup.worlds) {
    await saveWorld({ ...w, ownerId });
  }
  for (const s of backup.stories) {
    await saveStory({ ...s, ownerId });
  }
  saveFoldersForUser(ownerId, backup.folders || []);
}
