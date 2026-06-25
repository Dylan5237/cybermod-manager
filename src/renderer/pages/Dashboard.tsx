import type { Game, Mod, Conflict } from '../types';

interface DashboardProps {
  activeGame?: Game;
  mods: Mod[];
  conflicts: Conflict[];
  onInstallMod: () => void;
  onScanConflicts: () => void;
  onApplyLocalization: () => void;
  onScanExistingMods: () => void;
}

export default function Dashboard({
  activeGame,
  mods,
  conflicts,
  onInstallMod,
  onScanConflicts,
  onApplyLocalization,
  onScanExistingMods,
}: DashboardProps) {
  if (!activeGame) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="text-6xl text-cyber-cyan mb-4">
          <i className="fas fa-gamepad"></i>
        </div>
        <h2 className="font-cyber text-2xl text-white mb-2">未选择游戏</h2>
        <p className="text-gray-500 mb-6">点击左侧“扫描游戏”或“手动添加游戏”开始</p>
      </div>
    );
  }

  const enabledCount = mods.filter((m) => m.status === 'enabled').length;
  const disabledCount = mods.filter((m) => m.status === 'disabled').length;
  const updateCount = 0;

  return (
    <div className="space-y-5">
      <div className="mb-6">
        <h1
          className="glitch font-cyber text-3xl font-black text-white tracking-widest inline-block"
          data-text={`${activeGame.name.toUpperCase()} // DASHBOARD`}
        >
          {activeGame.name.toUpperCase()} // DASHBOARD
        </h1>
        <div className="font-tech text-cyber-cyan text-sm mt-1">
          游戏路径: {activeGame.installPath} · 平台: {activeGame.platform.toUpperCase()}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard value={mods.length} label="已安装 MOD" color="cyan" />
        <StatCard value={updateCount} label="待更新" color="yellow" />
        <StatCard value={conflicts.length} label="冲突" color="pink" />
        <StatCard value={enabledCount} label="运行正常" color="green" />
      </div>

      {conflicts.length > 0 && (
        <div className="bg-cyber-pink/10 border border-cyber-pink clip-corner p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3"
          >
            <i className="fas fa-exclamation-triangle text-cyber-pink"></i>
            <span className="text-white font-tech">检测到 {conflicts.length} 个 MOD 冲突，可能影响游戏稳定性</span>
          </div>
          <button
            onClick={onScanConflicts}
            className="btn-cyber bg-cyber-pink hover:bg-pink-600 text-white px-4 py-2 clip-corner-sm font-cyber text-xs transition"
          >
            查看详情
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4"
      >
        <ActionCard
          icon="fa-download"
          title="安装 MOD"
          description="从本地压缩包安装 Cyberpunk 2077 MOD"
          buttonText="选择文件"
          color="cyan"
          onClick={onInstallMod}
        />
        <ActionCard
          icon="fa-language"
          title="一键汉化"
          description="安装中文汉化补丁"
          buttonText="应用汉化"
          color="yellow"
          onClick={onApplyLocalization}
        />
        <ActionCard
          icon="fa-search"
          title="扫描冲突"
          description="检测已安装 MOD 之间的文件冲突"
          buttonText="开始扫描"
          color="pink"
          onClick={onScanConflicts}
        />
        <ActionCard
          icon="fa-sync-alt"
          title="扫描现有 MOD"
          description="导入 Vortex / MO2 / 手动安装到游戏目录的 MOD"
          buttonText="扫描导入"
          color="green"
          onClick={onScanExistingMods}
        />
      </div>

      <div className="bg-cyber-panel clip-corner border border-cyber-border p-4"
      >
        <div className="font-cyber font-bold text-white mb-3">最近安装的 MOD</div>
        {mods.length === 0 ? (
          <div className="text-gray-500 text-sm text-center py-6">暂无 MOD，点击上方“安装 MOD”开始</div>
        ) : (
          <div className="space-y-2">
            {mods.slice(0, 5).map((mod) => (
              <div
                key={mod.id}
                className="flex items-center justify-between p-3 bg-cyber-surface clip-corner-sm border border-cyber-border"
              >
                <div className="flex items-center gap-3"
                >
                  <div className={`w-2 h-2 rounded-full ${mod.status === 'enabled' ? 'bg-cyber-green' : 'bg-gray-600'}`}></div>
                  <span className="text-white text-sm">{mod.name}</span>
                </div>
                <span className="text-xs text-gray-500 font-tech">{mod.version || '未知版本'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: 'cyan' | 'yellow' | 'pink' | 'green' }) {
  const colorClasses = {
    cyan: 'text-cyber-cyan border-cyber-cyan hover:border-cyber-cyan',
    yellow: 'text-cyber-yellow border-cyber-yellow hover:border-cyber-yellow',
    pink: 'text-cyber-pink border-cyber-pink hover:border-cyber-pink',
    green: 'text-cyber-green border-cyber-green hover:border-cyber-green',
  };

  return (
    <div className={`bg-cyber-panel clip-corner p-4 border border-cyber-border transition ${colorClasses[color]}`}
    >
      <div className={`font-cyber text-3xl font-bold ${color === 'yellow' ? 'text-glow-yellow' : color === 'cyan' ? 'text-glow-cyan' : ''}`}>
        {value}
      </div>
      <div className="font-tech text-xs mt-1 opacity-80">{label}</div>
    </div>
  );
}

function ActionCard({
  icon,
  title,
  description,
  buttonText,
  color,
  onClick,
}: {
  icon: string;
  title: string;
  description: string;
  buttonText: string;
  color: 'cyan' | 'yellow' | 'pink' | 'green';
  onClick: () => void;
}) {
  const colorMap = {
    cyan: { bg: 'bg-cyber-cyan', text: 'text-cyber-void', border: 'border-cyber-cyan', icon: 'text-cyber-cyan' },
    yellow: { bg: 'bg-cyber-yellow', text: 'text-cyber-void', border: 'border-cyber-yellow', icon: 'text-cyber-yellow' },
    pink: { bg: 'bg-cyber-pink', text: 'text-white', border: 'border-cyber-pink', icon: 'text-cyber-pink' },
    green: { bg: 'bg-cyber-green', text: 'text-cyber-void', border: 'border-cyber-green', icon: 'text-cyber-green' },
  };

  const c = colorMap[color];

  return (
    <div className="bg-cyber-panel clip-corner border border-cyber-border p-4 hover:border-opacity-80 transition"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3"
        >
          <i className={`fas ${icon} ${c.icon} text-xl`}></i>
          <div className="font-cyber font-bold text-white">{title}</div>
        </div>
      </div>
      <p className="text-gray-500 text-sm mb-4">{description}</p>
      <button
        onClick={onClick}
        className={`btn-cyber ${c.bg} hover:opacity-90 ${c.text} px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition w-full`}
      >
        {buttonText}
      </button>
    </div>
  );
}
