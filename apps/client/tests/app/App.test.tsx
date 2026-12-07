import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@src/app/router", () => ({
  Router: () => <div data-testid="router">Router</div>,
}));

vi.mock("@solarteq/design-system", () => ({
  OverlayRoot: () => <div data-testid="overlay-root" />,
}));

vi.mock("@src/widgets", () => ({
  SplashQuotation: () => <div data-testid="splash">Splash</div>,
}));

import App from "@src/app/App";

describe("App", () => {
  it("QueryClientProvider, I18nextProvider, Suspense, Router, OverlayRoot를 렌더한다", () => {
    render(<App />);
    expect(screen.getByTestId("router")).toHaveTextContent("Router");
    expect(screen.getByTestId("overlay-root")).toBeInTheDocument();
  });
});
