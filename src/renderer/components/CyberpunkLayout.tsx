import type { Game } from '../types';

interface CyberpunkLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: any) => void;
  games: Game[];
  activeGame?: Game;
  onSetActiveGame: (id: string) => void;
  onScan: () => void;
  onAddManualGame: () => void;
  isScanning: boolean;
  message: { text: string; type: 'success' | 'error' | 'warning' } | null;
}

const TABS = [
  { id: 'dashboard', label: 'DASHBOARD', icon: 'fa-dashboard' },
  { id: 'mods', label: 'MODS', icon: 'fa-cubes' },
  { id: 'nexus', label: 'NEXUS', icon: 'fa-globe' },
  { id: 'downloads', label: 'DOWNLOADS', icon: 'fa-download' },
  { id: 'settings', label: 'SETTINGS', icon: 'fa-cog' },
];

export default function CyberpunkLayout({
  children,
  activeTab,
  onTabChange,
  games,
  activeGame,
  onSetActiveGame,
  onScan,
  onAddManualGame,
  isScanning,
  message,
}: CyberpunkLayoutProps) {
  return (
    <div className="h-screen flex bg-cyber-void scanlines relative">
      {/* Sidebar */}
      <div className="w-64 bg-cyber-panel border-r border-cyber-border flex flex-col shrink-0 z-10">
        {/* Title bar / drag region */}
        <div className="h-14 border-b border-cyber-border flex items-center justify-between px-4 app-drag"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-cyber-yellow clip-corner flex items-center justify-center"
            >
              <span className="font-cyber font-black text-cyber-void text-lg">N</span>
            </div>
            <div>
              <div className="font-cyber font-bold text-white text-sm tracking-wider">CYBERMOD</div>
              <div className="font-tech text-cyber-cyan text-[10px]">MANAGER v0.1.0</div>
            </div>
          </div>
        </div>

        {/* Scan button */}
        <div className="p-3 border-b border-cyber-border">
          <button
            onClick={onScan}
            disabled={isScanning}
            className="btn-cyber w-full bg-cyber-yellow hover:bg-yellow-300 disabled:opacity-50 text-cyber-void font-cyber font-bold py-2.5 clip-corner-sm transition flex items-center justify-center gap-2"
          >
            <i className={`fas ${isScanning ? 'fa-spinner fa-spin' : 'fa-radar'}`}></i>
            {isScanning ? '扫描中...' : '扫描游戏'}
          </button>
        </div>

        {/* Game list */}
        <div className="flex-1 overflow-y-auto cyber-scroll p-2 space-y-1">
          {games.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              <i className="fas fa-gamepad text-2xl mb-2 block"></i>
              未检测到游戏
              <button
                onClick={onAddManualGame}
                className="mt-3 text-cyber-cyan hover:underline text-xs block w-full"
              >
                手动添加
              </button>
            </div>
          ) : (
            games.map((game) => (
              <div
                key={game.id}
                onClick={() => onSetActiveGame(game.id)}
                className={`p-3 clip-corner-sm cursor-pointer transition group ${
                  activeGame?.id === game.id
                    ? 'bg-cyber-surface border-l-2 border-cyber-yellow'
                    : 'hover:bg-cyber-surface/60 border-l-2 border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 clip-corner-sm flex items-center justify-center font-cyber font-bold text-xs ${
                    activeGame?.id === game.id
                      ? 'bg-gradient-to-br from-cyber-yellow to-cyber-cyan text-cyber-void'
                      : 'bg-cyber-surface text-gray-400'
                  }`}
                  >
                    {game.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm font-semibold truncate ${
                      activeGame?.id === game.id ? 'text-cyber-yellow' : 'text-gray-300 group-hover:text-white'
                    }`}
                    >
                      {game.name}
                    </div>
                    <div className="font-tech text-[10px] text-cyber-cyan truncate">
                      {game.platform.toUpperCase()} · {game.installPath}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add game button */}
        <div className="p-3 border-t border-cyber-border">
          <button
            onClick={onAddManualGame}
            className="btn-cyber w-full bg-cyber-surface border border-cyber-border hover:border-cyber-cyan text-cyber-cyan font-cyber py-2 clip-corner-sm transition text-xs"
          >
            <i className="fas fa-plus mr-1"></i> 手动添加游戏
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="h-14 bg-cyber-panel/80 border-b border-cyber-border flex items-center justify-between px-4 shrink-0 backdrop-blur z-10"
        >
          <div className="flex items-center gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-cyber-yellow text-cyber-void'
                    : 'bg-cyber-surface border border-cyber-border text-gray-400 hover:text-cyber-cyan hover:border-cyber-cyan'
                }`}
              >
                <i className={`fas ${tab.icon}`}></i>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 app-no-drag">
            <button
              onClick={() => window.electronAPI.minimizeWindow()}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-cyber-cyan hover:bg-cyber-surface rounded transition"
            >
              <i className="fas fa-minus"></i>
            </button>
            <button
              onClick={() => window.electronAPI.maximizeWindow()}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-cyber-cyan hover:bg-cyber-surface rounded transition"
            >
              <i className="fas fa-square text-[10px]"></i>
            </button>
            <button
              onClick={() => window.electronAPI.closeWindow()}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-cyber-pink hover:bg-cyber-pink/10 rounded transition"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto cyber-scroll p-5 bg-cyber-void relative">
          {children}
        </div>
      </div>

      {/* Toast message */}
      {message && (
        <div
          className={`fixed bottom-6 right-6 px-5 py-3 clip-corner toast-enter z-50 font-tech text-sm border ${
            message.type === 'success'
              ? 'bg-cyber-green/10 border-cyber-green text-cyber-green'
              : message.type === 'error'
              ? 'bg-cyber-pink/10 border-cyber-pink text-cyber-pink'
              : 'bg-cyber-yellow/10 border-cyber-yellow text-cyber-yellow'
          }`}
        >
          <i className={`fas ${
            message.type === 'success' ? 'fa-check-circle' : message.type === 'error' ? 'fa-exclamation-circle' : 'fa-exclamation-triangle'
          } mr-2`}></i>
          {message.text}
        </div>
      )}
    </div>
  );
}
