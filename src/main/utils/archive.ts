import fs from 'fs';
import path from 'path';
import AdmZip from 'adm-zip';

export interface ExtractedFile {
  sourcePath: string;
  relativePath: string;
  isDirectory: boolean;
}

export function extractZip(zipPath: string, destDir: string): ExtractedFile[] {
  ensureDir(destDir);
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(destDir, true);

  const files: ExtractedFile[] = [];
  function walk(currentDir: string) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relativePath = path.relative(destDir, fullPath);
      files.push({
        sourcePath: fullPath,
        relativePath: relativePath.replace(/\\/g, '/'),
        isDirectory: entry.isDirectory(),
      });
      if (entry.isDirectory()) {
        walk(fullPath);
      }
    }
  }
  walk(destDir);
  return files;
}

export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function detectRootFolder(files: ExtractedFile[]): string | null {
  if (files.length === 0) return null;
  const dirs = files.filter((f) => f.isDirectory).map((f) => f.relativePath);
  const firstFileDir = path.dirname(files.find((f) => !f.isDirectory)?.relativePath || '');
  if (firstFileDir === '.' || firstFileDir === '') return null;
  const topLevel = firstFileDir.split('/')[0];
  const allInSameTop = files
    .filter((f) => !f.isDirectory)
    .every((f) => f.relativePath.startsWith(`${topLevel}/`));
  return allInSameTop ? topLevel : null;
}
