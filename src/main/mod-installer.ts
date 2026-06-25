import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { extractZip, detectRootFolder } from './utils/archive';
import { ensureDir, removeFile, removeDir, copyFile, hardlinkFile, safeRename, getFileSize, walkDir } from './utils/file-ops';
import * as db from './database';
import type { Game, Mod, ModFile, FileType, InstallMethod, InstallResult, Conflict } from '../renderer/types';

const CP2077_PATHS: Record<FileType, string> = {
  archive: 'archive/pc/mod',
  script: 'r6/scripts',
  tweak: 'r6/tweaks',
  dll: 'red4ext/plugins',
  lua: 'bin/x64/plugins/cyber_engine_tweaks/mods',
  redmod: 'mods',
  config: 'engine/config',
  other: 'mods/other',
};

export function getStagingDir(): string {
  return path.join(db.getDataDir(), 'staging');
}

export function getDownloadsDir(): string {
  const settings = db.getSettings();
  if (settings.downloadDir && fs.existsSync(settings.downloadDir)) {
    return settings.downloadDir;
  }
  return path.join(db.getDataDir(), 'downloads');
}

export function analyzeModFiles(stagingPath: string): { fileType: FileType; relativePath: string; sourcePath: string }[] {
  const files: { fileType: FileType; relativePath: string; sourcePath: string }[] = [];
  const rootFolder = detectRootFolder(listExtractedFiles(stagingPath));
  const basePath = rootFolder ? path.join(stagingPath, rootFolder) : stagingPath;

  for (const { path: filePath, relativePath, isDirectory } of walkDir(basePath)) {
    if (isDirectory) continue;

    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath).toLowerCase();
    let fileType: FileType = 'other';

    if (ext === '.archive' || ext === '.xl') {
      fileType = 'archive';
    } else if (ext === '.reds') {
      fileType = 'script';
    } else if (ext === '.yaml' || ext === '.yml') {
      fileType = 'tweak';
    } else if (ext === '.lua') {
      fileType = 'lua';
    } else if (ext === '.dll') {
      fileType = 'dll';
    } else if (ext === '.json' && fileName === 'info.json') {
      fileType = 'redmod';
    } else if (ext === '.ini' || ext === '.xml' || ext === '.json') {
      fileType = 'config';
    }

    files.push({ fileType, relativePath, sourcePath: filePath });
  }

  return files;
}

function listExtractedFiles(stagingPath: string): { sourcePath: string; relativePath: string; isDirectory: boolean }[] {
  const files: { sourcePath: string; relativePath: string; isDirectory: boolean }[] = [];
  for (const item of walkDir(stagingPath)) {
    files.push({
      sourcePath: item.path,
      relativePath: item.relativePath,
      isDirectory: item.isDirectory,
    });
  }
  return files;
}

export function getTargetPath(gamePath: string, fileType: FileType, relativePath: string, modName: string): string {
  const baseDir = CP2077_PATHS[fileType];

  if (fileType === 'lua') {
    // CET mods go to bin/x64/plugins/cyber_engine_tweaks/mods/[ModName]/
    return path.join(gamePath, baseDir, sanitizeName(modName), relativePath);
  }

  if (fileType === 'dll') {
    // RED4ext plugins go to red4ext/plugins/[PluginName]/
    const pluginName = path.basename(relativePath, path.extname(relativePath));
    return path.join(gamePath, baseDir, pluginName, relativePath);
  }

  if (fileType === 'redmod') {
    // REDmod mods go to mods/[ModName]/
    return path.join(gamePath, baseDir, sanitizeName(modName), relativePath);
  }

  // Archives, scripts, tweaks, config, other go directly to base dir
  return path.join(gamePath, baseDir, path.basename(relativePath));
}

export function sanitizeName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim();
}

export function detectConflicts(gameId: string, targetPaths: string[]): Conflict[] {
  const conflicts: Conflict[] = [];
  const existingFiles = db.getModFiles();
  const targetSet = new Set(targetPaths.map((p) => p.toLowerCase()));

  for (const existing of existingFiles) {
    if (!existing.isEnabled) continue;
    if (targetSet.has(existing.targetPath.toLowerCase())) {
      const mod = db.getMod(existing.modId);
      if (mod) {
        conflicts.push({
          id: uuidv4(),
          modId1: existing.modId,
          modId2: '', // Will be set after mod creation
          filePath: existing.targetPath,
          detectedAt: Date.now(),
          resolution: 'pending',
        });
      }
    }
  }

  // Also check conflicts within the new mod itself (same target from multiple files)
  const pathToSources = new Map<string, string[]>();
  for (const targetPath of targetPaths) {
    const lower = targetPath.toLowerCase();
    if (!pathToSources.has(lower)) pathToSources.set(lower, []);
    pathToSources.get(lower)!.push(targetPath);
  }

  return conflicts;
}

export async function installMod(
  game: Game,
  archivePath: string,
  modName: string,
  options: { method?: InstallMethod; author?: string; version?: string; description?: string } = {}
): Promise<InstallResult> {
  try {
    const stagingDir = getStagingDir();
    const modStagingPath = path.join(stagingDir, uuidv4());
    ensureDir(modStagingPath);

    // Extract archive
    extractZip(archivePath, modStagingPath);

    // Analyze files
    const analyzedFiles = analyzeModFiles(modStagingPath);
    if (analyzedFiles.length === 0) {
      return { success: false, error: '未检测到可安装的 MOD 文件' };
    }

    // Build mod file records and target paths
    const modId = uuidv4();
    const installMethod = options.method || db.getSettings().defaultInstallMethod;

    const modFiles: ModFile[] = [];
    const targetPaths: string[] = [];

    for (const file of analyzedFiles) {
      const targetPath = getTargetPath(game.installPath, file.fileType, file.relativePath, modName);
      targetPaths.push(targetPath);

      modFiles.push({
        id: uuidv4(),
        modId,
        sourcePath: file.sourcePath,
        targetPath,
        fileType: file.fileType,
        size: getFileSize(file.sourcePath),
        isEnabled: true,
      });
    }

    // Detect conflicts
    const conflicts = detectConflicts(game.id, targetPaths);
    if (conflicts.length > 0) {
      // Update modId2 to the new mod
      conflicts.forEach((c) => (c.modId2 = modId));
      conflicts.forEach((c) => db.addConflict(c));
    }

    // Install files
    for (const modFile of modFiles) {
      if (installMethod === 'hardlink' && modFile.fileType === 'archive') {
        hardlinkFile(modFile.sourcePath, modFile.targetPath);
      } else {
        copyFile(modFile.sourcePath, modFile.targetPath);
      }
    }

    // Save mod record
    const mod: Mod = {
      id: modId,
      gameId: game.id,
      name: modName,
      version: options.version,
      author: options.author,
      source: 'local_archive',
      description: options.description,
      status: 'enabled',
      installMethod,
      stagingPath: modStagingPath,
      installedAt: Date.now(),
      updatedAt: Date.now(),
    };

    db.addMod(mod);
    db.addModFiles(modFiles);

    return { success: true, modId, conflicts: conflicts.length > 0 ? conflicts : undefined };
  } catch (err) {
    return { success: false, error: `安装失败: ${(err as Error).message}` };
  }
}

export function toggleMod(modId: string, enabled: boolean): boolean {
  const mod = db.getMod(modId);
  if (!mod) return false;

  const files = db.getModFiles(modId);

  for (const file of files) {
    if (enabled) {
      // Re-enable: copy from staging to target
      if (!fs.existsSync(file.targetPath) && fs.existsSync(file.sourcePath)) {
        if (mod.installMethod === 'hardlink' && file.fileType === 'archive') {
          hardlinkFile(file.sourcePath, file.targetPath);
        } else {
          copyFile(file.sourcePath, file.targetPath);
        }
      }
    } else {
      // Disable: remove target file
      removeFile(file.targetPath);
    }
    file.isEnabled = enabled;
    db.updateModFile(file);
  }

  mod.status = enabled ? 'enabled' : 'disabled';
  mod.updatedAt = Date.now();
  db.updateMod(mod);

  return true;
}

export function uninstallMod(modId: string): boolean {
  const mod = db.getMod(modId);
  if (!mod) return false;

  const files = db.getModFiles(modId);

  // Remove installed files
  for (const file of files) {
    removeFile(file.targetPath);
  }

  // Remove empty directories that might have been created
  cleanupEmptyDirs(mod.gameId, files);

  // Remove staging
  removeDir(mod.stagingPath);

  // Remove from DB
  db.deleteMod(modId);

  return true;
}

function cleanupEmptyDirs(gameId: string, files: ModFile[]): void {
  const game = db.getGames().find((g) => g.id === gameId);
  if (!game) return;

  const dirs = new Set<string>();
  for (const file of files) {
    let dir = path.dirname(file.targetPath);
    while (dir.startsWith(game.installPath) && dir !== game.installPath) {
      dirs.add(dir);
      dir = path.dirname(dir);
    }
  }

  // Sort deepest first
  const sortedDirs = Array.from(dirs).sort((a, b) => b.length - a.length);
  for (const dir of sortedDirs) {
    try {
      if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
        fs.rmdirSync(dir);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function installFromFolder(
  game: Game,
  folderPath: string,
  modName: string,
  options: { method?: InstallMethod; author?: string; version?: string; description?: string } = {}
): Promise<InstallResult> {
  // Create a temporary zip-like staging by copying folder
  const stagingDir = getStagingDir();
  const modStagingPath = path.join(stagingDir, uuidv4());
  ensureDir(modStagingPath);

  // Copy folder contents to staging
  function copyRecursive(src: string, dest: string) {
    ensureDir(dest);
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        copyRecursive(srcPath, destPath);
      } else {
        copyFile(srcPath, destPath);
      }
    }
  }
  copyRecursive(folderPath, modStagingPath);

  // Then analyze and install from staging
  return installFromStaging(game, modStagingPath, modName, options);
}

export function scanExistingMods(game: Game): { count: number; errors: string[] } {
  const errors: string[] = [];
  let count = 0;
  const existingTargets = new Set(
    db.getModFiles().map((f) => f.targetPath.toLowerCase())
  );

  function isTracked(targetPath: string): boolean {
    return existingTargets.has(targetPath.toLowerCase());
  }

  function createModRecord(
    name: string,
    fileType: FileType,
    files: { sourcePath: string; targetPath: string; fileType: FileType; size: number }[]
  ): void {
    const stagingDir = getStagingDir();
    const modStagingPath = path.join(stagingDir, uuidv4());

    // We don't copy files to staging for existing mods; staging is the target path itself
    // But we need a stagingPath for consistency. Use empty staging dir.
    ensureDir(modStagingPath);

    const modId = uuidv4();
    const modFiles: ModFile[] = files.map((f) => ({
      id: uuidv4(),
      modId,
      sourcePath: f.sourcePath,
      targetPath: f.targetPath,
      fileType: f.fileType,
      size: f.size,
      isEnabled: true,
    }));

    const mod: Mod = {
      id: modId,
      gameId: game.id,
      name,
      source: 'manual',
      status: 'enabled',
      installMethod: 'copy',
      stagingPath: modStagingPath,
      installedAt: Date.now(),
      updatedAt: Date.now(),
    };

    db.addMod(mod);
    db.addModFiles(modFiles);
    count++;

    // Add target paths to tracked set
    files.forEach((f) => existingTargets.add(f.targetPath.toLowerCase()));
  }

  try {
    // 1. Archive mods: archive/pc/mod/*.archive / *.xl
    const archiveDir = path.join(game.installPath, CP2077_PATHS.archive);
    if (fs.existsSync(archiveDir)) {
      const entries = fs.readdirSync(archiveDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (ext !== '.archive' && ext !== '.xl') continue;
        const targetPath = path.join(archiveDir, entry.name);
        if (isTracked(targetPath)) continue;
        const cleanName = path.basename(entry.name, ext);
        createModRecord(cleanName, 'archive', [
          { sourcePath: targetPath, targetPath, fileType: 'archive', size: getFileSize(targetPath) },
        ]);
      }
    }

    // 2. Redscript: r6/scripts/*.reds
    const scriptDir = path.join(game.installPath, CP2077_PATHS.script);
    if (fs.existsSync(scriptDir)) {
      const entries = fs.readdirSync(scriptDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (ext !== '.reds') continue;
        const targetPath = path.join(scriptDir, entry.name);
        if (isTracked(targetPath)) continue;
        const cleanName = path.basename(entry.name, ext);
        createModRecord(cleanName, 'script', [
          { sourcePath: targetPath, targetPath, fileType: 'script', size: getFileSize(targetPath) },
        ]);
      }
    }

    // 3. TweakXL: r6/tweaks/*.yaml
    const tweakDir = path.join(game.installPath, CP2077_PATHS.tweak);
    if (fs.existsSync(tweakDir)) {
      const entries = fs.readdirSync(tweakDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (ext !== '.yaml' && ext !== '.yml') continue;
        const targetPath = path.join(tweakDir, entry.name);
        if (isTracked(targetPath)) continue;
        const cleanName = path.basename(entry.name, ext);
        createModRecord(cleanName, 'tweak', [
          { sourcePath: targetPath, targetPath, fileType: 'tweak', size: getFileSize(targetPath) },
        ]);
      }
    }

    // 4. CET mods: bin/x64/plugins/cyber_engine_tweaks/mods/*/
    const cetDir = path.join(game.installPath, CP2077_PATHS.lua);
    if (fs.existsSync(cetDir)) {
      const entries = fs.readdirSync(cetDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const modFolder = path.join(cetDir, entry.name);
        const files: { sourcePath: string; targetPath: string; fileType: FileType; size: number }[] = [];
        for (const item of walkDir(modFolder)) {
          if (item.isDirectory) continue;
          const targetPath = item.path;
          if (isTracked(targetPath)) continue;
          files.push({
            sourcePath: targetPath,
            targetPath,
            fileType: 'lua',
            size: getFileSize(targetPath),
          });
        }
        if (files.length > 0) {
          createModRecord(entry.name, 'lua', files);
        }
      }
    }

    // 5. RED4ext plugins: red4ext/plugins/*/
    const red4extDir = path.join(game.installPath, CP2077_PATHS.dll);
    if (fs.existsSync(red4extDir)) {
      const entries = fs.readdirSync(red4extDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        // Skip the core red4ext loader files
        if (entry.name.toLowerCase() === 'red4ext') continue;
        const modFolder = path.join(red4extDir, entry.name);
        const files: { sourcePath: string; targetPath: string; fileType: FileType; size: number }[] = [];
        for (const item of walkDir(modFolder)) {
          if (item.isDirectory) continue;
          const targetPath = item.path;
          if (isTracked(targetPath)) continue;
          files.push({
            sourcePath: targetPath,
            targetPath,
            fileType: path.extname(item.path).toLowerCase() === '.dll' ? 'dll' : 'other',
            size: getFileSize(targetPath),
          });
        }
        if (files.length > 0) {
          createModRecord(entry.name, 'dll', files);
        }
      }
    }

    // 6. REDmod: mods/*/
    const redmodDir = path.join(game.installPath, CP2077_PATHS.redmod);
    if (fs.existsSync(redmodDir)) {
      const entries = fs.readdirSync(redmodDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const modFolder = path.join(redmodDir, entry.name);
        const files: { sourcePath: string; targetPath: string; fileType: FileType; size: number }[] = [];
        for (const item of walkDir(modFolder)) {
          if (item.isDirectory) continue;
          const targetPath = item.path;
          if (isTracked(targetPath)) continue;
          const ext = path.extname(item.path).toLowerCase();
          let ft: FileType = 'other';
          if (ext === '.archive') ft = 'archive';
          else if (ext === '.reds') ft = 'script';
          else if (ext === '.yaml' || ext === '.yml') ft = 'tweak';
          else if (ext === '.json') ft = 'redmod';
          files.push({
            sourcePath: targetPath,
            targetPath,
            fileType: ft,
            size: getFileSize(targetPath),
          });
        }
        if (files.length > 0) {
          createModRecord(entry.name, 'redmod', files);
        }
      }
    }
  } catch (err) {
    errors.push(`扫描失败: ${(err as Error).message}`);
  }

  return { count, errors };
}

async function installFromStaging(
  game: Game,
  modStagingPath: string,
  modName: string,
  options: { method?: InstallMethod; author?: string; version?: string; description?: string } = {}
): Promise<InstallResult> {
  try {
    const analyzedFiles = analyzeModFiles(modStagingPath);
    if (analyzedFiles.length === 0) {
      return { success: false, error: '未检测到可安装的 MOD 文件' };
    }

    const modId = uuidv4();
    const installMethod = options.method || db.getSettings().defaultInstallMethod;

    const modFiles: ModFile[] = [];
    const targetPaths: string[] = [];

    for (const file of analyzedFiles) {
      const targetPath = getTargetPath(game.installPath, file.fileType, file.relativePath, modName);
      targetPaths.push(targetPath);

      modFiles.push({
        id: uuidv4(),
        modId,
        sourcePath: file.sourcePath,
        targetPath,
        fileType: file.fileType,
        size: getFileSize(file.sourcePath),
        isEnabled: true,
      });
    }

    const conflicts = detectConflicts(game.id, targetPaths);
    if (conflicts.length > 0) {
      conflicts.forEach((c) => (c.modId2 = modId));
      conflicts.forEach((c) => db.addConflict(c));
    }

    for (const modFile of modFiles) {
      if (installMethod === 'hardlink' && modFile.fileType === 'archive') {
        hardlinkFile(modFile.sourcePath, modFile.targetPath);
      } else {
        copyFile(modFile.sourcePath, modFile.targetPath);
      }
    }

    const mod: Mod = {
      id: modId,
      gameId: game.id,
      name: modName,
      version: options.version,
      author: options.author,
      source: 'local_archive',
      description: options.description,
      status: 'enabled',
      installMethod,
      stagingPath: modStagingPath,
      installedAt: Date.now(),
      updatedAt: Date.now(),
    };

    db.addMod(mod);
    db.addModFiles(modFiles);

    return { success: true, modId, conflicts: conflicts.length > 0 ? conflicts : undefined };
  } catch (err) {
    return { success: false, error: `安装失败: ${(err as Error).message}` };
  }
}
