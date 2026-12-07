// 문의 유형 매핑
export const INQUIRY_TYPE_MAP = {
  SELF_CONSUMPTION: "지붕임대 태양광",
  RE100: "RE100",
  POWER_GEN: "RPS 발전사업",
  GOV_SUPPORT: "지원사업 (건물, 지붕, 금융)",
  ETC: "단순 문의",
} as const;

// 문의 유형 타입
export type InquiryType = keyof typeof INQUIRY_TYPE_MAP;

// 기본 문의 폼 데이터 인터페이스
export interface BaseFormData {
  so_inquiry_type: InquiryType;
  so_user_zip_code: string;
  so_user_address1: string;
  so_user_address2: string;
  so_customer_type: "INDIVIDUAL" | "CORPORATION";
  so_last_month_electricity_bill: number | null;
}

export type CorporationFormData = BaseFormData;
export type IndividualFormData = BaseFormData;

// 문의 폼 데이터 유니온 타입
export type EstimateFormData = CorporationFormData | IndividualFormData;

// 문의 생성 응답 타입
export interface Response<T> {
  status: boolean;
  statusCode: number;
  message: string | null;
  data: T;
}

// 문의 생성 데이터 타입
export interface CreateInquiry {
  inquiry_id: string;
  created_at: string;
}

// 문의 생성 응답 타입
export type CreateInquiryResponse = Response<CreateInquiry>;

// 주소 검색 API 응답 타입
export interface AddressSearchResponse {
  status: boolean;
  statusCode: number;
  message: string | null;
  data: {
    results: AddressResult[];
    pagination: {
      page: number;
      size: number;
      total_count: number;
    };
  };
}

// 주소 검색 결과 아이템 타입
export interface AddressResult {
  zip_code: string;
  road_address: string;
  jibun_address: string;
  address1: string;
}

/**
 * 주소 검색 API 응답 타입
 */
export interface AddressSearchResponse {
  status: boolean;
  statusCode: number;
  message: string | null;
  data: {
    results: AddressResult[];
    pagination: {
      page: number;
      size: number;
      total_count: number;
    };
  };
}

/**
 * 주소 검색 결과 아이템 타입
 */
export interface AddressResult {
  zip_code: string;
  road_address: string;
  jibun_address: string;
  address1: string;
}

/**
 * 에러 응답 타입
 */
export interface ErrorResponse {
  data?: {
    so_user_address2?: string;
    [key: string]: unknown;
  };
  error?: string;
  message?: string;
}

/**
 * 선택된 위치 정보 타입
 */
export interface SelectedLocation {
  zipCode?: string;
  address?: string;
}
