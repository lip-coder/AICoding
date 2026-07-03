import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs/promises';
import http from 'http';
import { fileURLToPath } from 'url';
import { createReadStream } from 'fs';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== IPC Handlers: File System =====

/** 选择文件夹对话框 */
ipcMain.handle('fs:select-directory', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
    title: '选择工作区文件夹',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

/** 读取目录内容 */
ipcMain.handle('fs:read-dir', async (_event, dirPath: string) => {
  try {
    // 规范化路径（处理 Windows 反斜杠/混合格式）
    const normalized = path.normalize(dirPath);
    console.log('[fs:read-dir] Reading:', normalized);
    const entries = await fs.readdir(normalized, { withFileTypes: true });
    const result = entries
      .map((e) => ({
        name: e.name,
        path: path.join(normalized, e.name),
        isDirectory: e.isDirectory(),
        isFile: e.isFile(),
      }))
      .sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
    console.log(`[fs:read-dir] Found ${result.length} entries:`, result.map(e => e.name).join(', '));
    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 读取文件内容（文本） */
ipcMain.handle('fs:read-file', async (_event, filePath: string) => {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return { content };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 写入文件内容 */
ipcMain.handle('fs:write-file', async (_event, filePath: string, content: string) => {
  try {
    const normalized = path.normalize(filePath);
    console.log(`[fs:write-file] Writing ${content.length} bytes to:`, normalized);
    await fs.writeFile(normalized, content, 'utf-8');
    console.log('[fs:write-file] Success');
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    console.error('[fs:write-file] Error:', msg);
    return { error: msg };
  }
});

/** 创建文件夹 */
ipcMain.handle('fs:create-dir', async (_event, dirPath: string) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 创建文件 */
ipcMain.handle('fs:create-file', async (_event, filePath: string) => {
  try {
    const normalized = path.normalize(filePath);
    console.log('[fs:create-file] Creating:', normalized);
    await fs.writeFile(normalized, '', 'utf-8');
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 删除文件或文件夹 */
ipcMain.handle('fs:delete', async (_event, targetPath: string) => {
  try {
    const stat = await fs.stat(targetPath);
    if (stat.isDirectory()) {
      await fs.rm(targetPath, { recursive: true, force: true });
    } else {
      await fs.unlink(targetPath);
    }
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 重命名/移动文件或文件夹 */
ipcMain.handle('fs:rename', async (_event, oldPath: string, newPath: string) => {
  try {
    await fs.rename(oldPath, newPath);
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

/** 获取文件/文件夹的 stat 信息 */
ipcMain.handle('fs:stat', async (_event, targetPath: string) => {
  try {
    const stat = await fs.stat(targetPath);
    return {
      isDirectory: stat.isDirectory(),
      isFile: stat.isFile(),
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      birthtimeMs: stat.birthtimeMs,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { error: msg };
  }
});

// ===== Electron Window =====

const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const DEV_PORT = 5173;

/** 尝试连接 Vite dev server，返回是否成功 */
async function tryConnectDevServer(): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${DEV_PORT}`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => { req.destroy(); resolve(false); });
  });
}

/** 简单的静态文件服务器（生产模式 fallback） */
function startStaticServer(distDir: string, port: number): Promise<string> {
  return new Promise((resolve) => {
    const mimeTypes: Record<string, string> = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
    };

    const server = http.createServer((req, res) => {
      let filePath = path.join(distDir, req.url === '/' ? 'index.html' : req.url || 'index.html');
      const ext = path.extname(filePath);
      const contentType = mimeTypes[ext] || 'application/octet-stream';

      if (!existsSync(filePath)) {
        // SPA fallback: serve index.html for non-file routes
        filePath = path.join(distDir, 'index.html');
      }

      try {
        const content = createReadStream(filePath);
        res.writeHead(200, { 'Content-Type': contentType });
        content.pipe(res);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });

    server.listen(port, () => {
      resolve(`http://localhost:${port}`);
    });
  });
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
    backgroundColor: '#f5f5f5',
  });

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });

  // 捕获渲染进程错误
  win.webContents.on('console-message', (_event, level, message) => {
    console.log(`[Renderer] ${message}`);
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[AIcoding] Failed to load ${validatedURL}: ${errorCode} - ${errorDescription}`);
  });

  // 尝试加载页面：1) Vite dev server  2) 内嵌静态服务器  3) file://
  if (VITE_DEV_SERVER_URL) {
    console.log('[AIcoding] Loading from dev server (env):', VITE_DEV_SERVER_URL);
    win.loadURL(VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    const devServerAvailable = await tryConnectDevServer();
    if (devServerAvailable) {
      const url = `http://localhost:${DEV_PORT}`;
      console.log('[AIcoding] Loading from dev server (detected):', url);
      win.loadURL(url);
      win.webContents.openDevTools();
    } else {
      // 尝试使用内嵌静态服务器
      const distDir = path.resolve(__dirname, '../dist');
      if (existsSync(distDir)) {
        const staticPort = DEV_PORT + 1;
        const staticUrl = await startStaticServer(distDir, staticPort);
        console.log('[AIcoding] Loading from static server:', staticUrl);
        win.loadURL(staticUrl);
      } else {
        console.error('[AIcoding] dist directory not found at:', distDir);
      }
    }
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(createWindow);
