import { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Table,
  Alert,
  Card,
  Badge,
  Toast,
  ToastContainer,
  Modal,
} from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

interface CellRule {
  id: string;
  name: string;
  sheetName: string;
  cellAddress: string;
  inputKey: string;
  replaceType: "full" | "partial";
  partialPattern?: string;
}

interface InputValue {
  id: string;
  value: string;
}

interface ExcelFile {
  name: string;
  path: string;
  fullPath: string;
}

interface AppliedChange {
  ruleId: string;
  description: string;
  sheetName: string;
  cellAddress: string;
  originalValue: string;
  newValue: string;
  inputKey: string;
}

function App() {
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [excelFiles, setExcelFiles] = useState<ExcelFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ExcelFile | null>(null);
  const [workbookData, setWorkbookData] = useState<any>(null);
  const [inputValues, setInputValues] = useState<InputValue[]>([]);
  const [cellRules, setCellRules] = useState<CellRule[]>([]);
  const [appliedChanges, setAppliedChanges] = useState<AppliedChange[]>([]);
  const [toast, setToast] = useState<{
    show: boolean;
    type: "success" | "danger" | "warning";
    text: string;
  }>({
    show: false,
    type: "success",
    text: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [templates, setTemplates] = useState<{ [key: string]: any }>({});
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const showToast = (type: "success" | "danger" | "warning", text: string) => {
    setToast({ show: true, type, text });

    // 성공 메시지는 3초 후 자동으로 사라짐
    if (type === "success") {
      setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 3000);
    }
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, show: false }));
  };

  const handleShowTemplateModal = () => {
    setShowTemplateModal(true);
  };

  const handleCloseTemplateModal = () => {
    setShowTemplateModal(false);
  };

  const loadSettings = async () => {
    try {
      const settings = await window.electronAPI.loadSettings();
      setSelectedFolder(settings?.selectedFolder || "");
      setTemplates(settings?.templates || {});

      // 기본 설정 로드 (전역 설정)
      setCellRules(settings?.cellRules || []);
      setInputValues(
        settings?.inputValues || [
          { id: "1", value: "" },
          { id: "2", value: "" },
          { id: "3", value: "" },
        ]
      );

      if (settings?.selectedFolder) {
        await loadExcelFiles(settings.selectedFolder);
      }
    } catch (error) {
      console.error("설정 로드 실패:", error);
      // 오류 시 기본값으로 초기화
      setSelectedFolder("");
      setTemplates({});
      setCellRules([]);
      setInputValues([
        { id: "1", value: "" },
        { id: "2", value: "" },
        { id: "3", value: "" },
      ]);
    }
  };

  const saveSettings = async () => {
    try {
      const fileName = selectedFile ? selectedFile.name : "default";
      const templateName = `${fileName}-template`;

      const template = {
        cellRules,
        inputValues,
        fileName,
        lastSaved: new Date().toISOString(),
      };

      // 기존 설정 불러오기
      let existingSettings;
      try {
        existingSettings = await window.electronAPI.loadSettings();
      } catch (error) {
        existingSettings = { templates: {} };
      }

      await window.electronAPI.saveSettings({
        selectedFolder,
        lastUsedFiles: excelFiles.map((f) => f.fullPath),
        templates: {
          ...(existingSettings.templates || {}),
          [templateName]: template,
        },
      });
      showToast("success", `"${fileName}" 템플릿이 저장되었습니다.`);
    } catch (error) {
      showToast("danger", "설정 저장에 실패했습니다.");
    }
  };

  const handleSelectFolder = async () => {
    try {
      const folderPath = await window.electronAPI.selectFolder();
      if (folderPath) {
        setSelectedFolder(folderPath);
        await loadExcelFiles(folderPath);
        await saveSettings();
      }
    } catch (error) {
      showToast("danger", "폴더 선택 중 오류가 발생했습니다.");
    }
  };

  const loadExcelFiles = async (folderPath: string) => {
    try {
      setIsProcessing(true);
      const files = await window.electronAPI.getExcelFiles(folderPath);
      setExcelFiles(files);
      showToast("success", `${files.length}개의 엑셀 파일을 찾았습니다.`);
    } catch (error) {
      showToast("danger", "엑셀 파일 목록 로드에 실패했습니다.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = async (file: ExcelFile) => {
    try {
      setIsProcessing(true);
      const data = await window.electronAPI.readExcelFile(file.fullPath);
      setWorkbookData(data);
      setSelectedFile(file);
      setAppliedChanges([]);

      // 파일별 설정 로드
      await loadFileSettings(file.name);

      showToast("success", `파일 "${file.name}"이 성공적으로 로드되었습니다.`);
    } catch (error) {
      showToast("danger", "파일 로드 중 오류가 발생했습니다.");
    } finally {
      setIsProcessing(false);
    }
  };

  const loadFileSettings = async (fileName: string) => {
    try {
      const settings = await window.electronAPI.loadSettings();
      const templateName = `${fileName}-template`;

      if (settings && settings.templates && settings.templates[templateName]) {
        // 해당 파일의 템플릿이 있으면 로드
        const template = settings.templates[templateName];
        setCellRules(template.cellRules || []);
        setInputValues(
          template.inputValues || [
            { id: "1", value: "" },
            { id: "2", value: "" },
            { id: "3", value: "" },
          ]
        );
        showToast("success", `"${fileName}" 템플릿을 불러왔습니다.`);
      } else {
        // 템플릿이 없으면 기본 설정으로 초기화
        setCellRules([]);
        setInputValues([
          { id: "1", value: "" },
          { id: "2", value: "" },
          { id: "3", value: "" },
        ]);
        showToast(
          "warning",
          `"${fileName}"에 대한 템플릿이 없습니다. 새로 설정해주세요.`
        );
      }
    } catch (error) {
      console.error("파일별 설정 로드 실패:", error);
      // 오류 시 기본 설정으로 초기화
      setCellRules([]);
      setInputValues([
        { id: "1", value: "" },
        { id: "2", value: "" },
        { id: "3", value: "" },
      ]);
    }
  };

  const addInputValue = () => {
    const newId =
      inputValues.length > 0
        ? Math.max(...inputValues.map((input) => parseInt(input.id))) + 1
        : 1;
    const newInput: InputValue = {
      id: newId.toString(),
      value: "",
    };
    setInputValues((prev) => [...prev, newInput]);
  };

  const updateInputValue = (
    id: string,
    field: keyof InputValue,
    value: string
  ) => {
    setInputValues((prev) =>
      prev.map((input) =>
        input.id === id ? { ...input, [field]: value } : input
      )
    );
  };

  const deleteInputValue = (id: string) => {
    const input = inputValues.find((input) => input.id === id);
    if (
      input &&
      window.confirm(
        `"${input.value || "빈 입력값"}" 입력값을 삭제하시겠습니까?`
      )
    ) {
      setInputValues((prev) => prev.filter((input) => input.id !== id));
      showToast(
        "success",
        `"${input.value || "빈 입력값"}" 입력값이 삭제되었습니다.`
      );
    }
  };

  const getInputValue = (value: string): string => {
    const input = inputValues.find((input) => input.value === value);
    return input ? input.value : "";
  };

  const addCellRule = () => {
    const newId =
      cellRules.length > 0
        ? Math.max(...cellRules.map((rule) => parseInt(rule.id))) + 1
        : 1;
    const newRule: CellRule = {
      id: newId.toString(),
      name: "새 규칙",
      sheetName: "Sheet1",
      cellAddress: "A1",
      inputKey: "A",
      replaceType: "full",
    };
    setCellRules((prev) => [...prev, newRule]);
  };

  const updateCellRule = (
    ruleId: string,
    field: keyof CellRule,
    value: string
  ) => {
    setCellRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId ? { ...rule, [field]: value } : rule
      )
    );
  };

  const validateCellAddress = (ruleId: string, value: string) => {
    const upperValue = value.toUpperCase();

    // 영어+숫자 조합이 아닌 경우 경고
    if (upperValue && !/^[A-Z]+\d+$/.test(upperValue)) {
      showToast(
        "danger",
        "셀 주소는 영어+숫자 조합이어야 합니다. (예: A1, B2, AA10)"
      );
      return;
    }

    // 검증 통과 시 대문자로 변환하여 저장
    setCellRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId ? { ...rule, cellAddress: upperValue } : rule
      )
    );
  };

  const deleteCellRule = (ruleId: string) => {
    const rule = cellRules.find((rule) => rule.id === ruleId);
    if (rule && window.confirm(`"${rule.name}" 규칙을 삭제하시겠습니까?`)) {
      setCellRules((prev) => prev.filter((rule) => rule.id !== ruleId));
      showToast("success", `"${rule.name}" 규칙이 삭제되었습니다.`);
    }
  };

  const previewChanges = () => {
    if (!workbookData || !selectedFile) {
      showToast("danger", "먼저 엑셀 파일을 선택해주세요.");
      return;
    }

    if (
      inputValues.length === 0 ||
      inputValues.every((input) => !input.value)
    ) {
      showToast("danger", "최소 하나의 입력값을 입력해주세요.");
      return;
    }

    if (cellRules.length === 0) {
      showToast("danger", "셀 변경 규칙을 먼저 추가해주세요.");
      return;
    }

    try {
      const changes: AppliedChange[] = [];

      cellRules.forEach((rule) => {
        const inputValue = getInputValue(rule.inputKey);
        if (!inputValue) return; // 입력값이 없으면 건너뛰기

        const sheetData = workbookData.sheets[rule.sheetName];
        if (!sheetData) return;

        // 셀 주소를 행과 열로 변환 (A1 -> [0,0], B2 -> [1,1])
        const cellMatch = rule.cellAddress.match(/^([A-Z]+)(\d+)$/);
        if (!cellMatch) return;

        const colStr = cellMatch[1];
        const rowStr = cellMatch[2];

        // 열을 숫자로 변환 (A=0, B=1, ...)
        let col = 0;
        for (let i = 0; i < colStr.length; i++) {
          col = col * 26 + (colStr.charCodeAt(i) - 64);
        }
        col -= 1; // 0-based index

        const row = parseInt(rowStr) - 1; // 0-based index

        // 셀 값 가져오기
        const originalValue = sheetData[row]?.[col] || "";

        let newValue = inputValue;

        if (rule.replaceType === "partial" && rule.partialPattern) {
          // 부분 교체: 패턴을 찾아서 교체
          if (originalValue.includes(rule.partialPattern)) {
            newValue = originalValue.replace(rule.partialPattern, inputValue);
          } else {
            // 패턴이 없으면 원본 값에 추가
            newValue = originalValue + " " + inputValue;
          }
        }

        changes.push({
          ruleId: rule.id,
          description: rule.name,
          sheetName: rule.sheetName,
          cellAddress: rule.cellAddress,
          originalValue: originalValue,
          newValue: newValue,
          inputKey: rule.inputKey,
        });
      });

      setAppliedChanges(changes);
      showToast(
        "success",
        `미리보기 완료: ${changes.length}개 셀이 변경됩니다.`
      );
    } catch (error) {
      showToast("danger", "미리보기 중 오류가 발생했습니다.");
    }
  };

  const applyChanges = async () => {
    if (!workbookData || !selectedFile) {
      showToast("danger", "먼저 엑셀 파일을 선택해주세요.");
      return;
    }

    // 미리보기가 실행되지 않았으면 먼저 실행
    if (appliedChanges.length === 0) {
      previewChanges();
      return;
    }

    try {
      setIsProcessing(true);

      // 변경사항 적용
      const updatedData = { ...workbookData };

      appliedChanges.forEach((change) => {
        const sheetData = updatedData.sheets[change.sheetName];
        if (!sheetData) return;

        const cellMatch = change.cellAddress.match(/^([A-Z]+)(\d+)$/);
        if (!cellMatch) return;

        const colStr = cellMatch[1];
        const rowStr = cellMatch[2];

        let col = 0;
        for (let i = 0; i < colStr.length; i++) {
          col = col * 26 + (colStr.charCodeAt(i) - 64);
        }
        col -= 1;

        const row = parseInt(rowStr) - 1;

        // 행이 없으면 생성
        if (!sheetData[row]) {
          sheetData[row] = [];
        }

        // 셀 값 업데이트
        sheetData[row][col] = change.newValue;
      });

      // 새 파일명 생성 (원본 파일명_수정됨_날짜시간.xlsx)
      const originalName = selectedFile.name.replace(/\.(xlsx|xls)$/i, "");
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, 19);
      const newFileName = `${originalName}_수정됨_${timestamp}.xlsx`;
      const newFilePath = selectedFile.fullPath.replace(
        selectedFile.name,
        newFileName
      );

      // 새 파일로 저장
      await window.electronAPI.saveExcelFile(newFilePath, updatedData);

      // 설정 저장
      await saveSettings();

      showToast(
        "success",
        `변경사항이 적용되어 "${newFileName}" 파일로 저장되었습니다.`
      );
    } catch (error) {
      showToast("danger", "변경사항 적용 중 오류가 발생했습니다.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">엑셀 파일 자동 편집 프로그램</h1>
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={handleShowTemplateModal}
          style={{ width: '40px', height: '40px', padding: '0' }}
        >
          ⚙️
        </Button>
      </div>

      <ToastContainer
        position="top-end"
        className="p-3"
        style={{ zIndex: 1055 }}
      >
        <Toast
          show={toast.show}
          onClose={hideToast}
          delay={toast.type === "success" ? 3000 : undefined}
          autohide={toast.type === "success"}
        >
          <Toast.Header closeButton>
            <strong className="me-auto">
              {toast.type === "success"
                ? "성공"
                : toast.type === "danger"
                ? "오류"
                : "경고"}
            </strong>
          </Toast.Header>
          <Toast.Body>{toast.text}</Toast.Body>
        </Toast>
      </ToastContainer>

      <Row>
        <Col md={6}>
          <Card className="mb-4">
            <Card.Header>
              <h5>1. 폴더 선택</h5>
            </Card.Header>
            <Card.Body>
              <Form.Group className="mb-3">
                <Form.Label>엑셀 파일이 있는 폴더</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control
                    type="text"
                    value={selectedFolder}
                    placeholder="폴더를 선택해주세요"
                    readOnly
                  />
                  <Button variant="primary" onClick={handleSelectFolder}>
                    폴더 선택
                  </Button>
                </div>
              </Form.Group>

              {excelFiles.length > 0 && (
                <Form.Group>
                  <Form.Label>발견된 엑셀 파일</Form.Label>
                  <div className="d-grid gap-2">
                    {excelFiles.map((file) => (
                      <Button
                        key={file.fullPath}
                        variant={
                          selectedFile?.fullPath === file.fullPath
                            ? "primary"
                            : "outline-primary"
                        }
                        onClick={() => handleFileSelect(file)}
                        disabled={isProcessing}
                      >
                        {file.name}
                      </Button>
                    ))}
                  </div>
                </Form.Group>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col md={6}>
          <Card className="mb-4">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5>2. 입력값 설정</h5>
              <Button variant="success" size="sm" onClick={addInputValue}>
                입력값 추가
              </Button>
            </Card.Header>
            <Card.Body style={{ maxHeight: "300px", overflowY: "auto" }}>
              {inputValues.length === 0 ? (
                <p className="text-muted">입력값을 추가해주세요.</p>
              ) : (
                inputValues.map((input, index) => (
                  <div key={input.id} className="mb-3 p-3 border rounded">
                    <div className="d-flex gap-2 align-items-center">
                      <span
                        className="text-muted"
                        style={{ fontSize: "0.8rem", minWidth: "20px" }}
                      >
                        {input.id}
                      </span>
                      <Form.Control
                        type="text"
                        placeholder="입력값 (예: 이름, 나이, 이메일)"
                        value={input.value}
                        onChange={(e) =>
                          updateInputValue(input.id, "value", e.target.value)
                        }
                      />
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => deleteInputValue(input.id)}
                      >
                        삭제
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col>
          <Card className="mb-4">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5>3. 셀 변경 규칙 관리</h5>
              <Button variant="success" size="sm" onClick={addCellRule}>
                규칙 추가
              </Button>
            </Card.Header>
            <Card.Body>
              {cellRules.length === 0 ? (
                <p className="text-muted">셀 변경 규칙을 추가해주세요.</p>
              ) : (
                <Table striped bordered hover>
                  <thead>
                    <tr>
                      <th style={{ width: "40px" }}>#</th>
                      <th>규칙명</th>
                      <th>시트명</th>
                      <th>셀 주소</th>
                      <th>사용 입력값</th>
                      <th>교체 방식 / 패턴</th>
                      <th>작업</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cellRules.map((rule) => (
                      <tr key={rule.id}>
                        <td className="text-center">
                          <span
                            className="text-muted"
                            style={{ fontSize: "0.8rem" }}
                          >
                            {rule.id}
                          </span>
                        </td>
                        <td>
                          <Form.Control
                            type="text"
                            value={rule.name}
                            onChange={(e) =>
                              updateCellRule(rule.id, "name", e.target.value)
                            }
                            size="sm"
                          />
                        </td>
                        <td>
                          <Form.Select
                            value={rule.sheetName}
                            onChange={(e) =>
                              updateCellRule(
                                rule.id,
                                "sheetName",
                                e.target.value
                              )
                            }
                            size="sm"
                          >
                            <option value="">시트 선택</option>
                            {workbookData?.sheetNames?.map(
                              (sheetName: string) => (
                                <option key={sheetName} value={sheetName}>
                                  {sheetName}
                                </option>
                              )
                            )}
                          </Form.Select>
                        </td>
                        <td>
                          <Form.Control
                            type="text"
                            value={rule.cellAddress}
                            onChange={(e) =>
                              updateCellRule(
                                rule.id,
                                "cellAddress",
                                e.target.value
                              )
                            }
                            onBlur={(e) =>
                              validateCellAddress(rule.id, e.target.value)
                            }
                            size="sm"
                            placeholder="A1"
                          />
                        </td>
                        <td>
                          <Form.Select
                            value={rule.inputKey}
                            onChange={(e) =>
                              updateCellRule(
                                rule.id,
                                "inputKey",
                                e.target.value
                              )
                            }
                            size="sm"
                          >
                            <option value="">입력값 선택</option>
                            {inputValues.map((input) => (
                              <option key={input.id} value={input.value}>
                                {input.value || "빈 입력값"}
                              </option>
                            ))}
                          </Form.Select>
                        </td>
                        <td>
                          <Form.Select
                            value={rule.replaceType}
                            onChange={(e) =>
                              updateCellRule(
                                rule.id,
                                "replaceType",
                                e.target.value
                              )
                            }
                            size="sm"
                          >
                            <option value="full">전체 교체</option>
                            <option value="partial">부분 교체</option>
                          </Form.Select>
                          {rule.replaceType === "partial" && (
                            <Form.Control
                              type="text"
                              placeholder="교체할 문구 (예: {VALUE})"
                              value={rule.partialPattern || ""}
                              onChange={(e) =>
                                updateCellRule(
                                  rule.id,
                                  "partialPattern",
                                  e.target.value
                                )
                              }
                              size="sm"
                              className="mt-1"
                            />
                          )}
                        </td>
                        <td>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => deleteCellRule(rule.id)}
                          >
                            삭제
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col>
          <Card className="mb-4">
            <Card.Header>
              <h5>4. 작업 실행</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-flex gap-2 mb-3">
                <Button
                  variant="info"
                  onClick={previewChanges}
                  disabled={!workbookData}
                >
                  미리보기
                </Button>
                <Button
                  variant="success"
                  onClick={applyChanges}
                  disabled={appliedChanges.length === 0 || isProcessing}
                >
                  변경사항 적용 및 복사본 생성
                </Button>
                <Button variant="outline-primary" onClick={saveSettings}>
                  설정 저장
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {appliedChanges.length > 0 && (
        <Row>
          <Col>
            <Card>
              <Card.Header>
                <h5>변경사항 미리보기</h5>
              </Card.Header>
              <Card.Body>
                <Table striped bordered hover>
                  <thead>
                    <tr>
                      <th>설명</th>
                      <th>시트명</th>
                      <th>셀 주소</th>
                      <th>원본 값</th>
                      <th>새 값</th>
                      <th>사용 입력값</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appliedChanges.map((change, index) => (
                      <tr key={index}>
                        <td>{change.description}</td>
                        <td>
                          <Badge bg="info">{change.sheetName}</Badge>
                        </td>
                        <td>
                          <Badge bg="secondary">{change.cellAddress}</Badge>
                        </td>
                        <td className="text-muted">
                          {change.originalValue || "(빈 셀)"}
                        </td>
                        <td className="text-success fw-bold">
                          {change.newValue}
                        </td>
                        <td>
                          <Badge bg="success">{change.inputKey}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <div className="mt-4">
        <h6>사용법:</h6>
        <ol>
          <li>엑셀 파일이 있는 폴더를 선택합니다.</li>
          <li>편집할 엑셀 파일을 선택합니다.</li>
          <li>셀 변경 규칙을 추가합니다.</li>
          <li>입력값 A, B, C를 입력합니다.</li>
          <li>미리보기 및 변경사항 적용을 실행합니다.</li>
        </ol>

        <h6 className="mt-3">주요 기능:</h6>
        <ul>
          <li>
            <strong>외부 폴더 접근</strong>: 컴퓨터의 어느 폴더든 선택하여 엑셀
            파일을 찾을 수 있습니다.
          </li>
          <li>
            <strong>개인별 설정 저장</strong>: 선택한 폴더와 셀 변경 규칙이
            자동으로 저장됩니다.
          </li>
          <li>
            <strong>전체/부분 교체</strong>: 셀 전체를 교체하거나 기존 내용의
            일부만 교체할 수 있습니다.
          </li>
        </ul>
      </div>
    </Container>

    {/* 템플릿 설정 모달 */}
    <Modal show={showTemplateModal} onHide={handleCloseTemplateModal} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>템플릿 설정 정보</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-3">
          <h6>현재 저장된 템플릿:</h6>
          <pre style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '15px', 
            borderRadius: '5px',
            fontSize: '12px',
            maxHeight: '400px',
            overflowY: 'auto'
          }}>
            {JSON.stringify(templates, null, 2)}
          </pre>
        </div>
        <div className="mb-3">
          <h6>현재 파일 설정:</h6>
          <pre style={{ 
            backgroundColor: '#e9ecef', 
            padding: '15px', 
            borderRadius: '5px',
            fontSize: '12px',
            maxHeight: '200px',
            overflowY: 'auto'
          }}>
            {JSON.stringify({
              selectedFile: selectedFile?.name || '없음',
              inputValues,
              cellRules
            }, null, 2)}
          </pre>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleCloseTemplateModal}>
          닫기
        </Button>
              </Modal.Footer>
      </Modal>
    </>
  );
}

export default App;
