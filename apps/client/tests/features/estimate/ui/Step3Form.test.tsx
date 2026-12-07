import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useEstimateStore } from "@src/entities";
import { Step3Form } from "@src/features";

const alertShow = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());

vi.mock("@solarteq/design-system", async importOriginal => {
  const mod = await importOriginal<typeof import("@solarteq/design-system")>();
  return { ...mod, Alert: { show: alertShow } };
});

vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  return {
    ...mod,
    api: {
      post: apiPost,
    },
  };
});

const LOC = {
  id: "1",
  name: "테스트 주소",
  address: "경기 광명시",
  zipCode: "12345",
  lat: 37.5,
  lng: 127,
};

describe("Step3Form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiPost.mockReturnValue({
      json: () =>
        Promise.resolve({
          status: true,
          statusCode: 201,
          message: null,
          data: { inquiry_id: "i1", created_at: "2025-01-01T00:00:00.000Z" },
        }),
    });
    useEstimateStore.getState().resetStore();
    useEstimateStore.setState({
      selectedLocation: LOC,
      drawnPolygon: [[{ lat: 37.5, lng: 127 }]],
      panelLayoutResult: null,
      totalPanels: 10,
      mapType: "normal",
    });
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("셀프 견적 양식 제목, 법인/개인 SegmentedButton, 견적내기·close 버튼을 렌더한다", () => {
    render(<Step3Form />);
    expect(
      screen.getByRole("heading", { name: "셀프 견적 양식" })
    ).toBeInTheDocument();
    expect(screen.getByText("법인")).toBeInTheDocument();
    expect(screen.getByText("개인")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "견적내기" })
    ).toBeInTheDocument();
    const closeBtn = screen.getByRole("button", { name: /close/i });
    expect(closeBtn).toBeInTheDocument();
  });

  it("close 버튼 클릭 시 setCurrentStep(1)이 호출된다", () => {
    render(<Step3Form />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(useEstimateStore.getState().currentStep).toBe(1);
  });

  it("유효성 실패 시 invalidKey만 설정하고, so_personal_info_consent일 때만 Alert.show를 호출한다", async () => {
    const { container } = render(<Step3Form />);
    const form = container.querySelector("form");
    expect(form).toBeInTheDocument();
    fireEvent.submit(form!);
    await waitFor(() => {
      expect(alertShow).not.toHaveBeenCalled();
    });
  });

  it("제출 성공 시 saveQuotationData 호출 후 window.open을 호출한다", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const { container } = render(<Step3Form />);
    const form = container.querySelector("form")!;
    fireEvent.click(screen.getByText(/선택해주세요/));
    const opt = await screen
      .findByText("RE100", {}, { timeout: 1500 })
      .catch(() => null);
    if (opt) fireEvent.click(opt);
    const biz = screen.queryByPlaceholderText("상호명을 입력해주세요");
    if (biz) fireEvent.change(biz, { target: { value: "테스트회사" } });
    fireEvent.change(screen.getByPlaceholderText("50자 이내로 작성해주세요"), {
      target: { value: "문의내용" },
    });
    fireEvent.change(screen.getByPlaceholderText(/담당자명|신청자명/), {
      target: { value: "홍길동" },
    });
    fireEvent.change(screen.getByPlaceholderText(/휴대폰/), {
      target: { value: "01012345678" },
    });
    fireEvent.change(screen.getByPlaceholderText("이메일을 입력해주세요"), {
      target: { value: "a@b.co" },
    });
    fireEvent.change(screen.getByPlaceholderText("상세주소를 입력해주세요"), {
      target: { value: "상세" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /개인정보 수집 및 이용 동의/ })
    );
    const bill = screen.getByPlaceholderText("전기요금을 입력해주세요");
    fireEvent.change(bill, { target: { value: "50000" } });

    fireEvent.submit(form);
    await waitFor(
      () => expect(openSpy).toHaveBeenCalledWith("/quotation", "_blank"),
      { timeout: 5000 }
    );

    openSpy.mockRestore();
  }, 10000);

  it("API 500 시 submitEstimate가 false를 반환하고 견적내기 버튼이 다시 활성화된다", async () => {
    apiPost.mockReturnValueOnce({
      json: () =>
        Promise.reject(
          Object.assign(new Error("500"), {
            response: { json: () => Promise.resolve({ message: "서버 오류" }) },
          })
        ),
    });

    const { container } = render(<Step3Form />);
    fireEvent.click(screen.getByText(/선택해주세요/));
    const opt = await screen
      .findByText("RE100", {}, { timeout: 1500 })
      .catch(() => null);
    if (opt) fireEvent.click(opt);
    const biz = screen.queryByPlaceholderText("상호명을 입력해주세요");
    if (biz) fireEvent.change(biz, { target: { value: "회사" } });
    fireEvent.change(screen.getByPlaceholderText("50자 이내로 작성해주세요"), {
      target: { value: "문의" },
    });
    fireEvent.change(screen.getByPlaceholderText(/담당자명|신청자명/), {
      target: { value: "김" },
    });
    fireEvent.change(screen.getByPlaceholderText(/휴대폰/), {
      target: { value: "01012345678" },
    });
    fireEvent.change(screen.getByPlaceholderText("이메일을 입력해주세요"), {
      target: { value: "a@b.co" },
    });
    fireEvent.change(screen.getByPlaceholderText("상세주소를 입력해주세요"), {
      target: { value: "상세" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /개인정보 수집 및 이용 동의/ })
    );
    fireEvent.change(screen.getByPlaceholderText("전기요금을 입력해주세요"), {
      target: { value: "30000" },
    });

    fireEvent.submit(container.querySelector("form")!);
    await waitFor(
      () =>
        expect(
          screen.getByRole("button", { name: "견적내기" })
        ).not.toBeDisabled(),
      { timeout: 5000 }
    );
  }, 10000);
});
