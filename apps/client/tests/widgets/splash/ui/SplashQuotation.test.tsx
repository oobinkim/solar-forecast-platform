import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SplashQuotation } from "@src/widgets";

describe("SplashQuotation", () => {
  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("IconSolarteq, Subtitle, Spinner를 렌더한다", () => {
    render(<SplashQuotation />);
    expect(document.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("당신의 에너지 자산 파트너")).toBeInTheDocument();
    expect(screen.getByText("잠시만 기다려주세요.")).toBeInTheDocument();
  });

  it("마운트 시 body overflow를 hidden으로, 언마운트 시 원복한다", () => {
    const { unmount } = render(<SplashQuotation />);
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
