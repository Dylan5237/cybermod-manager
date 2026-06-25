import { JSONFilePreset } from 'lowdb/node';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';
import type { Game, Mod, ModFile, DownloadTask, Conflict, Settings } from '../renderer/types';

interface DatabaseSchema {
  games: Game[];
  mods: Mod[];
  modFiles: ModFile[];
  downloads: DownloadTask[];
  conflicts: Conflict[];
  settings: Settings;
}

const DEFAULT_SETTINGS: Settings = {
  theme: 'cyberpunk',
  language: 'zh-CN',
  autoScanOnStartup: true,
  defaultInstallMethod: 'copy',
  downloadDir: '',
};

let db: Awaited<ReturnType<typeof JSONFilePreset<DatabaseSchema>>> | null = null;

export function getDataDir(): string {
  const portableDir = getPortableDataDir();
  if (portableDir) return portableDir;
  return app.getPath('userData');
}

function getPortableDataDir(): string | null {
  try {
    const exeDir = path.dirname(app.getPath('exe'));
    const testFile = path.join(exeDir, '.portable');
    if (fs.existsSync(testFile)) return exeDir;

    // If exe is in a folder that looks portable, use it
    const portableMarker = path.join(exeDir, 'data');
    if (!fs.existsSync(portableMarker)) {
      try {
        fs.mkdirSync(portableMarker, { recursive: true });
        fs.rmdirSync(portableMarker);
        return path.join(exeDir, 'data');
      } catch {
        return null;
      }
    }
    return portableMarker;
  } catch {
    return null;
  }
}

export async function initDatabase(): Promise<void> {
  const dataDir = getDataDir();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'modmanager.json');

  db = await JSONFilePreset<DatabaseSchema>(dbPath, {
    games: [],
    mods: [],
    modFiles: [],
    downloads: [],
    conflicts: [],
    settings: DEFAULT_SETTINGS,
  });

  await db.read();
  if (!db.data) {
    db.data = {
      games: [],
      mods: [],
      modFiles: [],
      downloads: [],
      conflicts: [],
      settings: DEFAULT_SETTINGS,
    };
    await db.write();
  }
}

export function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

// Games
export function getGames(): Game[] {
  return getDb().data.games;
}

export function getActiveGame(): Game | undefined {
  return getDb().data.games.find((g) => g.isActive);
}

export function setActiveGame(id: string): void {
  const db = getDb();
  db.data.games = db.data.games.map((g) => ({ ...g, isActive: g.id === id }));
  db.write();
}

export function addGame(game: Game): void {
  const db = getDb();
  const exists = db.data.games.find((g) => g.installPath === game.installPath);
  if (!exists) {
    db.data.games.push(game);
    db.write();
  }
}

export function updateGame(game: Game): void {
  const db = getDb();
  const idx = db.data.games.findIndex((g) => g.id === game.id);
  if (idx >= 0) {
    db.data.games[idx] = game;
    db.write();
  }
}

// Mods
export function getMods(gameId?: string): Mod[] {
  const db = getDb();
  if (gameId) {
    return db.data.mods.filter((m) => m.gameId === gameId);
  }
  return db.data.mods;
}

export function getMod(id: string): Mod | undefined {
  return getDb().data.mods.find((m) => m.id === id);
}

export function addMod(mod: Mod): void {
  getDb().data.mods.push(mod);
  getDb().write();
}

export function updateMod(mod: Mod): void {
  const db = getDb();
  const idx = db.data.mods.findIndex((m) => m.id === mod.id);
  if (idx >= 0) {
    db.data.mods[idx] = mod;
    db.write();
  }
}

export function deleteMod(id: string): void {
  const db = getDb();
  db.data.mods = db.data.mods.filter((m) => m.id !== id);
  db.data.modFiles = db.data.modFiles.filter((f) => f.modId !== id);
  db.write();
}

// Mod Files
export function getModFiles(modId?: string): ModFile[] {
  const db = getDb();
  if (modId) {
    return db.data.modFiles.filter((f) => f.modId === modId);
  }
  return db.data.modFiles;
}

export function addModFiles(files: ModFile[]): void {
  getDb().data.modFiles.push(...files);
  getDb().write();
}

export function updateModFile(file: ModFile): void {
  const db = getDb();
  const idx = db.data.modFiles.findIndex((f) => f.id === file.id);
  if (idx >= 0) {
    db.data.modFiles[idx] = file;
    db.write();
  }
}

// Conflicts
export function getConflicts(gameId?: string): Conflict[] {
  const db = getDb();
  if (gameId) {
    const modIds = db.data.mods.filter((m) => m.gameId === gameId).map((m) => m.id);
    return db.data.conflicts.filter((c) => modIds.includes(c.modId1) || modIds.includes(c.modId2));
  }
  return db.data.conflicts;
}

export function addConflict(conflict: Conflict): void {
  getDb().data.conflicts.push(conflict);
  getDb().write();
}

export function clearConflicts(gameId: string): void {
  const db = getDb();
  const modIds = db.data.mods.filter((m) => m.gameId === gameId).map((m) => m.id);
  db.data.conflicts = db.data.conflicts.filter((c) => !modIds.includes(c.modId1) && !modIds.includes(c.modId2));
  db.write();
}

// Downloads
export function getDownloads(): DownloadTask[] {
  return getDb().data.downloads;
}

export function addDownload(task: DownloadTask): void {
  getDb().data.downloads.push(task);
  getDb().write();
}

export function updateDownload(task: DownloadTask): void {
  const db = getDb();
  const idx = db.data.downloads.findIndex((d) => d.id === task.id);
  if (idx >= 0) {
    db.data.downloads[idx] = task;
    db.write();
  }
}

// Settings
export function getSettings(): Settings {
  return getDb().data.settings;
}

export function updateSettings(settings: Partial<Settings>): void {
  const db = getDb();
  db.data.settings = { ...db.data.settings, ...settings };
  db.write();
}
