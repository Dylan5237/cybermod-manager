import { useState } from 'react';
import type { DownloadTask } from '../types';

interface DownloadQueueProps {
  downloads: DownloadTask[];
  onRefresh: () => void;
}

export default function DownloadQueue({ downloads, onRefresh }: DownloadQueueProps) {
  const [url, setUrl] = useState('');
  const [filename, setFilename] = useState('');

  async function handleAddDownload() {
    if (!url) return;
    await window.electronAPI.addDownload(url, filename || undefined);
    setUrl('');
    setFilename('');
    onRefresh();
  }

  async function handleStart(taskId: string) {
    await window.electronAPI.startDownload(taskId);
    onRefresh();
  }

  const pending = downloads.filter((d) => d.status === 'pending' || d.status === 'downloading');
  const completed = downloads.filter((d) => d.status === 'completed');
  const failed = downloads.filter((d) => d.status === 'failed');

  return (
    <div className="space-y-5"
    >
      <div className="mb-6"
      >
        <h1
          className="glitch font-cyber text-2xl font-black text-white tracking-widest inline-block"
          data-text="DOWNLOAD CENTER"
        >
          DOWNLOAD CENTER
        </h1>
        <div className="font-tech text-cyber-cyan text-sm mt-1">下载队列 · 断点续传 · 自动重试</div>
      </div>

      <div className="bg-cyber-panel clip-corner border border-cyber-border p-4"
      >
        <div className="font-cyber text-white mb-3">添加下载</div>
        <div className="flex gap-2"
        >
          <input
            type="text"
            placeholder="MOD 下载链接..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 bg-cyber-surface border border-cyber-border text-white placeholder-gray-600 focus:outline-none focus:border-cyber-cyan clip-corner-sm px-3 py-2 text-sm font-tech"
          />
          <input
            type="text"
            placeholder="文件名（可选）"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="w-48 bg-cyber-surface border border-cyber-border text-white placeholder-gray-600 focus:outline-none focus:border-cyber-cyan clip-corner-sm px-3 py-2 text-sm font-tech"
          />
          <button
            onClick={handleAddDownload}
            className="btn-cyber bg-cyber-cyan hover:bg-cyan-300 text-cyber-void px-4 py-2 clip-corner-sm font-cyber font-bold text-xs transition"
          >
            添加
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4"
      >
        <DownloadSection title="进行中" tasks={pending} color="cyan" onStart={handleStart} />
        <DownloadSection title="已完成" tasks={completed} color="green" />
        <DownloadSection title="失败" tasks={failed} color="pink" />
      </div>
    </div>
  );
}

function DownloadSection({
  title,
  tasks,
  color,
  onStart,
}: {
  title: string;
  tasks: DownloadTask[];
  color: 'cyan' | 'green' | 'pink';
  onStart?: (id: string) => void;
}) {
  const colorMap = {
    cyan: 'border-cyber-cyan',
    green: 'border-cyber-green',
    pink: 'border-cyber-pink',
  };

  return (
    <div className={`bg-cyber-panel clip-corner border ${colorMap[color]} p-4`}
    >
      <div className="font-cyber font-bold text-white mb-3 flex items-center justify-between"
      >
        {title}
        <span className="font-tech text-xs opacity-70">{tasks.length}</span>
      </div>
      <div className="space-y-2 max-h-96 overflow-y-auto cyber-scroll"
      >
        {tasks.length === 0 ? (
          <div className="text-gray-500 text-xs text-center py-4">无任务</div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="p-3 bg-cyber-surface clip-corner-sm border border-cyber-border"
            >
              <div className="flex items-center justify-between mb-2"
              >
                <span className="text-sm text-white truncate flex-1">{task.filename || '未命名'}</span>
                <span className="text-[10px] text-gray-500 font-tech ml-2">{task.status.toUpperCase()}</span>
              </div>
              {task.totalBytes && task.totalBytes > 0 && (
                <div className="w-full bg-cyber-void h-1.5 clip-corner-sm mb-2"
                >
                  <div
                    className="progress-cyber h-1.5 clip-corner-sm"
                    style={{ width: `${Math.round((task.progressBytes / (task.totalBytes || 1)) * 100)}%` }}
                  ></div>
                </div>
              )}
              <div className="flex items-center justify-between"
              >
                <span className="text-[10px] text-cyber-cyan font-tech">
                  {formatBytes(task.progressBytes)} / {task.totalBytes ? formatBytes(task.totalBytes) : '?'}
                </span>
                {task.status === 'pending' && onStart && (
                  <button
                    onClick={() => onStart(task.id)}
                    className="text-[10px] bg-cyber-cyan/20 text-cyber-cyan px-2 py-0.5 clip-corner-sm hover:bg-cyber-cyan hover:text-cyber-void transition"
                  >
                    开始
                  </button>
                )}
              </div>
              {task.error && (
                <div className="text-[10px] text-cyber-pink mt-1 truncate">{task.error}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
