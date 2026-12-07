import { render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { render as customRender } from "@shared-test";
import { Navigation } from "@src/widgets";

function renderNavigation(initialEntries: string[] = ["/"]) {
  return customRender(
    <Routes>
      <Route path="/:lang?" element={<Navigation />} />
    </Routes>,
    { initialEntries }
  );
}

describe("Navigation", () => {
  it("홈 링크(pages.home), Current: KO, LanguageSwitcher(select)를 렌더한다", () => {
    renderNavigation(["/"]);
    expect(screen.getByRole("link", { name: "홈 페이지" })).toHaveAttribute(
      "href",
      "/"
    );
    expect(screen.getByText("Current: KO")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("경로가 /en이면 Current: EN, 홈 링크 to는 /en이다", () => {
    renderNavigation(["/en"]);
    expect(screen.getByText("Current: EN")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "홈 페이지" })).toHaveAttribute(
      "href",
      "/en"
    );
  });
});
