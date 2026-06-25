import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as db from './database';
import type { Conflict, Mod, Game } from '../renderer/types';

export function scanConflicts(gameId: string): Conflict[] {
  const mods = db.getMods(gameId).filter((m) => m.status === 'enabled');
  const files = db.getModFiles();
  const conflicts: Conflict[] = [];

  // Clear old conflicts for this game
  db.clearConflicts(gameId);

  const pathMap = new Map<string, string>();

  for (const mod of mods) {
    const modFiles = files.filter((f) => f.modId === mod.id && f.isEnabled);
    for (const file of modFiles) {
      const lowerPath = file.targetPath.toLowerCase();
      if (pathMap.has(lowerPath)) {
        const otherModId = pathMap.get(lowerPath)!;
        if (otherModId !== mod.id) {
          const conflict: Conflict = {
            id: uuidv4(),
            modId1: otherModId,
            modId2: mod.id,
            filePath: file.targetPath,
            detectedAt: Date.now(),
            resolution: 'pending',
          };
          conflicts.push(conflict);
          db.addConflict(conflict);
        }
      } else {
        pathMap.set(lowerPath, mod.id);
      }
    }
  }

  return conflicts;
}

export function resolveConflict(conflictId: string, resolution: 'overwrite' | 'skip'): boolean {
  const conflict = db.getConflicts().find((c) => c.id === conflictId);
  if (!conflict) return false;

  conflict.resolution = resolution;
  conflict.resolvedAt = Date.now();

  // For beta, just mark as resolved; real implementation would reorder mods or remove files
  return true;
}

export function checkVersionCompatibility(mod: Mod, game: Game): {
  compatible: boolean;
  reason?: string;
} {
  if (!mod.supportedGameVersions || mod.supportedGameVersions.length === 0) {
    return { compatible: true };
  }

  if (!game.version) {
    return { compatible: true, reason: '无法读取游戏版本' };
  }

  const gameVersion = normalizeVersion(game.version);
  const supported = mod.supportedGameVersions.map(normalizeVersion);

  // Simple prefix match: e.g., "1.6" supports "1.6.x"
  const isCompatible = supported.some((v) => gameVersion.startsWith(v) || v.startsWith(gameVersion));

  if (!isCompatible) {
    return {
      compatible: false,
      reason: `MOD 支持版本 ${mod.supportedGameVersions.join(', ')}，当前游戏版本 ${game.version}`,
    };
  }

  return { compatible: true };
}

function normalizeVersion(version: string): string {
  return version.replace(/[^0-9.]/g, '').replace(/\.+$/, '');
}
