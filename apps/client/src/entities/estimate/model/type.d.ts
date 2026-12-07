/**
 * 사용자 타입
 */
export type UserType = "individual" | "corporation";

/**
 * 위치 검색 결과 타입
 */
export interface LocationResult {
  id: string;
  name: string;
  address: string;
  zipCode: string;
  lat: number;
  lng: number;
}
