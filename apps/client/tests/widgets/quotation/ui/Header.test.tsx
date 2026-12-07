import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Header } from "@src/widgets";

describe("Header", () => {
  it("IconSolarteqLogo와 리스 사업 개요 제목을 렌더한다", () => {
    render(<Header />);
    expect(
      screen.getByRole("heading", { name: "리스 사업 개요" })
    ).toBeInTheDocument();
    expect(document.querySelector("svg")).toBeInTheDocument();
  });
});
