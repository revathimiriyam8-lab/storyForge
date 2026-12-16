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
