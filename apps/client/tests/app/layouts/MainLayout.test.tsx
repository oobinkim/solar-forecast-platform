import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Route, Routes, MemoryRouter } from "react-router-dom";

import { MainLayout } from "@src/app/layouts";

describe("MainLayout", () => {
  it("Navigation과 main 내 Outlet을 렌더한다", () => {
    render(
      <MemoryRouter initialEntries={["/inner"]}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="inner" element={<span>내용</span>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("내용")).toBeInTheDocument();
    expect(document.querySelector("main")).toBeInTheDocument();
  });
});
