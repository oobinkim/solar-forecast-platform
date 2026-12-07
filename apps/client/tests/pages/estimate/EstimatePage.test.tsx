import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useEstimateStore } from "@src/entities";

const MockMap = vi.fn(() => <div data-testid="map">Map</div>);
const MockWebUi = vi.fn(() => <div data-testid="web-ui">WebUi</div>);
vi.mock("@src/widgets", () => ({
  Map: (props: unknown) => MockMap(props),
  WebUi: () => MockWebUi(),
}));

import { render as customRender } from "@shared-test";
import EstimatePage from "@src/pages/estimate/EstimatePage";

describe("EstimatePage", () => {
  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("Map과 WebUi를 렌더한다", () => {
    customRender(<EstimatePage />);
    expect(screen.getByTestId("map")).toBeInTheDocument();
    expect(screen.getByTestId("web-ui")).toBeInTheDocument();
  });

  it("Map에 selectedLocation과 onDrawingCompleted·onDrawingCleared 콜백을 전달한다", () => {
    customRender(<EstimatePage />);
    expect(MockMap).toHaveBeenCalledWith(
      expect.objectContaining({
        selectedLocation: null,
        onDrawingCompleted: expect.any(Function),
        onDrawingCleared: expect.any(Function),
      })
    );
  });
});
