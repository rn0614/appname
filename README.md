# 엑셀 파일 자동 편집 프로그램

이 프로그램은 미리 정의된 엑셀 파일의 특정 위치에 있는 문구를 자동으로 바꿔주는 Electron 애플리케이션입니다.

## 주요 기능

- **미리 정의된 엑셀 파일 관리**: `public` 폴더에 있는 엑셀 파일들을 상수로 관리합니다.
- **입력값 기반 자동 편집**: A, B, C 입력값을 받아서 미리 정의된 셀 위치에 자동으로 적용합니다.
- **다중 시트 지원**: 여러 시트가 있는 엑셀 파일을 처리할 수 있습니다.
- **전체/부분 교체 지원**: 셀 전체를 교체하거나 기존 내용의 일부만 교체할 수 있습니다.
- **변경사항 미리보기**: 실제 적용 전에 변경사항을 미리 확인할 수 있습니다.
- **파일 다운로드**: 수정된 엑셀 파일을 새로운 파일로 저장할 수 있습니다.

## 설치 및 실행

### 필수 요구사항
- Node.js (v16 이상)
- npm

### 설치
```bash
npm install
```

### 개발 모드 실행
```bash
# 웹 브라우저에서 실행
npm run dev

# Electron 앱으로 실행
npm run electron-dev
```

### 빌드
```bash
# 프로덕션 빌드
npm run build

# Electron 앱 빌드
npm run electron-build
```

## 사용법

1. **엑셀 파일 선택**
   - 사용 가능한 엑셀 파일 목록에서 편집할 파일을 선택합니다.
   - 현재 `public/sheet.xlsx` 파일이 기본으로 제공됩니다.

2. **입력값 설정**
   - 입력값 A, B, C를 입력합니다 (필요한 것만 입력해도 됩니다).
   - 각 입력값은 미리 정의된 셀 위치에 적용됩니다.

3. **변경사항 확인**
   - "미리보기" 버튼을 클릭하여 변경사항을 확인합니다.
   - 변경사항 목록에서 각 셀의 원본 값과 새 값을 확인할 수 있습니다.

4. **변경사항 적용**
   - "변경사항 적용 및 저장" 버튼을 클릭합니다.
   - 수정된 엑셀 파일이 `[원본파일명]_updated.xlsx` 이름으로 다운로드됩니다.

## 미리 정의된 변경 규칙

현재 프로그램에는 다음과 같은 변경 규칙이 정의되어 있습니다:

| 설명 | 시트명 | 셀 주소 | 사용 입력값 | 교체 방식 | 패턴 |
|------|--------|---------|-------------|-----------|------|
| Sheet1의 A4 셀 전체 교체 | Sheet1 | A4 | A | 전체 교체 | - |
| Sheet2의 A5 셀 전체 교체 | Sheet2 | A5 | B | 전체 교체 | - |
| Sheet5의 A20 셀 부분 교체 | Sheet5 | A20 | C | 부분 교체 | {VALUE} |

### 교체 방식 설명

- **전체 교체**: 셀의 전체 내용을 새로운 값으로 교체합니다.
- **부분 교체**: 기존 내용에서 특정 패턴(예: `{VALUE}`)을 찾아 새로운 값으로 교체합니다.

## 설정 변경

### 새로운 엑셀 파일 추가
`src/App.tsx`의 `EXCEL_FILES` 배열에 새로운 파일을 추가합니다:

```typescript
const EXCEL_FILES = [
  { name: 'sheet.xlsx', path: '/sheet.xlsx', description: '기본 엑셀 파일' },
  { name: 'newfile.xlsx', path: '/newfile.xlsx', description: '새로운 엑셀 파일' }
] as const
```

### 새로운 변경 규칙 추가
`CELL_RULES` 배열에 새로운 규칙을 추가합니다:

```typescript
const CELL_RULES: CellRule[] = [
  // 기존 규칙들...
  {
    id: 'rule4',
    description: '새로운 규칙 설명',
    sheetName: 'Sheet1',
    cellAddress: 'B10',
    inputKey: 'A',
    replaceType: 'full' // 또는 'partial'
  }
]
```

## 기술 스택

- **Frontend**: React 19, TypeScript
- **UI Framework**: React Bootstrap
- **Excel 처리**: SheetJS (xlsx)
- **Desktop App**: Electron
- **Build Tool**: Vite

## 프로젝트 구조

```
src/
├── App.tsx          # 메인 애플리케이션 컴포넌트
├── App.css          # 스타일시트
├── main.tsx         # React 앱 진입점
└── assets/          # 정적 자산

public/
└── sheet.xlsx       # 샘플 엑셀 파일

main.js              # Electron 메인 프로세스
preload.js           # Electron 프리로드 스크립트
```

## 라이선스

MIT License