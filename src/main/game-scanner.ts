import fs from 'fs';
import path from 'path';
import {
  readRegistryKey,
  enumRegistryKeys,
  enumRegistryValues,
  createGameObject,
} from './utils/registry';
import { parseVDF, extractLibraryFolders } from './utils/vdf-parser';
import type { Game, ScanResult } from '../renderer/types';

const CYBERPUNK_APPID_STEAM = '1091500';
const CYBERPUNK_FOLDER = 'Cyberpunk 2077';
const CYBERPUNK_EXE = 'bin/x64/Cyberpunk2077.exe';

export async function scanGames(): Promise<ScanResult> {
  const games: Game[] = [];
  const errors: string[] = [];

  try {
    const steamGames = await scanSteam();
    games.push(...steamGames);
  } catch (err) {
    errors.push(`Steam scan failed: ${(err as Error).message}`);
  }

  try {
    const epicGames = await scanEpic();
    games.push(...epicGames);
  } catch (err) {
    errors.push(`Epic scan failed: ${(err as Error).message}`);
  }

  try {
    const gogGames = await scanGOG();
    games.push(...gogGames);
  } catch (err) {
    errors.push(`GOG scan failed: ${(err as Error).message}`);
  }

  try {
    const xboxGames = await scanXbox();
    games.push(...xboxGames);
  } catch (err) {
    errors.push(`Xbox scan failed: ${(err as Error).message}`);
  }

  try {
    const commonGames = await scanCommonPaths();
    games.push(...commonGames);
  } catch (err) {
    errors.push(`Common path scan failed: ${(err as Error).message}`);
  }

  // Deduplicate by install path
  const seen = new Set<string>();
  const uniqueGames = games.filter((g) => {
    if (seen.has(g.installPath.toLowerCase())) return false;
    seen.add(g.installPath.toLowerCase());
    return true;
  });

  return { games: uniqueGames, errors };
}

async function scanSteam(): Promise<Game[]> {
  const games: Game[] = [];
  const steamPath = await readRegistryKey(
    'HKCU',
    '\\Software\\Valve\\Steam',
    'SteamPath'
  );

  if (!steamPath) return games;

  const libraryFoldersPath = path.join(steamPath, 'steamapps', 'libraryfolders.vdf');
  if (!fs.existsSync(libraryFoldersPath)) return games;

  const vdfContent = fs.readFileSync(libraryFoldersPath, 'utf-8');
  const vdf = parseVDF(vdfContent);
  const libraries = extractLibraryFolders(vdf);

  for (const library of libraries) {
    const steamappsPath = path.join(library, 'steamapps');
    if (!fs.existsSync(steamappsPath)) continue;

    const manifests = fs
      .readdirSync(steamappsPath)
      .filter((name) => name.startsWith('appmanifest_') && name.endsWith('.acf'));

    for (const manifest of manifests) {
      const manifestPath = path.join(steamappsPath, manifest);
      const content = fs.readFileSync(manifestPath, 'utf-8');
      const manifestData = parseVDF(content);
      const appState = manifestData['AppState'];
      if (!appState) continue;

      const appId = appState['appid'];
      const name = appState['name'];
      const installDir = appState['installdir'];

      if (!installDir) continue;

      const installPath = path.join(steamappsPath, 'common', installDir);
      if (!fs.existsSync(installPath)) continue;

      // For beta, only detect Cyberpunk 2077 explicitly
      if (appId !== CYBERPUNK_APPID_STEAM && !installDir.toLowerCase().includes('cyberpunk')) {
        continue;
      }

      const executablePath = path.join(installPath, CYBERPUNK_EXE);
      games.push(
        createGameObject(name || 'Cyberpunk 2077', 'steam', installPath, executablePath, appId)
      );
    }
  }

  return games;
}

async function scanEpic(): Promise<Game[]> {
  const games: Game[] = [];
  const epicDataPath = await readRegistryKey(
    'HKLM',
    '\\SOFTWARE\\WOW6432Node\\Epic Games\\EpicGamesLauncher',
    'AppDataPath'
  );

  if (!epicDataPath) return games;

  const manifestsDir = path.join(epicDataPath, 'Manifests');
  if (!fs.existsSync(manifestsDir)) return games;

  const manifestFiles = fs.readdirSync(manifestsDir).filter((f) => f.endsWith('.item'));

  for (const manifestFile of manifestFiles) {
    try {
      const manifestPath = path.join(manifestsDir, manifestFile);
      const content = fs.readFileSync(manifestPath, 'utf-8');
      const manifest = JSON.parse(content);

      const displayName = manifest.DisplayName;
      const installLocation = manifest.InstallLocation;
      const launchExecutable = manifest.LaunchExecutable;

      if (!installLocation) continue;
      if (!displayName?.toLowerCase().includes('cyberpunk')) continue;

      const executablePath = launchExecutable
        ? path.join(installLocation, launchExecutable)
        : path.join(installLocation, CYBERPUNK_EXE);

      games.push(
        createGameObject(displayName, 'epic', installLocation, executablePath, manifest.AppName)
      );
    } catch {
      // Skip malformed manifests
    }
  }

  return games;
}

async function scanGOG(): Promise<Game[]> {
  const games: Game[] = [];
  const gogGamesPath = '\\SOFTWARE\\WOW6432Node\\GOG.com\\Games';
  const keys = await enumRegistryKeys('HKLM', gogGamesPath);

  for (const key of keys) {
    try {
      const values = await enumRegistryValues('HKLM', key);
      const valueMap = new Map(values.map((v) => [v.key.toLowerCase(), v.value]));

      const gamePath = valueMap.get('path') as string | undefined;
      const gameId = valueMap.get('gameid') as string | undefined;
      const startMenu = valueMap.get('startmenu') as string | undefined;

      if (!gamePath) continue;
      if (!startMenu?.toLowerCase().includes('cyberpunk') && !gamePath.toLowerCase().includes('cyberpunk')) {
        continue;
      }

      const executablePath = path.join(gamePath, CYBERPUNK_EXE);
      games.push(
        createGameObject(startMenu || 'Cyberpunk 2077', 'gog', gamePath, executablePath, gameId)
      );
    } catch {
      // Skip
    }
  }

  return games;
}

async function scanXbox(): Promise<Game[]> {
  const games: Game[] = [];
  const drives = getDrives();

  for (const drive of drives) {
    try {
      const gamingRootPath = path.join(drive, '.GamingRoot');
      if (!fs.existsSync(gamingRootPath)) continue;

      const content = fs.readFileSync(gamingRootPath);
      // Skip header bytes (52 47 42 58 01 00 00 00), read UTF-16LE path
      const relativePath = content.slice(4).toString('utf16le').replace(/\0/g, '');
      const gamesRoot = path.join(drive, relativePath);

      if (!fs.existsSync(gamesRoot)) continue;

      // Walk for Cyberpunk 2077
      const result = findCyberpunkInXbox(gamesRoot);
      if (result) {
        games.push(createGameObject('Cyberpunk 2077', 'xbox', result, path.join(result, CYBERPUNK_EXE)));
      }
    } catch {
      // Skip
    }
  }

  return games;
}

function findCyberpunkInXbox(root: string): string | null {
  function walk(dir: string, depth = 0): string | null {
    if (depth > 4) return null;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.name.toLowerCase().includes('cyberpunk')) {
        const exePath = path.join(fullPath, CYBERPUNK_EXE);
        if (fs.existsSync(exePath)) return fullPath;
      }
      const found = walk(fullPath, depth + 1);
      if (found) return found;
    }
    return null;
  }
  return walk(root);
}

async function scanCommonPaths(): Promise<Game[]> {
  const games: Game[] = [];
  const commonPaths = [
    'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077',
    'C:\\Program Files\\Steam\\steamapps\\common\\Cyberpunk 2077',
    'C:\\Program Files (x86)\\GOG Galaxy\\Games\\Cyberpunk 2077',
    'C:\\GOG Games\\Cyberpunk 2077',
    'C:\\Program Files\\Epic Games\\Cyberpunk 2077',
    'D:\\Steam\\steamapps\\common\\Cyberpunk 2077',
    'D:\\Games\\Cyberpunk 2077',
    'E:\\Steam\\steamapps\\common\\Cyberpunk 2077',
    'E:\\Games\\Cyberpunk 2077',
  ];

  for (const testPath of commonPaths) {
    if (fs.existsSync(testPath)) {
      const exePath = path.join(testPath, CYBERPUNK_EXE);
      games.push(
        createGameObject('Cyberpunk 2077', 'manual', testPath, fs.existsSync(exePath) ? exePath : undefined)
      );
    }
  }

  return games;
}

function getDrives(): string[] {
  const drives: string[] = [];
  for (const letter of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
    const drive = `${letter}:\\`;
    if (fs.existsSync(drive)) {
      drives.push(drive);
    }
  }
  return drives;
}

export function addManualGame(installPath: string): Game | null {
  const exePath = path.join(installPath, CYBERPUNK_EXE);
  if (!fs.existsSync(installPath)) return null;
  return createGameObject(
    'Cyberpunk 2077',
    'manual',
    installPath,
    fs.existsSync(exePath) ? exePath : undefined
  );
}

export function getGameVersion(exePath?: string): string | undefined {
  if (!exePath || !fs.existsSync(exePath)) return undefined;
  // In a real implementation, we'd read the PE version resource
  // For beta, return undefined and let user input or use file timestamp
  return undefined;
}
