import Registry from 'winreg';
import type { Game } from '../../renderer/types';

export interface RegistryEntry {
  key: string;
  value: string | number | Buffer;
}

export function readRegistryKey(
  hive: string,
  path: string,
  valueName: string
): Promise<string | null> {
  return new Promise((resolve) => {
    const reg = new Registry({
      hive: (Registry as any)[hive],
      key: path,
    });

    reg.get(valueName, (err, item) => {
      if (err || !item) {
        resolve(null);
        return;
      }
      resolve(item.value);
    });
  });
}

export function enumRegistryKeys(hive: string, path: string): Promise<string[]> {
  return new Promise((resolve) => {
    const reg = new Registry({
      hive: (Registry as any)[hive],
      key: path,
    });

    reg.keys((err, keys) => {
      if (err || !keys) {
        resolve([]);
        return;
      }
      resolve(keys.map((k) => k.key));
    });
  });
}

export function enumRegistryValues(hive: string, path: string): Promise<RegistryEntry[]> {
  return new Promise((resolve) => {
    const reg = new Registry({
      hive: (Registry as any)[hive],
      key: path,
    });

    reg.values((err, items) => {
      if (err || !items) {
        resolve([]);
        return;
      }
      resolve(items.map((item) => ({ key: item.name, value: item.value })));
    });
  });
}

export function normalizeGamePath(rawPath: string): string {
  return rawPath.replace(/\\/g, '\\').replace(/\/$/, '');
}

export function createGameObject(
  name: string,
  platform: Game['platform'],
  installPath: string,
  executablePath?: string,
  appId?: string
): Game {
  return {
    id: `${platform}-${appId || Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    appId,
    name,
    platform,
    installPath: normalizeGamePath(installPath),
    executablePath,
    lastScannedAt: Date.now(),
    isActive: false,
  };
}
