import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Route, Routes, MemoryRouter } from "react-router-dom";

const changeLanguage = vi.fn().mockResolvedValue(undefined);
vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  return {
    ...mod,
    useTranslation: () => ({
      i18n: { language: "ko", changeLanguage },
      t: (k: string) => k,
    }),
  };
});

import { LangLayout } from "@src/app/layouts";

describe("LangLayout", () => {
  it("prop lang이 있으면 currentLang으로 사용하고 Outlet을 렌더한다", () => {
    changeLanguage.mockClear();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<LangLayout lang="en" />}>
            <Route index element={<span>콘텐츠</span>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("콘텐츠")).toBeInTheDocument();
    expect(changeLanguage).toHaveBeenCalledWith("en");
  });

  it("prop lang이 없고 params.lang이 있으면 params.lang으로 i18n을 변경한다", () => {
    changeLanguage.mockClear();
    render(
      <MemoryRouter initialEntries={["/en/page"]}>
        <Routes>
          <Route path=":lang" element={<LangLayout />}>
            <Route path="page" element={<span>페이지</span>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("페이지")).toBeInTheDocument();
    expect(changeLanguage).toHaveBeenCalledWith("en");
  });

  it("i18n.language가 currentLang과 같으면 changeLanguage를 호출하지 않는다", () => {
    changeLanguage.mockClear();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<LangLayout lang="ko" />}>
            <Route index element={<span>x</span>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(changeLanguage).not.toHaveBeenCalled();
  });
});
