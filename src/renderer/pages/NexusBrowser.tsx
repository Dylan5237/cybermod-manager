import { useState, useEffect } from 'react';
import type { NexusMod } from '../types';

interface NexusBrowserProps {
  onAddDownload: (url: string, filename: string) => void;
}

export default function NexusBrowser({ onAddDownload }: NexusBrowserProps) {
  const [mods, setMods] = useState<NexusMod[]>([]);
  const [filtered, setFiltered] = useState<NexusMod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'trending' | 'updated' | 'search'>('trending');
  const [translated, setTranslated] = useState<Set<number>>(new Set());
  const [apiKeyMissing, setApiKeyMissing] = useState(false);

  useEffect(() => {
    loadTrending();
  }, []);

  useEffect(() => {
    if (!search) {
      setFiltered(mods);
      return;
    }
    const lower = search.toLowerCase();
    setFiltered(
      mods.filter(
        (m) =>
          m.name.toLowerCase().includes(lower) ||
          m.author.toLowerCase().includes(lower) ||
          (m.summary || '').toLowerCase().includes(lower) ||
          (m.nameZh || '').toLowerCase().includes(lower)
      )
    );
  }, [search, mods]);

  async function loadTrending() {
    setLoading(true);
    setError('');
    try {
      const result = await window.electronAPI.getNexusTrending();
      if (!result || result.length === 0) {
        setApiKeyMissing(true);
        setError('未获取到 MOD 列表。请先在 Settings 中配置 Nexus API Key。');
      }
      setMods(result || []);
      setFiltered(result || []);
      setActiveFilter('trending');
    } catch (err) {
      setError(`加载失败: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  async function loadUpdated() {
    setLoading(true);
    setError('');
    try {
      const result = await window.electronAPI.getNexusUpdated('1w');
      setMods(result || []);
      setFiltered(result || []);
      setActiveFilter('updated');
    } catch (err) {
      setError(`加载失败: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearchNexus() {
    if (!search.trim()) return;
    setLoading(true);
    setError('');
    try {
      const result = await window.electronAPI.searchNexusMods(search.trim());
      setMods(result || []);
      setFiltered(result || []);
      setActiveFilter('search');
    } catch (err) {
      setError(`搜索失败: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleTranslate() {
    setLoading(true);
    try {
      const translatedMods = await window.electronAPI.translateNexusMods(mods);
      setMods(translatedMods);
      setFiltered(translatedMods);
      setTranslated(new Set(translatedMods.map((m) => m.id)));
    } catch (err) {
      setError(`翻译失败: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  function openModUrl(url: string) {
    window.open(url, '_blank');
  }

  return (
    <div className="space-y-4">
      <div className="mb-6">
        <h1
          className="glitch font-cyber text-2xl font-black text-white tracking-widest inline-block"
          data-text="NEXUS MOD BROWSER"
        >
          NEXUS MOD BROWSER
        </h1>
        <div className="font-tech text-cyber-cyan text-sm mt-1">浏览并挑选 Cyberpunk 2077 的 Nexus Mods</div>
      </div>

      {apiKeyMissing && (
        <div className="bg-cyber-yellow/10 border border-cyber-yellow clip-corner p-4 mb-4"
        >
          <div className="flex items-center gap-3"
          >
            <i className="fas fa-key text-cyber-yellow"></i>
            <div className="text-sm text-white">
              需要 Nexus API Key 才能浏览。请在 Settings 页面填写，或到
              <a
                href="https://www.nexusmods.com/users/myaccount?tab=api+access"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyber-cyan hover:underline"
              >
                Nexus API 页面
              </a>
              获取。
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={loadTrending}
          className={`btn-cyber px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition ${
            activeFilter === 'trending'
              ? 'bg-cyber-yellow text-cyber-void'
              : 'bg-cyber-surface border border-cyber-border text-gray-400 hover:text-cyber-cyan hover:border-cyber-cyan'
          }`}
        >
          热门
        </button>
        <button
          onClick={loadUpdated}
          className={`btn-cyber px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition ${
            activeFilter === 'updated'
              ? 'bg-cyber-yellow text-cyber-void'
              : 'bg-cyber-surface border border-cyber-border text-gray-400 hover:text-cyber-cyan hover:border-cyber-cyan'
          }`}
        >
          最近更新
        </button>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="搜索 MOD..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchNexus()}
            className="w-64 bg-cyber-surface border border-cyber-border text-white placeholder-gray-600 focus:outline-none focus:border-cyber-cyan clip-corner-sm px-3 py-2 text-sm font-tech"
          />
          <button
            onClick={handleSearchNexus}
            className="btn-cyber bg-cyber-cyan hover:bg-cyan-300 text-cyber-void px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition"
          >
            搜索
          </button>
        </div>
        <button
          onClick={handleTranslate}
          disabled={mods.length === 0}
          className="btn-cyber bg-cyber-surface border border-cyber-border hover:border-cyber-green text-cyber-green disabled:opacity-50 px-4 py-2 clip-corner-sm font-cyber text-xs transition ml-auto"
        >
          <i className="fas fa-language mr-1"></i>
          {translated.size > 0 ? '已翻译' : '一键翻译'}
        </button>
      </div>

      {error && (
        <div className="bg-cyber-pink/10 border border-cyber-pink clip-corner p-3 text-cyber-pink text-sm">
          <i className="fas fa-exclamation-circle mr-2"></i>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <i className="fas fa-spinner fa-spin text-cyber-cyan text-3xl"></i>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-cyber-panel clip-corner border border-cyber-border p-8 text-center text-gray-500">
          <i className="fas fa-search text-4xl mb-4 block"></i>
          暂无 MOD 数据
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((mod) => (
            <NexusModCard
              key={mod.id}
              mod={mod}
              isTranslated={translated.has(mod.id)}
              onOpen={() => openModUrl(mod.modUrl)}
              onDownload={() => onAddDownload(mod.modUrl, `${mod.name}.zip`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NexusModCard({
  mod,
  isTranslated,
  onOpen,
  onDownload,
}: {
  mod: NexusMod;
  isTranslated: boolean;
  onOpen: () => void;
  onDownload: () => void;
}) {
  const displayName = isTranslated && mod.nameZh ? mod.nameZh : mod.name;
  const displaySummary = isTranslated && mod.summaryZh ? mod.summaryZh : mod.summary;

  return (
    <div className="bg-cyber-panel clip-corner border border-cyber-border p-4 hover:border-cyber-cyan transition flex flex-col"
    >
      <div className="flex items-start gap-3 mb-3"
      >
        {mod.thumbnailUrl ? (
          <img
            src={mod.thumbnailUrl}
            alt={mod.name}
            className="w-16 h-16 object-cover clip-corner-sm bg-cyber-surface"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-16 h-16 bg-cyber-surface clip-corner-sm flex items-center justify-center text-cyber-cyan font-cyber font-bold"
          >
            {mod.name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="flex-1 min-w-0"
        >
          <div className="font-cyber font-bold text-white text-sm truncate">{displayName}</div>
          <div className="font-tech text-xs text-cyber-cyan truncate">{mod.author}</div>
          <div className="text-[10px] text-gray-500 mt-1">{mod.category || '未分类'} · v{mod.version || '?'}</div>
        </div>
      </div>

      <p className="text-xs text-gray-400 mb-3 flex-1 line-clamp-3">{displaySummary || '无描述'}</p>

      <div className="flex items-center justify-between text-[10px] text-gray-500 font-tech mb-3"
      >
        <span><i className="fas fa-thumbs-up mr-1"></i>{formatNumber(mod.endorsements)}</span>
        <span><i className="fas fa-download mr-1"></i>{formatNumber(mod.downloads)}</span>
      </div>

      <div className="flex gap-2"
      >
        <button
          onClick={onOpen}
          className="flex-1 btn-cyber bg-cyber-surface border border-cyber-border hover:border-cyber-cyan text-cyber-cyan py-1.5 clip-corner-sm text-[10px] font-cyber transition"
        >
          查看详情
        </button>
        <button
          onClick={onDownload}
          className="flex-1 btn-cyber bg-cyber-cyan hover:bg-cyan-300 text-cyber-void py-1.5 clip-corner-sm text-[10px] font-cyber font-bold transition"
        >
          加入下载
        </button>
      </div>
    </div>
  );
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}
