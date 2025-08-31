import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs-extra';
import Store from 'electron-store';
import * as XLSX from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = process.env.NODE_ENV === 'development';

// 설정 저장소 초기화
const store = new Store();

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  // Content Security Policy 설정
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' http://localhost:*;"
        ]
      }
    });
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// IPC 핸들러들
ipcMain.handle('dialog:selectFolder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('files:getExcelFiles', async (event, folderPath) => {
  try {
    const files = await fs.readdir(folderPath);
    const excelFiles = files.filter(file => 
      file.toLowerCase().endsWith('.xlsx') || file.toLowerCase().endsWith('.xls')
    );
    
    return excelFiles.map(file => ({
      name: file,
      path: path.join(folderPath, file),
      fullPath: path.join(folderPath, file)
    }));
  } catch (error) {
    console.error('Error reading folder:', error);
    throw error;
  }
});

ipcMain.handle('files:readExcelFile', async (event, filePath) => {
  try {
    const buffer = await fs.readFile(filePath);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    
    // 워크북을 JSON으로 변환하여 전송
    const sheets = {};
    workbook.SheetNames.forEach(sheetName => {
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      sheets[sheetName] = jsonData;
    });
    
    return {
      sheetNames: workbook.SheetNames,
      sheets: sheets
    };
  } catch (error) {
    console.error('Error reading Excel file:', error);
    throw error;
  }
});

ipcMain.handle('files:saveExcelFile', async (event, filePath, data) => {
  try {
    const workbook = XLSX.utils.book_new();
    
    // 각 시트 데이터를 워크시트로 변환
    Object.keys(data.sheets).forEach(sheetName => {
      const sheetData = data.sheets[sheetName];
      const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    });
    
    // 파일 저장
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    await fs.writeFile(filePath, buffer);
    
    return true;
  } catch (error) {
    console.error('Error saving Excel file:', error);
    throw error;
  }
});

ipcMain.handle('settings:save', async (event, settings) => {
  try {
    store.set('userSettings', settings);
    return true;
  } catch (error) {
    console.error('Error saving settings:', error);
    throw error;
  }
});

ipcMain.handle('settings:load', async () => {
  try {
    return store.get('userSettings', {
      selectedFolder: '',
      cellRules: [],
      lastUsedFiles: []
    });
  } catch (error) {
    console.error('Error loading settings:', error);
    throw error;
  }
});

ipcMain.handle('files:saveFile', async (event, fileName, data) => {
  try {
    const result = await dialog.showSaveDialog({
      defaultPath: fileName,
      filters: [
        { name: 'Excel Files', extensions: ['xlsx'] }
      ]
    });
    
    if (!result.canceled) {
      const buffer = Buffer.from(data);
      await fs.writeFile(result.filePath, buffer);
      return result.filePath;
    }
    return null;
  } catch (error) {
    console.error('Error saving file:', error);
    throw error;
  }
});

app.whenReady().then(createWindow);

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