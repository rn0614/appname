const { contextBridge, ipcRenderer } = require('electron');

// 렌더러 프로세스에 안전한 API 노출
contextBridge.exposeInMainWorld('electronAPI', {
  // 파일 시스템 관련 API
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  getExcelFiles: (folderPath) => ipcRenderer.invoke('files:getExcelFiles', folderPath),
  readExcelFile: (filePath) => ipcRenderer.invoke('files:readExcelFile', filePath),
  saveExcelFile: (filePath, data) => ipcRenderer.invoke('files:saveExcelFile', filePath, data),
  
  // 설정 저장/로드 API
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  
  // 파일 다운로드 API
  saveFile: (fileName, data) => ipcRenderer.invoke('files:saveFile', fileName, data),
});