import { ipcMain, dialog, app, BrowserWindow } from "electron";
import path from "path";
import fs from "fs/promises";
import http from "http";
import { fileURLToPath } from "url";
import { existsSync, createReadStream } from "fs";
const __filename$1 = fileURLToPath(import.meta.url);
const __dirname$1 = path.dirname(__filename$1);
ipcMain.handle("fs:select-directory", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    title: "选择工作区文件夹"
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});
ipcMain.handle("fs:read-dir", async (_event, dirPath) => {
  try {
    const normalized = path.normalize(dirPath);
    console.log("[fs:read-dir] Reading:", normalized);
    const entries = await fs.readdir(normalized, { withFileTypes: true });
    const result = entries.map((e) => ({
      name: e.name,
      path: path.join(normalized, e.name),
      isDirectory: e.isDirectory(),
      isFile: e.isFile()
    })).sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
    console.log(`[fs:read-dir] Found ${result.length} entries:`, result.map((e) => e.name).join(", "));
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:read-file", async (_event, filePath) => {
  try {
    const content = await fs.readFile(filePath, "utf-8");
    return { content };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:write-file", async (_event, filePath, content) => {
  try {
    const normalized = path.normalize(filePath);
    console.log(`[fs:write-file] Writing ${content.length} bytes to:`, normalized);
    await fs.writeFile(normalized, content, "utf-8");
    console.log("[fs:write-file] Success");
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    console.error("[fs:write-file] Error:", msg);
    return { error: msg };
  }
});
ipcMain.handle("fs:create-dir", async (_event, dirPath) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:create-file", async (_event, filePath) => {
  try {
    const normalized = path.normalize(filePath);
    console.log("[fs:create-file] Creating:", normalized);
    await fs.writeFile(normalized, "", "utf-8");
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:delete", async (_event, targetPath) => {
  try {
    const stat = await fs.stat(targetPath);
    if (stat.isDirectory()) {
      await fs.rm(targetPath, { recursive: true, force: true });
    } else {
      await fs.unlink(targetPath);
    }
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:rename", async (_event, oldPath, newPath) => {
  try {
    await fs.rename(oldPath, newPath);
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
ipcMain.handle("fs:stat", async (_event, targetPath) => {
  try {
    const stat = await fs.stat(targetPath);
    return {
      isDirectory: stat.isDirectory(),
      isFile: stat.isFile(),
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      birthtimeMs: stat.birthtimeMs
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return { error: msg };
  }
});
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const DEV_PORT = 5173;
async function tryConnectDevServer() {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${DEV_PORT}`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(2e3, () => {
      req.destroy();
      resolve(false);
    });
  });
}
function startStaticServer(distDir, port) {
  return new Promise((resolve) => {
    const mimeTypes = {
      ".html": "text/html",
      ".js": "application/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".svg": "image/svg+xml",
      ".ico": "image/x-icon"
    };
    const server = http.createServer((req, res) => {
      let filePath = path.join(distDir, req.url === "/" ? "index.html" : req.url || "index.html");
      const ext = path.extname(filePath);
      const contentType = mimeTypes[ext] || "application/octet-stream";
      if (!existsSync(filePath)) {
        filePath = path.join(distDir, "index.html");
      }
      try {
        const content = createReadStream(filePath);
        res.writeHead(200, { "Content-Type": contentType });
        content.pipe(res);
      } catch {
        res.writeHead(404);
        res.end("Not found");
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
      preload: path.join(__dirname$1, "../electron/preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false,
    backgroundColor: "#f5f5f5"
  });
  win.once("ready-to-show", () => {
    win.show();
    win.focus();
  });
  win.webContents.on("console-message", (_event, level, message) => {
    console.log(`[Renderer] ${message}`);
  });
  win.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[AIcoding] Failed to load ${validatedURL}: ${errorCode} - ${errorDescription}`);
  });
  if (VITE_DEV_SERVER_URL) {
    console.log("[AIcoding] Loading from dev server (env):", VITE_DEV_SERVER_URL);
    win.loadURL(VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    const devServerAvailable = await tryConnectDevServer();
    if (devServerAvailable) {
      const url = `http://localhost:${DEV_PORT}`;
      console.log("[AIcoding] Loading from dev server (detected):", url);
      win.loadURL(url);
      win.webContents.openDevTools();
    } else {
      const distDir = path.resolve(__dirname$1, "../dist");
      if (existsSync(distDir)) {
        const staticPort = DEV_PORT + 1;
        const staticUrl = await startStaticServer(distDir, staticPort);
        console.log("[AIcoding] Loading from static server:", staticUrl);
        win.loadURL(staticUrl);
      } else {
        console.error("[AIcoding] dist directory not found at:", distDir);
      }
    }
  }
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(createWindow);
