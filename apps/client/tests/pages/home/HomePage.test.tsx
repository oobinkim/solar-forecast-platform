import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@src/widgets", () => ({
  Map: () => <div data-testid="map">Map</div>,
}));

import { render as customRender } from "@shared-test";
import HomePage from "@src/pages/home/HomePage";

describe("HomePage", () => {
  it("Map 위젯을 렌더한다", () => {
    customRender(<HomePage />);
    expect(screen.getByTestId("map")).toHaveTextContent("Map");
  });
});
