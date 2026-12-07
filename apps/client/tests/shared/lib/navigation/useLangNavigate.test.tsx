import { useEffect } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { act, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useLangNavigate } from "@src/shared";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async importOriginal => {
  const mod = await importOriginal<typeof import("react-router-dom")>();
  return { ...mod, useNavigate: () => mockNavigate };
});

function Harness({
  onReady,
}: {
  onReady: (r: ReturnType<typeof useLangNavigate>) => void;
}) {
  const r = useLangNavigate();
  useEffect(() => {
    onReady(r);
  }, [onReady, r]);
  return null;
}

describe("useLangNavigate", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it("to가 number면 navigate(n)을 호출한다", async () => {
    let api: ReturnType<typeof useLangNavigate> | undefined;
    render(
      <MemoryRouter initialEntries={["/en/foo"]}>
        <Routes>
          <Route path="*" element={<Harness onReady={r => (api = r)} />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(api).toBeDefined());
    act(() => {
      api!.navigate(-1);
    });
    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("to가 string이면 createLangPath 결과로 navigate를 호출한다", async () => {
    let api: ReturnType<typeof useLangNavigate> | undefined;
    render(
      <MemoryRouter initialEntries={["/en/foo"]}>
        <Routes>
          <Route path="*" element={<Harness onReady={r => (api = r)} />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(api).toBeDefined());
    act(() => {
      api!.navigate("/x");
    });
    expect(mockNavigate).toHaveBeenCalledWith("/en/x", undefined);
  });

  it("to가 To 객체이면 createLangPath 결과로 navigate를 호출한다", async () => {
    let api: ReturnType<typeof useLangNavigate> | undefined;
    render(
      <MemoryRouter initialEntries={["/en/foo"]}>
        <Routes>
          <Route path="*" element={<Harness onReady={r => (api = r)} />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(api).toBeDefined());
    act(() => {
      api!.navigate({ pathname: "/y" });
    });
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/en/y" }, undefined);
  });

  it("navigateWithLang(to, lang)은 createLangPath(to, lang)으로 navigate를 호출한다", async () => {
    let api: ReturnType<typeof useLangNavigate> | undefined;
    render(
      <MemoryRouter initialEntries={["/en/foo"]}>
        <Routes>
          <Route path="*" element={<Harness onReady={r => (api = r)} />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(api).toBeDefined());
    act(() => {
      api!.navigateWithLang("/z", "en");
    });
    expect(mockNavigate).toHaveBeenCalledWith("/en/z", undefined);
  });
});
