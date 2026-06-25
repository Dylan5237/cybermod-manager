// Simple VDF parser for Steam libraryfolders.vdf
export function parseVDF(content: string): Record<string, any> {
  const lines = content.split(/\r?\n/);
  const stack: Record<string, any>[] = [{}];
  let currentKey: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('//')) continue;

    if (line === '{') {
      if (currentKey) {
        const newObj: Record<string, any> = {};
        stack[stack.length - 1][currentKey] = newObj;
        stack.push(newObj);
        currentKey = null;
      }
    } else if (line === '}') {
      stack.pop();
    } else {
      const match = line.match(/^"([^"]+)"\s*"([^"]*)"$/);
      if (match) {
        stack[stack.length - 1][match[1]] = match[2];
      } else {
        const keyMatch = line.match(/^"([^"]+)"$/);
        if (keyMatch) {
          currentKey = keyMatch[1];
        }
      }
    }
  }

  return stack[0];
}

export function extractLibraryFolders(vdf: Record<string, any>): string[] {
  const folders: string[] = [];
  const libObj = vdf['libraryfolders'];
  if (!libObj) return folders;

  for (const key of Object.keys(libObj)) {
    const lib = libObj[key];
    if (typeof lib === 'object' && lib.path) {
      folders.push(lib.path as string);
    }
  }

  return folders;
}
