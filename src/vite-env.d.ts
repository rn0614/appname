/// <reference types="vite/client" />

// Electron API 타입 정의
declare global {
  interface Window {
    electronAPI: {
      // 파일 시스템 관련 API
      selectFolder: () => Promise<string | null>;
      getExcelFiles: (folderPath: string) => Promise<Array<{
        name: string;
        path: string;
        fullPath: string;
      }>>;
      readExcelFile: (filePath: string) => Promise<{
        sheetNames: string[];
        sheets: { [key: string]: any[][] };
      }>;
      saveExcelFile: (filePath: string, data: any) => Promise<boolean>;
      
      // 설정 저장/로드 API
      saveSettings: (settings: any) => Promise<boolean>;
      loadSettings: () => Promise<any>;
      
      // 파일 다운로드 API
      saveFile: (fileName: string, data: ArrayBuffer) => Promise<string | null>;
    };
  }
}

export {};
