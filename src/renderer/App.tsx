import { useState, useEffect } from 'react';
import CyberpunkLayout from './components/CyberpunkLayout';
import Dashboard from './pages/Dashboard';
import ModList from './pages/ModList';
import DownloadQueue from './pages/DownloadQueue';
import Settings from './pages/Settings';
import type { Game, Mod, DownloadTask, Conflict } from './types';

import NexusBrowser from './pages/NexusBrowser';

type Tab = 'dashboard' | 'mods' | 'nexus' | 'downloads' | 'settings';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [games, setGames] = useState<Game[]>([]);
  const [activeGame, setActiveGame] = useState<Game | undefined>(undefined);
  const [mods, setMods] = useState<Mod[]>([]);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [downloads, setDownloads] = useState<DownloadTask[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'warning' } | null>(null);

  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    if (activeGame) {
      loadMods(activeGame.id);
      loadConflicts(activeGame.id);
    }
  }, [activeGame]);

  async function init() {
    await window.electronAPI.initDatabase();
    const savedGames = await window.electronAPI.listGames();
    setGames(savedGames);
    const active = await window.electronAPI.getActiveGame();
    setActiveGame(active);
    if (active) {
      loadMods(active.id);
      loadConflicts(active.id);
    }
    loadDownloads();
  }

  async function loadMods(gameId: string) {
    const list = await window.electronAPI.listMods(gameId);
    setMods(list);
  }

  async function loadConflicts(gameId: string) {
    const list = await window.electronAPI.listConflicts(gameId);
    setConflicts(list);
  }

  async function loadDownloads() {
    const list = await window.electronAPI.listDownloads();
    setDownloads(list);
  }

  async function handleScan() {
    setIsScanning(true);
    try {
      const result = await window.electronAPI.scanGames();
      for (const game of result.games) {
        await window.electronAPI.addManualGame(game.installPath);
      }
      const updated = await window.electronAPI.listGames();
      setGames(updated);
      if (!activeGame && updated.length > 0) {
        await handleSetActiveGame(updated[0].id);
      }
      if (result.errors.length > 0) {
        showMessage(result.errors.join('; '), 'warning');
      } else {
        showMessage(`扫描完成，发现 ${result.games.length} 个游戏`, 'success');
      }
    } catch (err) {
      showMessage(`扫描失败: ${(err as Error).message}`, 'error');
    } finally {
      setIsScanning(false);
    }
  }

  async function handleSetActiveGame(id: string) {
    const game = await window.electronAPI.setActiveGame(id);
    setActiveGame(game);
  }

  async function handleAddManualGame() {
    const dir = await window.electronAPI.selectGameDir();
    if (!dir) return;
    const game = await window.electronAPI.addManualGame(dir);
    if (game) {
      const updated = await window.electronAPI.listGames();
      setGames(updated);
      await handleSetActiveGame(game.id);
      showMessage('游戏添加成功', 'success');
    } else {
      showMessage('无效的游戏目录', 'error');
    }
  }

  async function handleInstallMod() {
    const result = await window.electronAPI.installModFromFile();
    if (result.success) {
      if (activeGame) await loadMods(activeGame.id);
      showMessage('MOD 安装成功', 'success');
    } else if (result.error !== '用户取消') {
      showMessage(result.error, 'error');
    }
  }

  async function handleToggleMod(modId: string, enabled: boolean) {
    await window.electronAPI.toggleMod(modId, enabled);
    if (activeGame) await loadMods(activeGame.id);
  }

  async function handleUninstallMod(modId: string) {
    await window.electronAPI.uninstallMod(modId);
    if (activeGame) await loadMods(activeGame.id);
  }

  async function handleScanConflicts() {
    if (!activeGame) return;
    const result = await window.electronAPI.scanConflicts(activeGame.id);
    await loadConflicts(activeGame.id);
    if (result.length === 0) {
      showMessage('未检测到 MOD 冲突', 'success');
    } else {
      showMessage(`检测到 ${result.length} 个 MOD 冲突`, 'warning');
    }
  }

  async function handleScanExistingMods() {
    if (!activeGame) return;
    const result = await window.electronAPI.scanExistingMods();
    if (activeGame) {
      await loadMods(activeGame.id);
      await loadConflicts(activeGame.id);
    }
    if (result.errors.length > 0) {
      showMessage(result.errors.join('; '), 'warning');
    } else {
      showMessage(`扫描完成，导入 ${result.count} 个已有 MOD`, 'success');
    }
  }

  async function handleApplyLocalization() {
    const result = await window.electronAPI.applyLocalization();
    showMessage(result.message, result.success ? 'success' : 'error');
    if (result.success && activeGame) await loadMods(activeGame.id);
  }

  async function handleAddNexusDownload(url: string, filename: string) {
    await window.electronAPI.addDownload(url, filename);
    await loadDownloads();
    showMessage('已加入下载队列（需手动从浏览器下载）', 'success');
  }

  function showMessage(text: string, type: 'success' | 'error' | 'warning') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  return (
    <CyberpunkLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      games={games}
      activeGame={activeGame}
      onSetActiveGame={handleSetActiveGame}
      onScan={handleScan}
      onAddManualGame={handleAddManualGame}
      isScanning={isScanning}
      message={message}
    >
      {activeTab === 'dashboard' && (
        <Dashboard
          activeGame={activeGame}
          mods={mods}
          conflicts={conflicts}
          onInstallMod={handleInstallMod}
          onScanConflicts={handleScanConflicts}
          onApplyLocalization={handleApplyLocalization}
          onScanExistingMods={handleScanExistingMods}
        />
      )}
      {activeTab === 'mods' && (
        <ModList
          activeGame={activeGame}
          mods={mods}
          conflicts={conflicts}
          onInstallMod={handleInstallMod}
          onToggleMod={handleToggleMod}
          onUninstallMod={handleUninstallMod}
          onScanConflicts={handleScanConflicts}
          onScanExistingMods={handleScanExistingMods}
        />
      )}
      {activeTab === 'nexus' && (
        <NexusBrowser onAddDownload={handleAddNexusDownload} />
      )}
      {activeTab === 'downloads' && (
        <DownloadQueue downloads={downloads} onRefresh={loadDownloads} />
      )}
      {activeTab === 'settings' && (
        <Settings games={games} activeGame={activeGame} onSetActiveGame={handleSetActiveGame} />
      )}
    </CyberpunkLayout>
  );
}

export default App;
