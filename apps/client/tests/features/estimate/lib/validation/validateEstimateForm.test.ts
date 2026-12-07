import { describe, expect, it } from "vitest";

import type { CorporationFormData, IndividualFormData } from "@src/features";
import {
  validateCorporationForm,
  validateEstimateForm,
  validateIndividualForm,
} from "@src/features";

/** individual 검증에 필요한 공통 필드만 채운 최소 유효 데이터 */
const createValidCommon = (): Pick<
  IndividualFormData,
  | "so_inquiry_type"
  | "so_inquiry_content"
  | "so_user_name"
  | "so_user_phone"
  | "so_user_email"
  | "so_user_address2"
  | "so_last_month_electricity_bill"
  | "so_personal_info_consent"
> => ({
  so_inquiry_type: "SELF_CONSUMPTION",
  so_inquiry_content: "문의 내용",
  so_user_name: "홍길동",
  so_user_phone: "010-0000-0000",
  so_user_email: "a@b.co",
  so_user_address2: "상세주소",
  so_last_month_electricity_bill: 50000,
  so_personal_info_consent: true,
});

/** IndividualFormData 최소 유효 fixture */
function validIndividualFixture(): IndividualFormData {
  return {
    ...createValidCommon(),
    so_user_zip_code: "",
    so_user_address1: "",
    so_customer_type: "INDIVIDUAL",
  } as IndividualFormData;
}

/** CorporationFormData 최소 유효 fixture */
function validCorporationFixture(): CorporationFormData {
  return {
    ...createValidCommon(),
    so_user_zip_code: "",
    so_user_address1: "",
    so_customer_type: "CORPORATION",
    so_business_name: "주식회사 테스트",
  } as CorporationFormData;
}

describe("validateEstimateForm", () => {
  describe("userType이 individual인 경우", () => {
    it("공통 필드가 모두 올바르면 valid를 반환한다", () => {
      expect(
        validateEstimateForm(validIndividualFixture(), "individual")
      ).toEqual({ isValid: true });
    });

    it("공통 필드 하나라도 잘못되면 invalid를 반환한다", () => {
      const invalid = validIndividualFixture();
      invalid.so_user_name = "";
      expect(validateEstimateForm(invalid, "individual")).toEqual({
        isValid: false,
        invalidKey: "so_user_name",
      });
    });
  });

  describe("userType이 corporation인 경우", () => {
    it("so_business_name과 공통 필드가 모두 올바르면 valid를 반환한다", () => {
      expect(
        validateEstimateForm(validCorporationFixture(), "corporation")
      ).toEqual({ isValid: true });
    });

    it("so_business_name이 없으면 invalid를 반환한다", () => {
      const invalid = validCorporationFixture();
      invalid.so_business_name = "";
      expect(validateEstimateForm(invalid, "corporation")).toEqual({
        isValid: false,
        invalidKey: "so_business_name",
      });
    });

    it("공통 필드가 잘못되면 invalid를 반환한다", () => {
      const invalid = validCorporationFixture();
      invalid.so_user_email = "invalid-email";
      expect(validateEstimateForm(invalid, "corporation")).toEqual({
        isValid: false,
        invalidKey: "so_user_email",
      });
    });
  });
});

describe("validateIndividualForm", () => {
  it("공통 필드가 모두 올바르면 valid를 반환한다", () => {
    expect(validateIndividualForm(validIndividualFixture())).toEqual({
      isValid: true,
    });
  });

  it("공통 필드 하나라도 잘못되면 invalid를 반환한다", () => {
    const invalid = validIndividualFixture();
    invalid.so_inquiry_content = "";
    expect(validateIndividualForm(invalid)).toEqual({
      isValid: false,
      invalidKey: "so_inquiry_content",
    });
  });
});

describe("validateCorporationForm", () => {
  it("so_business_name과 공통 필드가 모두 올바르면 valid를 반환한다", () => {
    expect(validateCorporationForm(validCorporationFixture())).toEqual({
      isValid: true,
    });
  });

  it("so_business_name이 없으면 invalid를 반환한다", () => {
    const invalid = validCorporationFixture();
    invalid.so_business_name = "";
    expect(validateCorporationForm(invalid)).toEqual({
      isValid: false,
      invalidKey: "so_business_name",
    });
  });
});
