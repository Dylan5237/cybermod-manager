import fs from 'fs';
import path from 'path';

export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function removeFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error(`Failed to remove file ${filePath}:`, err);
  }
}

export function removeDir(dirPath: string): void {
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch (err) {
    console.error(`Failed to remove dir ${dirPath}:`, err);
  }
}

export function copyFile(src: string, dest: string): void {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

export function hardlinkFile(src: string, dest: string): void {
  ensureDir(path.dirname(dest));
  fs.linkSync(src, dest);
}

export function renameFile(src: string, dest: string): void {
  ensureDir(path.dirname(dest));
  fs.renameSync(src, dest);
}

export function safeRename(filePath: string, suffix: string): string {
  const newPath = `${filePath}${suffix}`;
  if (fs.existsSync(newPath)) {
    fs.unlinkSync(newPath);
  }
  fs.renameSync(filePath, newPath);
  return newPath;
}

export function isWritable(dir: string): boolean {
  try {
    const testFile = path.join(dir, `.write-test-${Date.now()}`);
    fs.writeFileSync(testFile, '');
    fs.unlinkSync(testFile);
    return true;
  } catch {
    return false;
  }
}

export function getFileSize(filePath: string): number {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

export function* walkDir(dir: string): Generator<{ path: string; relativePath: string; isDirectory: boolean }> {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(dir, fullPath);
    if (entry.isDirectory()) {
      yield { path: fullPath, relativePath, isDirectory: true };
      yield* walkDir(fullPath);
    } else {
      yield { path: fullPath, relativePath, isDirectory: false };
    }
  }
}
