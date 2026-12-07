import type { QuotationData } from "../model";

const STORAGE_KEY = "quotationData";
const STORAGE_VERSION = 2;

interface StorageWrapper {
  version: number;
  data: QuotationData;
  timestamp: number;
}

/**
 * QuotationData 타입 가드
 * localStorage에서 읽은 데이터가 올바른 구조인지 검증
 */
function validateQuotationData(raw: unknown): raw is QuotationData {
  if (!raw || typeof raw !== "object") {
    return false;
  }

  const data = raw as Record<string, unknown>;

  // totalPanels는 필수
  if (typeof data.totalPanels !== "number") {
    return false;
  }

  // location은 null이거나 객체
  if (data.location !== null && typeof data.location !== "object") {
    return false;
  }

  // polygon은 배열
  if (!Array.isArray(data.polygon)) {
    return false;
  }

  // panelLayout은 null이거나 객체
  if (data.panelLayout !== null && typeof data.panelLayout !== "object") {
    return false;
  }

  return true;
}

/**
 * 견적 데이터를 localStorage에 저장
 * 버전 정보와 타임스탬프를 함께 저장
 */
export function saveQuotationData(data: QuotationData): void {
  try {
    const wrapper: StorageWrapper = {
      version: STORAGE_VERSION,
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wrapper));
  } catch (error) {
    console.error("Failed to save quotation data:", error);
    throw error;
  }
}

/**
 * localStorage에서 견적 데이터 로드
 * 버전 체크 및 타입 검증 수행
 * 실패 시 자동으로 데이터 삭제 후 null 반환
 */
export function loadQuotationData(): QuotationData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);

    // 버전 체크
    if (parsed.version !== STORAGE_VERSION) {
      console.warn(
        `Storage version mismatch: expected ${STORAGE_VERSION}, got ${parsed.version}. Clearing data.`
      );
      clearQuotationData();
      return null;
    }

    // 타입 검증
    if (!validateQuotationData(parsed.data)) {
      console.error("Invalid quotation data structure");
      clearQuotationData();
      return null;
    }

    return parsed.data;
  } catch (error) {
    console.error("Failed to load quotation data:", error);
    clearQuotationData();
    return null;
  }
}

/**
 * localStorage에서 견적 데이터 삭제
 */
export function clearQuotationData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear quotation data:", error);
  }
}
