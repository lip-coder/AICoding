/**
 * Preload script for Electron
 * 使用 CommonJS 格式（Electron 预加载脚本要求）
 */
const { contextBridge, ipcRenderer } = require('electron');

const fileSystem = {
  selectDirectory: () => ipcRenderer.invoke('fs:select-directory'),
  readDir: (dirPath) => ipcRenderer.invoke('fs:read-dir', dirPath),
  readFile: (filePath) => ipcRenderer.invoke('fs:read-file', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('fs:write-file', filePath, content),
  createDir: (dirPath) => ipcRenderer.invoke('fs:create-dir', dirPath),
  createFile: (filePath) => ipcRenderer.invoke('fs:create-file', filePath),
  delete: (targetPath) => ipcRenderer.invoke('fs:delete', targetPath),
  rename: (oldPath, newPath) => ipcRenderer.invoke('fs:rename', oldPath, newPath),
  stat: (targetPath) => ipcRenderer.invoke('fs:stat', targetPath),
};

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  fs: fileSystem,
});
