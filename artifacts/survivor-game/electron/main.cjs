'use strict';

const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

const isDev = !app.isPackaged;
const DEV_PORT = process.env.PORT || 5173;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    title: 'Auto-Survivor Roguelike',
    backgroundColor: '#111118',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.maximize();
  Menu.setApplicationMenu(null);

  if (isDev) {
    win.loadURL(`http://localhost:${DEV_PORT}`);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'public', 'index.html'));
  }

  win.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
