const { app, BrowserWindow, ipcMain, dialog, desktopCapturer } = require('electron');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow = null;
let nextProcess = null;
let nextServer = null;
let pbProcess = null;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
// ELECTRON_DEV_PORT=3002 → electron:dev:standalone. Sin definir → 3000 (preview server)
const devPort = process.env.ELECTRON_DEV_PORT || '3002';
const prodPort = '3002';

function waitForServer(port, maxAttempts) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get(`http://localhost:${port}/`, (res) => { resolve(); });
      req.on('error', () => {
        if (attempts >= (maxAttempts || 60)) reject(new Error('Server did not start'));
        else setTimeout(check, 500);
      });
      req.setTimeout(2000, () => { req.destroy(); });
    };
    check();
  });
}

function startPocketBase() {
  try {
    const pbBinary = process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase';
    const pbPath = isDev
      ? path.join(__dirname, '..', 'pocket-base', pbBinary)
      : path.join(process.resourcesPath, 'pb', pbBinary);
    const dataDir = path.join(app.getPath('userData'), 'pb-data');

    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    pbProcess = spawn(pbPath, ['serve', '--dir', dataDir], {
      stdio: 'inherit'
    });

    pbProcess.on('error', (err) => {
      console.error('PocketBase failed to start:', err);
    });
  } catch (err) {
    console.error('Error starting PocketBase:', err);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 760,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '..', 'public', 'installer-icon.ico'),
  });

  if (isDev) {
    mainWindow.loadURL(`http://localhost:${devPort}`);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(`http://localhost:${prodPort}`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers
ipcMain.handle('show-save-dialog', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select a folder to save your recordings',
  });
  if (!canceled) {
    return filePaths[0];
  }
  return null;
});

ipcMain.handle('save-recording', async (event, filePath, data) => {
  console.log('Received save-recording IPC:', { filePath, dataLength: data.byteLength });
  try {
    const buffer = Buffer.from(data);
    fs.writeFileSync(filePath, buffer);
    console.log('Recording saved successfully:', filePath);
    return { success: true };
  } catch (error) {
    console.error('Failed to save recording:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-desktop-sources', async () => {
  console.log('Main process: get-desktop-sources IPC invoked.');
  try {
    const sources = await desktopCapturer.getSources({ types: ['window', 'screen'], thumbnailSize: { width: 0, height: 0 } });
    console.log('Main process: Raw desktopCapturer sources:', sources.map(s => ({ id: s.id, name: s.name, type: s.type, display_id: s.display_id })));
    
    const sourcesWithConstraints = sources.map(source => {
      try {
        return {
          id: source.id,
          name: source.name,
          display_id: source.display_id,
          constraints: source.getDisplayMediaConstraints()
        };
      } catch (constraintError) {
        console.warn('Failed to get constraints for source:', source.id, constraintError);
        return {
          id: source.id,
          name: source.name,
          display_id: source.display_id,
          constraints: {
            audio: {
              chromeMediaSource: 'desktop',
              chromeMediaSourceId: source.id,
              autoGainControl: false,
              echoCancellation: false,
              noiseSuppression: false
            }
          }
        };
      }
    });
    
    console.log('Main process: Sources with constraints to be returned:', sourcesWithConstraints);
    return sourcesWithConstraints;
  } catch (error) {
    console.error('Main process: Error getting desktop sources:', error);
    return []; // Return empty array on error to prevent further crashes
  }
});

function startNextServer() {
  return new Promise((resolve, reject) => {
    // En producción, los assets empaquetados están en app.asar, mientras que .next se
    // desempaqueta en app.asar.unpacked por asarUnpack. Usamos rutas distintas para módulo y build.
    const baseDir = isDev
      ? path.join(__dirname, '..')
      : path.join(process.resourcesPath, 'app');
    // node_modules y .next están en resources/app cuando asar está desactivado
    const nextModuleBase = isDev
      ? path.join(__dirname, '..')
      : path.join(process.resourcesPath, 'app');
    try {
      const next = require(path.join(nextModuleBase, 'node_modules', 'next'));
      const nextApp = next({ dev: false, dir: baseDir });
      const handle = nextApp.getRequestHandler();
      nextApp.prepare().then(() => {
        nextServer = http.createServer((req, res) => handle(req, res));
        nextServer.listen(prodPort, () => resolve());
      }).catch(reject);
    } catch (err) {
      reject(err);
    }
  });
}

app.whenReady().then(async () => {
  try {
    startPocketBase();
    if (!isDev) {
      await startNextServer();
    } else {
      await waitForServer(parseInt(devPort), 30).catch(() => {});
    }
    createWindow();
  } catch (err) {
    console.error('Electron startup error:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (nextProcess) {
    nextProcess.kill();
  }
  if (nextServer) {
    nextServer.close();
  }
  if (pbProcess) {
    pbProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

