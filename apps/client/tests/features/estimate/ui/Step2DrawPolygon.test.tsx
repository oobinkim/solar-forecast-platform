import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const alertShow = vi.hoisted(() => vi.fn());
const mockIsVisible = vi.hoisted(() => vi.fn());

vi.mock("@solarteq/design-system", async importOriginal => {
  const mod = await importOriginal<typeof import("@solarteq/design-system")>();
  return { ...mod, Alert: { show: alertShow } };
});

vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  return {
    ...mod,
    createHideManager: () => ({
      isVisible: mockIsVisible,
      isHidden: () => !mockIsVisible(),
      hideForDays: vi.fn(),
      hideForHours: vi.fn(),
    }),
  };
});

import { useEstimateStore } from "@src/entities";
import { Step2DrawPolygon } from "@src/features";

describe("Step2DrawPolygon", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useEstimateStore.getState().resetStore();
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("그리기 안내 Callout과 다음 버튼을 렌더한다", () => {
    render(<Step2DrawPolygon />);
    expect(
      screen.getByText("그리기 도구를 이용해 패널을 그려주세요.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeInTheDocument();
  });

  it("popupManager.isVisible()이 true면 Alert.show로 패널 그리기 안내를 띄운다", () => {
    mockIsVisible.mockReturnValue(true);
    render(<Step2DrawPolygon />);
    expect(alertShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "패널 그리기 안내",
        message: expect.stringContaining("패널은 여러 영역에 그릴 수 있어요"),
        cancelText: "오늘 그만보기",
        confirmText: "확인",
      })
    );
  });

  it("popupManager.isVisible()이 false면 Alert.show를 호출하지 않는다", () => {
    mockIsVisible.mockReturnValue(false);
    render(<Step2DrawPolygon />);
    expect(alertShow).not.toHaveBeenCalled();
  });

  it("hasDrawnPolygon이 false일 때 다음 버튼이 disabled이다", () => {
    useEstimateStore.setState({ hasDrawnPolygon: false });
    render(<Step2DrawPolygon />);
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();
  });

  it("hasDrawnPolygon이 true일 때 다음 버튼 클릭 시 nextStep이 호출된다", () => {
    useEstimateStore.setState({ hasDrawnPolygon: true });
    render(<Step2DrawPolygon />);
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(useEstimateStore.getState().currentStep).toBe(2);
  });
});
