import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WebLayout } from "@src/features";

describe("WebLayout", () => {
  it("children을 렌더한다", () => {
    render(
      <WebLayout>
        <span>레이아웃 콘텐츠</span>
      </WebLayout>
    );
    expect(screen.getByText("레이아웃 콘텐츠")).toBeInTheDocument();
  });

  it("절대 위치·둥근 모서리·흰 배경 등 레이아웃 클래스를 갖는다", () => {
    const { container } = render(
      <WebLayout>
        <div />
      </WebLayout>
    );
    const wrap = container.firstChild as HTMLElement;
    expect(wrap).toHaveClass("absolute", "rounded-[16px]", "bg-white");
  });
});
