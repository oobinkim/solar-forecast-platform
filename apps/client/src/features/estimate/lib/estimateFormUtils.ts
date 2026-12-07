import { useEstimateStore } from "@src/entities";

import type { EstimateFormData, InquiryType } from "../model";

/**
 * 초기 폼 데이터 생성 함수
 * @returns 초기화된 폼 데이터
 */
export function getInitialFormData(): EstimateFormData {
  // Store에서 우편번호와 주소 정보 가져오기
  const store = useEstimateStore.getState();

  return {
    so_inquiry_type: "" as InquiryType,
    so_user_zip_code: store.zipCode || "", // Store의 우편번호 사용
    so_user_address1: store.selectedLocation?.address || "", // 선택된 위치의 주소 사용
    so_user_address2: store.detailedAddress || "", // Store의 상세 주소 사용
    so_customer_type: "CORPORATION" as const,
    so_last_month_electricity_bill: null,
  };
}
