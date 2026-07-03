/**
 * 文件系统服务
 *
 * 通过 Electron IPC 调用主进程的文件系统操作。
 * 在普通浏览器环境中优雅降级（返回模拟数据）。
 */

// ===== 类型定义 =====

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
}

export interface FileResult {
  content?: string;
  error?: string;
}

export interface FsResult {
  success?: boolean;
  error?: string;
}

export interface StatResult {
  isDirectory: boolean;
  isFile: boolean;
  size: number;
  mtimeMs: number;
  birthtimeMs: number;
}

// ===== Electron API 检测 =====

declare global {
  interface Window {
    electronAPI?: {
      platform: string;
      fs: {
        selectDirectory: () => Promise<string | null>;
        readDir: (dirPath: string) => Promise<FileEntry[] | { error: string }>;
        readFile: (filePath: string) => Promise<FileResult>;
        writeFile: (filePath: string, content: string) => Promise<FsResult>;
        createDir: (dirPath: string) => Promise<FsResult>;
        createFile: (filePath: string) => Promise<FsResult>;
        delete: (targetPath: string) => Promise<FsResult>;
        rename: (oldPath: string, newPath: string) => Promise<FsResult>;
        stat: (targetPath: string) => Promise<StatResult | { error: string }>;
      };
    };
  }
}

export const isElectron = typeof window !== 'undefined' && !!window.electronAPI;

// ===== 文件系统操作 =====

export async function selectDirectory(): Promise<string | null> {
  if (!window.electronAPI) return null;
  return window.electronAPI.fs.selectDirectory();
}

export async function readDir(dirPath: string): Promise<FileEntry[]> {
  if (!window.electronAPI) return [];
  const result = await window.electronAPI.fs.readDir(dirPath);
  // result 可能是 {error: string} 或 FileEntry[]
  if (result && !Array.isArray(result) && typeof (result as any).error === 'string') {
    console.error('readDir error:', (result as any).error);
    return [];
  }
  return Array.isArray(result) ? (result as FileEntry[]) : [];
}

export async function readFile(filePath: string): Promise<FileResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.readFile(filePath);
}

export async function writeFile(filePath: string, content: string): Promise<FsResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.writeFile(filePath, content);
}

export async function createDir(dirPath: string): Promise<FsResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.createDir(dirPath);
}

export async function createFile(filePath: string): Promise<FsResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.createFile(filePath);
}

export async function deleteEntry(targetPath: string): Promise<FsResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.delete(targetPath);
}

export async function renameEntry(oldPath: string, newPath: string): Promise<FsResult> {
  if (!window.electronAPI) return { error: '不在 Electron 环境中' };
  return window.electronAPI.fs.rename(oldPath, newPath);
}

export async function statEntry(targetPath: string): Promise<StatResult | null> {
  if (!window.electronAPI) return null;
  const result = await window.electronAPI.fs.stat(targetPath);
  if ('error' in result) {
    console.error('stat error:', result.error);
    return null;
  }
  return result as StatResult;
}
