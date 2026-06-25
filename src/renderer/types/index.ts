export interface Game {
  id: string;
  appId?: string;
  name: string;
  platform: 'steam' | 'epic' | 'gog' | 'xbox' | 'manual';
  installPath: string;
  executablePath?: string;
  version?: string;
  icon?: string;
  lastScannedAt: number;
  isActive: boolean;
}

export type ModStatus = 'enabled' | 'disabled' | 'broken';
export type ModSource = 'nexus' | 'manual' | 'local_archive' | 'url' | 'localization';
export type InstallMethod = 'copy' | 'hardlink';
export type FileType = 'archive' | 'script' | 'tweak' | 'dll' | 'lua' | 'redmod' | 'config' | 'other';

export interface Mod {
  id: string;
  gameId: string;
  name: string;
  nameZh?: string;
  version?: string;
  author?: string;
  source: ModSource;
  sourceUrl?: string;
  description?: string;
  descriptionZh?: string;
  category?: string;
  status: ModStatus;
  installMethod: InstallMethod;
  stagingPath: string;
  installedAt: number;
  updatedAt: number;
  supportedGameVersions?: string[];
}

export interface ModFile {
  id: string;
  modId: string;
  sourcePath: string;
  targetPath: string;
  fileType: FileType;
  size?: number;
  checksum?: string;
  isEnabled: boolean;
}

export interface DownloadTask {
  id: string;
  url: string;
  filename?: string;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'failed';
  progressBytes: number;
  totalBytes?: number;
  localPath?: string;
  modId?: string;
  error?: string;
  createdAt: number;
  completedAt?: number;
}

export interface Conflict {
  id: string;
  modId1: string;
  modId2: string;
  filePath: string;
  detectedAt: number;
  resolvedAt?: number;
  resolution?: 'overwrite' | 'skip' | 'pending';
}

export interface Settings {
  theme: string;
  language: string;
  autoScanOnStartup: boolean;
  defaultInstallMethod: InstallMethod;
  downloadDir: string;
  nexusApiKey?: string;
}

export interface ScanResult {
  games: Game[];
  errors: string[];
}

export interface InstallResult {
  success: boolean;
  modId?: string;
  conflicts?: Conflict[];
  error?: string;
}

export interface GameExecutableInfo {
  version?: string;
  productVersion?: string;
  fileVersion?: string;
}

export interface NexusMod {
  id: number;
  name: string;
  nameZh?: string;
  author: string;
  summary: string;
  summaryZh?: string;
  description: string;
  descriptionZh?: string;
  version: string;
  endorsements: number;
  downloads: number;
  thumbnailUrl: string;
  modUrl: string;
  category: string;
  createdAt: number;
  updatedAt: number;
}
