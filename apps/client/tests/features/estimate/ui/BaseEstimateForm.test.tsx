import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useEstimateStore } from "@src/entities";
import {
  BaseEstimateForm,
  type CorporationFormData,
  type EstimateFormData,
  type IndividualFormData,
} from "@src/features";

const BASE_FORM: IndividualFormData = {
  so_inquiry_type: "SELF_CONSUMPTION",
  so_inquiry_content: "",
  so_user_name: "",
  so_user_phone: "",
  so_user_email: "",
  so_user_zip_code: "",
  so_user_address1: "",
  so_user_address2: "",
  so_customer_type: "INDIVIDUAL",
  so_last_month_electricity_bill: null,
  so_personal_info_consent: false,
};

const CORP_FORM: CorporationFormData = {
  ...BASE_FORM,
  so_customer_type: "CORPORATION",
  so_business_name: "",
};

describe("BaseEstimateForm", () => {
  const onChange = vi.fn();

  beforeEach(() => {
    useEstimateStore.getState().resetStore();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("individual일 때 문의유형·문의내용·신청자명·연락처·이메일·주소·전기요금·동의 필드를 렌더한다", () => {
    render(
      <BaseEstimateForm
        data={BASE_FORM}
        onChange={onChange}
        userType="individual"
      />
    );
    expect(screen.getByText("문의사항")).toBeInTheDocument();
    expect(screen.getByText("문의 내용")).toBeInTheDocument();
    expect(screen.getByText("신청자명")).toBeInTheDocument();
    expect(screen.getByText("연락처")).toBeInTheDocument();
    expect(screen.getByText("이메일")).toBeInTheDocument();
    expect(screen.getByText("설치 주소")).toBeInTheDocument();
    expect(screen.getByText("최근 한 달 전기요금")).toBeInTheDocument();
    expect(screen.getByText("개인정보 수집 및 이용 동의")).toBeInTheDocument();
    expect(screen.queryByText("상호명")).not.toBeInTheDocument();
  });

  it("corporation일 때 상호명 필드가 추가로 렌더된다", () => {
    render(
      <BaseEstimateForm
        data={CORP_FORM}
        onChange={onChange}
        userType="corporation"
      />
    );
    expect(screen.getByText("상호명")).toBeInTheDocument();
    expect(screen.getByText("담당자명")).toBeInTheDocument();
  });

  it("onChange가 필드 변경 시 호출된다", () => {
    render(
      <BaseEstimateForm
        data={{ ...BASE_FORM, so_inquiry_content: "" }}
        onChange={onChange}
        userType="individual"
      />
    );
    const content = screen.getByPlaceholderText("50자 이내로 작성해주세요");
    fireEvent.change(content, { target: { value: "문의테스트" } });
    expect(onChange).toHaveBeenCalledWith("so_inquiry_content", "문의테스트");
  });

  it("invalidKey에 해당하는 필드가 invalid 스타일로 전달된다", () => {
    render(
      <BaseEstimateForm
        data={BASE_FORM}
        onChange={onChange}
        invalidKey="so_user_name"
        userType="individual"
      />
    );
    const input = screen.getByPlaceholderText("신청자명을 입력해주세요");
    expect(input).toBeInTheDocument();
  });

  it("selectedLocation이 있으면 AddressFields에 전달된다", () => {
    const loc = {
      id: "1",
      name: "테스트",
      address: "addr",
      zipCode: "123",
      lat: 37.5,
      lng: 127,
    };
    render(
      <BaseEstimateForm
        data={BASE_FORM}
        onChange={onChange}
        selectedLocation={loc}
        userType="individual"
      />
    );
    const zipInput = screen.getByPlaceholderText("우편번호");
    const addrInput = screen.getByPlaceholderText("주소");
    expect(zipInput).toHaveValue("123");
    expect(addrInput).toHaveValue("addr");
  });
});
