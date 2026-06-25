import { useState, useEffect } from 'react';
import type { Game, Settings } from '../types';

interface SettingsProps {
  games: Game[];
  activeGame?: Game;
  onSetActiveGame: (id: string) => void;
}

export default function Settings({ games, activeGame, onSetActiveGame }: SettingsProps) {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    const s = await window.electronAPI.getSettings();
    setSettings(s);
  }

  async function updateSetting(key: keyof Settings, value: any) {
    if (!settings) return;
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await window.electronAPI.updateSettings({ [key]: value });
  }

  if (!settings) {
    return (
      <div className="flex items-center justify-center h-full">
        <i className="fas fa-spinner fa-spin text-cyber-cyan text-2xl"></i>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5"
    >
      <div className="mb-6"
      >
        <h1
          className="glitch font-cyber text-2xl font-black text-white tracking-widest inline-block"
          data-text="SYSTEM SETTINGS"
        >
          SYSTEM SETTINGS
        </h1>
      </div>

      <SettingSection title="当前游戏">
        <div className="space-y-2">
          {games.map((game) => (
            <div
              key={game.id}
              onClick={() => onSetActiveGame(game.id)}
              className={`p-3 clip-corner-sm cursor-pointer border transition flex items-center justify-between ${
                activeGame?.id === game.id
                  ? 'bg-cyber-surface border-cyber-yellow'
                  : 'bg-cyber-panel border-cyber-border hover:border-cyber-cyan'
              }`}
            >
              <div>
                <div className="text-white font-cyber">{game.name}</div>
                <div className="text-xs text-gray-500 font-tech">{game.installPath}</div>
              </div>
              {activeGame?.id === game.id && (
                <span className="text-[10px] bg-cyber-yellow text-cyber-void px-2 py-0.5 clip-corner-sm font-cyber">当前</span>
              )}
            </div>
          ))}
        </div>
      </SettingSection>

      <SettingSection title="常规设置">
        <div className="space-y-4">
          <div className="flex items-center justify-between"
          >
            <div>
              <div className="text-white text-sm">启动时自动扫描游戏</div>
              <div className="text-xs text-gray-500">打开应用时自动扫描本地游戏库</div>
            </div>
            <button
              onClick={() => updateSetting('autoScanOnStartup', !settings.autoScanOnStartup)}
              className={`w-12 h-6 clip-corner-sm transition relative ${
                settings.autoScanOnStartup ? 'bg-cyber-cyan' : 'bg-cyber-surface border border-cyber-border'
              }`}
            >
              <div
                className={`absolute top-0.5 w-5 h-5 bg-white clip-corner-sm transition ${
                  settings.autoScanOnStartup ? 'left-6' : 'left-0.5'
                }`}
              ></div>
            </button>
          </div>

          <div className="flex items-center justify-between"
          >
            <div>
              <div className="text-white text-sm">默认安装方式</div>
              <div className="text-xs text-gray-500">复制（最稳定）或硬链接（节省空间）</div>
            </div>
            <select
              value={settings.defaultInstallMethod}
              onChange={(e) => updateSetting('defaultInstallMethod', e.target.value)}
              className="bg-cyber-surface border border-cyber-border text-white px-3 py-2 clip-corner-sm text-sm focus:outline-none focus:border-cyber-cyan"
            >
              <option value="copy">复制</option>
              <option value="hardlink">硬链接</option>
            </select>
          </div>
        </div>
      </SettingSection>

      <SettingSection title="Nexus Mods">
        <div className="space-y-3">
          <div>
            <div className="text-white text-sm mb-1">Nexus API Key</div>
            <div className="text-xs text-gray-500 mb-2">
              用于浏览和搜索 Nexus Mods。获取地址：
              <a
                href="https://www.nexusmods.com/users/myaccount?tab=api+access"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyber-cyan hover:underline"
              >
                Nexus API Access
              </a>
            </div>
            <input
              type="password"
              value={settings.nexusApiKey || ''}
              onChange={(e) => updateSetting('nexusApiKey', e.target.value)}
              placeholder="输入你的 Nexus API Key..."
              className="w-full bg-cyber-surface border border-cyber-border text-white placeholder-gray-600 focus:outline-none focus:border-cyber-cyan clip-corner-sm px-3 py-2 text-sm font-tech"
            />
          </div>
        </div>
      </SettingSection>

      <SettingSection title="关于">
        <div className="text-sm text-gray-400 space-y-1">
          <p>CyberMod Manager v0.1.0 (Beta)</p>
          <p>轻量级赛博朋克风格 Mod 管理器</p>
          <p className="text-cyber-cyan">当前支持: Cyberpunk 2077</p>
        </div>
      </SettingSection>
    </div>
  );
}

function SettingSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-cyber-panel clip-corner border border-cyber-border p-4"
    >
      <div className="font-cyber font-bold text-white mb-4 border-b border-cyber-border pb-2">{title}</div>
      {children}
    </div>
  );
}
