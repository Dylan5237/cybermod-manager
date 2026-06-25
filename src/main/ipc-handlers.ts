import { ipcMain, dialog, BrowserWindow } from 'electron';
import path from 'path';
import * as db from './database';
import * as scanner from './game-scanner';
import * as installer from './mod-installer';
import * as conflictDetector from './conflict-detector';
import * as downloadManager from './download-manager';
import * as localization from './localization';
import * as nexusApi from './utils/nexus-api';
import type { Settings, InstallResult } from '../renderer/types';

export function registerIpcHandlers(): void {
  // Database init
  ipcMain.handle('db:init', async () => {
    await db.initDatabase();
  });

  // Games
  ipcMain.handle('game:scan', async () => {
    return scanner.scanGames();
  });

  ipcMain.handle('game:addManual', async (_, installPath: string) => {
    const game = scanner.addManualGame(installPath);
    if (game) {
      db.addGame(game);
    }
    return game;
  });

  ipcMain.handle('game:list', async () => {
    return db.getGames();
  });

  ipcMain.handle('game:active', async () => {
    return db.getActiveGame();
  });

  ipcMain.handle('game:setActive', async (_, id: string) => {
    db.setActiveGame(id);
    return db.getActiveGame();
  });

  // Mods
  ipcMain.handle('mod:list', async (_, gameId?: string) => {
    return db.getMods(gameId);
  });

  ipcMain.handle('mod:install', async (_, archivePath: string, modName: string, options?: any) => {
    const game = db.getActiveGame();
    if (!game) return { success: false, error: '未选择游戏' } as InstallResult;
    return installer.installMod(game, archivePath, modName, options || {});
  });

  ipcMain.handle('mod:installFromFile', async () => {
    const game = db.getActiveGame();
    if (!game) return { success: false, error: '未选择游戏' } as InstallResult;

    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Mod Archives', extensions: ['zip', 'rar', '7z'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, error: '用户取消' } as InstallResult;
    }

    const archivePath = result.filePaths[0];
    const modName = path.basename(archivePath, path.extname(archivePath));
    return installer.installMod(game, archivePath, modName, {});
  });

  ipcMain.handle('mod:toggle', async (_, modId: string, enabled: boolean) => {
    return installer.toggleMod(modId, enabled);
  });

  ipcMain.handle('mod:uninstall', async (_, modId: string) => {
    return installer.uninstallMod(modId);
  });

  ipcMain.handle('mod:scanExisting', async () => {
    const game = db.getActiveGame();
    if (!game) return { count: 0, errors: ['未选择游戏'] };
    return installer.scanExistingMods(game);
  });

  // Conflicts
  ipcMain.handle('conflict:scan', async (_, gameId: string) => {
    return conflictDetector.scanConflicts(gameId);
  });

  ipcMain.handle('conflict:list', async (_, gameId?: string) => {
    return db.getConflicts(gameId);
  });

  // Downloads
  ipcMain.handle('download:list', async () => {
    return downloadManager.getDownloads();
  });

  ipcMain.handle('download:add', async (_, url: string, filename?: string) => {
    return downloadManager.addDownload(url, filename);
  });

  ipcMain.handle('download:start', async (_, taskId: string) => {
    return downloadManager.startDownload(taskId);
  });

  // Localization
  ipcMain.handle('localization:apply', async () => {
    const game = db.getActiveGame();
    if (!game) return { success: false, message: '未选择游戏' };
    return localization.applyChineseLocalization(game);
  });

  // Settings
  ipcMain.handle('settings:get', async () => {
    return db.getSettings();
  });

  ipcMain.handle('settings:update', async (_, settings: Partial<Settings>) => {
    db.updateSettings(settings);
    return db.getSettings();
  });

  // Dialogs
  ipcMain.handle('dialog:selectGameDir', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: '选择 Cyberpunk 2077 安装目录',
    });
    return result.canceled ? null : result.filePaths[0];
  });

  // Path
  ipcMain.handle('path:basename', async (_, filePath: string) => {
    return path.basename(filePath);
  });

  // Nexus
  ipcMain.handle('nexus:trending', async () => {
    const settings = db.getSettings();
    return nexusApi.getTrendingMods('cyberpunk2077', { apiKey: settings.nexusApiKey });
  });

  ipcMain.handle('nexus:updated', async (_, period: '1d' | '1w' | '1m') => {
    const settings = db.getSettings();
    return nexusApi.getUpdatedMods('cyberpunk2077', period, { apiKey: settings.nexusApiKey });
  });

  ipcMain.handle('nexus:search', async (_, query: string) => {
    const settings = db.getSettings();
    return nexusApi.searchModsByName('cyberpunk2077', query, { apiKey: settings.nexusApiKey });
  });

  ipcMain.handle('nexus:translate', async (_, mods: any[]) => {
    return mods.map((m) => nexusApi.translateMod(m));
  });

  // Window controls
  ipcMain.on('window:close', () => {
    BrowserWindow.getFocusedWindow()?.close();
  });

  ipcMain.on('window:minimize', () => {
    BrowserWindow.getFocusedWindow()?.minimize();
  });

  ipcMain.on('window:maximize', () => {
    const win = BrowserWindow.getFocusedWindow();
    if (win?.isMaximized()) {
      win.unmaximize();
    } else {
      win?.maximize();
    }
  });
}

