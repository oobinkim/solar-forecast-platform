import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Route, Routes, MemoryRouter } from "react-router-dom";

import { BlankLayout } from "@src/app/layouts";

describe("BlankLayout", () => {
  it("Outlet으로 자식 라우트를 렌더한다", () => {
    render(
      <MemoryRouter initialEntries={["/child"]}>
        <Routes>
          <Route element={<BlankLayout />}>
            <Route path="child" element={<span>자식 콘텐츠</span>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("자식 콘텐츠")).toBeInTheDocument();
    expect(document.querySelector("main")).toBeInTheDocument();
  });
});
