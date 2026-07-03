import { contextBridge, ipcRenderer } from 'electron';

// ===== 文件系统 API（通过 IPC 暴露给渲染进程）=====

const fileSystem = {
  selectDirectory: (): Promise<string | null> =>
    ipcRenderer.invoke('fs:select-directory'),

  readDir: (dirPath: string) =>
    ipcRenderer.invoke('fs:read-dir', dirPath),

  readFile: (filePath: string) =>
    ipcRenderer.invoke('fs:read-file', filePath),

  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('fs:write-file', filePath, content),

  createDir: (dirPath: string) =>
    ipcRenderer.invoke('fs:create-dir', dirPath),

  createFile: (filePath: string) =>
    ipcRenderer.invoke('fs:create-file', filePath),

  delete: (targetPath: string) =>
    ipcRenderer.invoke('fs:delete', targetPath),

  rename: (oldPath: string, newPath: string) =>
    ipcRenderer.invoke('fs:rename', oldPath, newPath),

  stat: (targetPath: string) =>
    ipcRenderer.invoke('fs:stat', targetPath),
};

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  fs: fileSystem,
});
