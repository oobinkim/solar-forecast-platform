/** 문의사항 구분값 (so_inquiry_type)
 * 지붕임대 태양광 → SELF_CONSUMPTION
 * RE100 리스 → RE100
 * RPS 발전사업 → POWER_GEN
 * 지원사업(건물, 지붕, 금융) → GOV_SUPPORT
 * 단순 문의 → ETC
 */

type INQUIRY_TYPE =
  | "SELF_CONSUMPTION"
  | "RE100"
  | "POWER_GEN"
  | "GOV_SUPPORT"
  | "ETC";

interface INQUIRY_REQUEST {
  readonly so_inquiry_type: INQUIRY_TYPE;
  readonly so_business_name: string;
  readonly so_user_name: string;
  readonly so_password: string;
  readonly so_user_phone: string;
  readonly so_user_email: string;
  readonly so_user_zip_code: string;
  readonly so_user_address1: string;
  readonly so_user_address2: string;
  readonly so_inquiry_content: string; // 50자
  readonly so_created_at: Date;
  readonly so_updated_at: Date;
}

interface INQUIRY_RESPONSE_ITEM {
  readonly so_inquiry_id: string; // 5자리
  readonly so_inquiry_type: INQUIRY_TYPE;
  readonly so_business_name: string;
  readonly so_user_name: string;
  readonly so_password: string;
  readonly so_user_phone: string;
  readonly so_user_email: string;
  readonly so_user_zip_code: string;
  readonly so_user_address1: string;
  readonly so_user_address2: string;
  readonly so_inquiry_content: string; // 50자
  readonly so_created_at: string; // ISO 8601 문자열
  readonly so_updated_at: string; // ISO 8601 문자열
}

type INQUIRY_RESPONSE_LIST = INQUIRY_RESPONSE_ITEM[];

export type {
  INQUIRY_TYPE,
  INQUIRY_REQUEST,
  INQUIRY_RESPONSE_LIST,
  INQUIRY_RESPONSE_ITEM,
};
