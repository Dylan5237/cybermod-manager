import type { Game, Mod, Conflict } from '../types';

interface ModListProps {
  activeGame?: Game;
  mods: Mod[];
  conflicts: Conflict[];
  onInstallMod: () => void;
  onToggleMod: (modId: string, enabled: boolean) => void;
  onUninstallMod: (modId: string) => void;
  onScanConflicts: () => void;
  onScanExistingMods: () => void;
}

export default function ModList({
  activeGame,
  mods,
  conflicts,
  onInstallMod,
  onToggleMod,
  onUninstallMod,
  onScanConflicts,
  onScanExistingMods,
}: ModListProps) {
  if (!activeGame) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <h2 className="font-cyber text-2xl text-white mb-2">请先选择游戏</h2>
      </div>
    );
  }

  const conflictModIds = new Set<string>();
  conflicts.forEach((c) => {
    conflictModIds.add(c.modId1);
    conflictModIds.add(c.modId2);
  });

  return (
    <div className="space-y-4"
    >
      <div className="flex items-center justify-between"
      >
        <div>
          <h1
            className="glitch font-cyber text-2xl font-black text-white tracking-widest inline-block"
            data-text="MOD DATABASE"
          >
            MOD DATABASE
          </h1>
          <div className="font-tech text-cyber-cyan text-sm mt-1">
            {mods.length} 个 MOD · {conflicts.length} 个冲突
          </div>
        </div>
        <div className="flex gap-2"
        >
          <button
            onClick={onScanConflicts}
            className="btn-cyber bg-cyber-surface border border-cyber-border hover:border-cyber-pink text-cyber-pink px-4 py-2 clip-corner-sm font-cyber text-xs transition"
          >
            <i className="fas fa-search mr-1"></i> 扫描冲突
          </button>
          <button
            onClick={onScanExistingMods}
            className="btn-cyber bg-cyber-surface border border-cyber-border hover:border-cyber-green text-cyber-green px-4 py-2 clip-corner-sm font-cyber text-xs transition"
          >
            <i className="fas fa-sync-alt mr-1"></i> 扫描现有 MOD
          </button>
          <button
            onClick={onInstallMod}
            className="btn-cyber bg-cyber-cyan hover:bg-cyan-300 text-cyber-void px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition"
          >
            <i className="fas fa-plus mr-1"></i> 安装 MOD
          </button>
        </div>
      </div>

      {mods.length === 0 ? (
        <div className="bg-cyber-panel clip-corner border border-cyber-border p-8 text-center"
        >
          <i className="fas fa-cubes text-4xl text-cyber-cyan mb-4 block"></i>
          <div className="font-cyber text-white text-lg mb-2">暂无 MOD</div>
          <p className="text-gray-500 mb-4">点击右上角安装新 MOD，或扫描已存在的 MOD</p>
          <div className="flex gap-2 justify-center">
            <button
              onClick={onInstallMod}
              className="btn-cyber bg-cyber-cyan hover:bg-cyan-300 text-cyber-void px-6 py-2 clip-corner-sm font-cyber font-bold text-sm transition"
            >
              安装 MOD
            </button>
            <button
              onClick={onScanExistingMods}
              className="btn-cyber bg-cyber-green hover:bg-green-400 text-cyber-void px-6 py-2 clip-corner-sm font-cyber font-bold text-sm transition"
            >
              扫描现有 MOD
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {mods.map((mod) => (
            <ModCard
              key={mod.id}
              mod={mod}
              hasConflict={conflictModIds.has(mod.id)}
              onToggle={onToggleMod}
              onUninstall={onUninstallMod}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ModCard({
  mod,
  hasConflict,
  onToggle,
  onUninstall,
}: {
  mod: Mod;
  hasConflict: boolean;
  onToggle: (id: string, enabled: boolean) => void;
  onUninstall: (id: string) => void;
}) {
  const initials = mod.name.slice(0, 2).toUpperCase();
  const isEnabled = mod.status === 'enabled';

  return (
    <div
      className={`bg-cyber-panel clip-corner border p-4 hover:border-cyber-cyan transition group relative overflow-hidden ${
        hasConflict ? 'border-cyber-pink' : 'border-cyber-border'
      }`}
    >
      <div className="absolute top-0 right-0 w-16 h-16 bg-cyber-cyan/5 clip-corner"></div>

      <div className="flex items-start justify-between mb-3 relative"
      >
        <div className="w-12 h-12 bg-gradient-to-br from-cyber-yellow to-cyber-cyan clip-corner flex items-center justify-center text-cyber-void font-cyber font-bold"
        >
          {initials}
        </div>
        <div className="flex gap-1"
        >
          {hasConflict && (
            <span className="text-[10px] bg-cyber-pink/20 text-cyber-pink px-2 py-0.5 clip-corner-sm font-tech">冲突</span>
          )}
          <span
            className={`text-[10px] px-2 py-0.5 clip-corner-sm font-tech ${
              isEnabled
                ? 'bg-cyber-green/20 text-cyber-green'
                : 'bg-gray-700 text-gray-300'
            }`}
          >
            {isEnabled ? '已启用' : '已禁用'}
          </span>
        </div>
      </div>

      <div className="font-cyber font-bold text-white mb-1 truncate">{mod.name}</div>
      <div className="font-tech text-xs text-cyber-cyan mb-3">
        {mod.category || '未分类'} · {mod.version || '未知版本'}
      </div>

      {mod.description && (
        <div className="text-xs text-gray-500 mb-3 line-clamp-2">{mod.description}</div>
      )}

      <div className="mt-3 pt-3 border-t border-cyber-border flex gap-2 opacity-0 group-hover:opacity-100 transition"
      >
        <button
          onClick={() => onToggle(mod.id, !isEnabled)}
          className={`flex-1 py-1.5 clip-corner-sm text-[10px] font-cyber transition ${
            isEnabled
              ? 'bg-cyber-surface hover:bg-cyber-pink text-gray-300 hover:text-white'
              : 'bg-cyber-green/20 hover:bg-cyber-green text-cyber-green hover:text-cyber-void'
          }`}
        >
          {isEnabled ? '禁用' : '启用'}
        </button>
        <button
          onClick={() => onUninstall(mod.id)}
          className="flex-1 bg-cyber-surface hover:bg-cyber-red text-gray-300 hover:text-white py-1.5 clip-corner-sm text-[10px] font-cyber transition"
        >
          卸载
        </button>
      </div>
    </div>
  );
}
