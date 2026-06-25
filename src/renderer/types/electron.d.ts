export interface ElectronAPI {
  initDatabase: () => Promise<void>;
  scanGames: () => Promise<{ games: any[]; errors: string[] }>;
  addManualGame: (installPath: string) => Promise<any | null>;
  listGames: () => Promise<any[]>;
  getActiveGame: () => Promise<any | undefined>;
  setActiveGame: (id: string) => Promise<any | undefined>;
  listMods: (gameId?: string) => Promise<any[]>;
  installMod: (archivePath: string, modName: string, options?: any) => Promise<any>;
  installModFromFile: () => Promise<any>;
  toggleMod: (modId: string, enabled: boolean) => Promise<boolean>;
  uninstallMod: (modId: string) => Promise<boolean>;
  scanExistingMods: () => Promise<{ count: number; errors: string[] }>;
  scanConflicts: (gameId: string) => Promise<any[]>;
  listConflicts: (gameId?: string) => Promise<any[]>;
  listDownloads: () => Promise<any[]>;
  addDownload: (url: string, filename?: string) => Promise<any>;
  startDownload: (taskId: string) => Promise<void>;
  applyLocalization: () => Promise<{ success: boolean; message: string }>;
  getNexusTrending: () => Promise<any[]>;
  getNexusUpdated: (period: '1d' | '1w' | '1m') => Promise<any[]>;
  searchNexusMods: (query: string) => Promise<any[]>;
  translateNexusMods: (mods: any[]) => Promise<any[]>;
  getSettings: () => Promise<any>;
  updateSettings: (settings: any) => Promise<any>;
  selectGameDir: () => Promise<string | null>;
  basename: (filePath: string) => Promise<string>;
  closeWindow: () => void;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
