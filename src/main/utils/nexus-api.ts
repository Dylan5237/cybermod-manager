import https from 'https';
import type { NexusMod } from '../../renderer/types';

const API_BASE = 'api.nexusmods.com';

export interface NexusApiOptions {
  apiKey?: string;
}

export function fetchNexusJson<T>(path: string, options: NexusApiOptions): Promise<T | null> {
  return new Promise((resolve) => {
    if (!options.apiKey) {
      resolve(null);
      return;
    }

    const request = https.request(
      {
        hostname: API_BASE,
        path,
        method: 'GET',
        headers: {
          apikey: options.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data) as T);
          } catch {
            resolve(null);
          }
        });
      }
    );

    request.on('error', () => resolve(null));
    request.end();
  });
}

export async function getTrendingMods(gameDomain: string, options: NexusApiOptions): Promise<NexusMod[]> {
  const result = await fetchNexusJson<any[]>(`/v1/games/${gameDomain}/mods/trending.json`, options);
  return (result || []).map(mapNexusMod);
}

export async function getUpdatedMods(gameDomain: string, period: '1d' | '1w' | '1m', options: NexusApiOptions): Promise<NexusMod[]> {
  const result = await fetchNexusJson<any[]>(`/v1/games/${gameDomain}/mods/updated.json?period=${period}`, options);
  return (result || []).map(mapNexusMod);
}

export async function searchModsByName(gameDomain: string, query: string, options: NexusApiOptions): Promise<NexusMod[]> {
  // Nexus v1 doesn't have a search endpoint. Use updated.json as fallback and filter client-side.
  const result = await fetchNexusJson<any[]>(`/v1/games/${gameDomain}/mods/updated.json?period=1m`, options);
  const mods = (result || []).map(mapNexusMod);
  if (!query) return mods;
  const lower = query.toLowerCase();
  return mods.filter(
    (m) =>
      m.name.toLowerCase().includes(lower) ||
      m.author.toLowerCase().includes(lower) ||
      (m.summary || '').toLowerCase().includes(lower)
  );
}

function mapNexusMod(raw: any): NexusMod {
  return {
    id: raw.mod_id || raw.id,
    name: raw.name,
    nameZh: '',
    author: raw.author || '',
    summary: raw.summary || '',
    summaryZh: '',
    description: raw.description || '',
    descriptionZh: '',
    version: raw.version || '',
    endorsements: raw.endorsement_count || 0,
    downloads: raw.total_downloads || raw.downloads || 0,
    thumbnailUrl: raw.picture_url || '',
    modUrl: `https://www.nexusmods.com/${raw.domain_name || 'cyberpunk2077'}/mods/${raw.mod_id || raw.id}`,
    category: raw.category_name || '',
    createdAt: raw.created_time ? new Date(raw.created_time).getTime() : Date.now(),
    updatedAt: raw.updated_time ? new Date(raw.updated_time).getTime() : Date.now(),
  };
}

export function translateText(text: string): string {
  // Placeholder / demo translation: common terms mapping
  if (!text) return '';
  const dictionary: Record<string, string> = {
    'Adds': '添加',
    'Replaces': '替换',
    'Changes': '改变',
    'Improves': '改进',
    'Fixes': '修复',
    'New': '新的',
    'Custom': '自定义',
    'Texture': '纹理',
    'Model': '模型',
    'Weapon': '武器',
    'Armor': '护甲',
    'Clothing': '服装',
    'Character': '角色',
    'Vehicle': '载具',
    'UI': '界面',
    'HUD': 'HUD',
    'Quality': '画质',
    'Performance': '性能',
    'Gameplay': '玩法',
    ' immersion ': '沉浸感',
    ' immersion': '沉浸感',
    'immersive': '沉浸式',
    'Cyberpunk': '赛博朋克',
    '2077': '2077',
    'mod': 'MOD',
    'Mod': 'MOD',
    'This': '这个',
    'The': '该',
    'for': '用于',
    'and': '和',
    'with': '带有',
    'to': '以',
    'of': '的',
  };

  let result = text;
  for (const [en, zh] of Object.entries(dictionary)) {
    result = result.replace(new RegExp(en, 'gi'), zh);
  }
  return result;
}

export function translateMod(mod: NexusMod): NexusMod {
  return {
    ...mod,
    nameZh: translateText(mod.name),
    summaryZh: translateText(mod.summary),
    descriptionZh: translateText(mod.description),
  };
}
