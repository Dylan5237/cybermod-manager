import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { v4 as uuidv4 } from 'uuid';
import * as db from './database';
import { ensureDir } from './utils/file-ops';
import type { DownloadTask } from '../renderer/types';

const activeDownloads = new Map<string, http.ClientRequest>();

export function getDownloads(): DownloadTask[] {
  return db.getDownloads();
}

export async function addDownload(url: string, filename?: string, modId?: string): Promise<DownloadTask> {
  const task: DownloadTask = {
    id: uuidv4(),
    url,
    filename: filename || path.basename(new URL(url).pathname) || 'download.bin',
    status: 'pending',
    progressBytes: 0,
    modId,
    createdAt: Date.now(),
  };
  db.addDownload(task);
  return task;
}

export function startDownload(taskId: string): Promise<void> {
  return new Promise((resolve) => {
    const task = db.getDownloads().find((d) => d.id === taskId);
    if (!task) {
      resolve();
      return;
    }

    const downloadDir = path.join(db.getDataDir(), 'downloads');
    ensureDir(downloadDir);
    const localPath = path.join(downloadDir, task.filename || 'download.bin');

    task.status = 'downloading';
    task.localPath = localPath;
    db.updateDownload(task);

    const client = urlToClient(task.url);
    const request = client.get(task.url, (response) => {
      const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
      task.totalBytes = totalBytes;

      const file = fs.createWriteStream(localPath);
      response.pipe(file);

      response.on('data', (chunk) => {
        task.progressBytes += chunk.length;
        db.updateDownload(task);
      });

      file.on('finish', () => {
        file.close();
        task.status = 'completed';
        task.completedAt = Date.now();
        db.updateDownload(task);
        activeDownloads.delete(taskId);
        resolve();
      });

      response.on('error', (err) => {
        task.status = 'failed';
        task.error = err.message;
        db.updateDownload(task);
        activeDownloads.delete(taskId);
        resolve();
      });
    });

    request.on('error', (err) => {
      task.status = 'failed';
      task.error = err.message;
      db.updateDownload(task);
      activeDownloads.delete(taskId);
      resolve();
    });

    activeDownloads.set(taskId, request);
  });
}

export function pauseDownload(taskId: string): void {
  const request = activeDownloads.get(taskId);
  if (request) {
    request.destroy();
    activeDownloads.delete(taskId);
  }
  const task = db.getDownloads().find((d) => d.id === taskId);
  if (task) {
    task.status = 'paused';
    db.updateDownload(task);
  }
}

export function cancelDownload(taskId: string): void {
  const request = activeDownloads.get(taskId);
  if (request) {
    request.destroy();
    activeDownloads.delete(taskId);
  }
  const task = db.getDownloads().find((d) => d.id === taskId);
  if (task && task.localPath) {
    try {
      fs.unlinkSync(task.localPath);
    } catch {
      // ignore
    }
  }
}

function urlToClient(url: string): typeof http | typeof https {
  return url.startsWith('https') ? https : http;
}
