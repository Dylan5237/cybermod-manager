import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  // Database
  initDatabase: () => Promise<void>;

  // Games
  scanGames: () => Promise<{ games: any[]; errors: string[] }>;
  addManualGame: (installPath: string) => Promise<any | null>;
  listGames: () => Promise<any[]>;
  getActiveGame: () => Promise<any | undefined>;
  setActiveGame: (id: string) => Promise<any | undefined>;

  // Mods
  listMods: (gameId?: string) => Promise<any[]>;
  installMod: (archivePath: string, modName: string, options?: any) => Promise<any>;
  installModFromFile: () => Promise<any>;
  toggleMod: (modId: string, enabled: boolean) => Promise<boolean>;
  uninstallMod: (modId: string) => Promise<boolean>;
  scanExistingMods: () => Promise<{ count: number; errors: string[] }>;

  // Conflicts
  scanConflicts: (gameId: string) => Promise<any[]>;
  listConflicts: (gameId?: string) => Promise<any[]>;

  // Downloads
  listDownloads: () => Promise<any[]>;
  addDownload: (url: string, filename?: string) => Promise<any>;
  startDownload: (taskId: string) => Promise<void>;

  // Localization
  applyLocalization: () => Promise<{ success: boolean; message: string }>;

  // Nexus
  getNexusTrending: () => Promise<any[]>;
  getNexusUpdated: (period: '1d' | '1w' | '1m') => Promise<any[]>;
  searchNexusMods: (query: string) => Promise<any[]>;
  translateNexusMods: (mods: any[]) => Promise<any[]>;

  // Settings
  getSettings: () => Promise<any>;
  updateSettings: (settings: any) => Promise<any>;

  // Dialogs
  selectGameDir: () => Promise<string | null>;
  basename: (filePath: string) => Promise<string>;

  // Window
  closeWindow: () => void;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
}

const api: ElectronAPI = {
  initDatabase: () => ipcRenderer.invoke('db:init'),

  scanGames: () => ipcRenderer.invoke('game:scan'),
  addManualGame: (installPath) => ipcRenderer.invoke('game:addManual', installPath),
  listGames: () => ipcRenderer.invoke('game:list'),
  getActiveGame: () => ipcRenderer.invoke('game:active'),
  setActiveGame: (id) => ipcRenderer.invoke('game:setActive', id),

  listMods: (gameId) => ipcRenderer.invoke('mod:list', gameId),
  installMod: (archivePath, modName, options) => ipcRenderer.invoke('mod:install', archivePath, modName, options),
  installModFromFile: () => ipcRenderer.invoke('mod:installFromFile'),
  toggleMod: (modId, enabled) => ipcRenderer.invoke('mod:toggle', modId, enabled),
  uninstallMod: (modId) => ipcRenderer.invoke('mod:uninstall', modId),
  scanExistingMods: () => ipcRenderer.invoke('mod:scanExisting'),

  scanConflicts: (gameId) => ipcRenderer.invoke('conflict:scan', gameId),
  listConflicts: (gameId) => ipcRenderer.invoke('conflict:list', gameId),

  listDownloads: () => ipcRenderer.invoke('download:list'),
  addDownload: (url, filename) => ipcRenderer.invoke('download:add', url, filename),
  startDownload: (taskId) => ipcRenderer.invoke('download:start', taskId),

  applyLocalization: () => ipcRenderer.invoke('localization:apply'),

  getNexusTrending: () => ipcRenderer.invoke('nexus:trending'),
  getNexusUpdated: (period: '1d' | '1w' | '1m') => ipcRenderer.invoke('nexus:updated', period),
  searchNexusMods: (query: string) => ipcRenderer.invoke('nexus:search', query),
  translateNexusMods: (mods: any[]) => ipcRenderer.invoke('nexus:translate', mods),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (settings) => ipcRenderer.invoke('settings:update', settings),

  selectGameDir: () => ipcRenderer.invoke('dialog:selectGameDir'),
  basename: (filePath) => ipcRenderer.invoke('path:basename', filePath),

  closeWindow: () => ipcRenderer.send('window:close'),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
};

contextBridge.exposeInMainWorld('electronAPI', api);

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
