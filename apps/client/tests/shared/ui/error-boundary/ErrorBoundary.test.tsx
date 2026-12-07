import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ErrorBoundary } from "@src/shared";

let mockRouteError: unknown;

vi.mock("react-router-dom", async importOriginal => {
  const mod = await importOriginal<typeof import("react-router-dom")>();
  return { ...mod, useRouteError: () => mockRouteError };
});
// RR v7 isRouteErrorResponse: status(number), statusText(string), internal(boolean), "data" in error
function routeErrorResponse(p: {
  status: number;
  statusText?: string;
  data?: object;
}) {
  return {
    status: p.status,
    statusText: p.statusText ?? "",
    internal: false,
    data: p.data ?? {},
  };
}

vi.mock("react-i18next", async importOriginal => {
  const mod = await importOriginal<typeof import("react-i18next")>();
  return { ...mod, useTranslation: () => ({ t: (k: string) => k }) };
});

describe("ErrorBoundary", () => {
  it("RouteErrorResponse일 때 statusText를 errorMessage로 보여준다", () => {
    mockRouteError = routeErrorResponse({
      status: 404,
      statusText: "Not Found",
      data: {},
    });
    render(<ErrorBoundary />);
    expect(screen.getByText("Not Found")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("404");
  });

  it("RouteErrorResponse에서 statusText가 없고 data.message가 있으면 data.message를 보여준다", () => {
    mockRouteError = routeErrorResponse({
      status: 500,
      statusText: "",
      data: { message: "Server error" },
    });
    render(<ErrorBoundary />);
    expect(screen.getByText("Server error")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("500");
  });

  it("RouteErrorResponse에서 statusText와 data.message가 없으면 t(common.error)를 보여준다", () => {
    mockRouteError = routeErrorResponse({
      status: 502,
      statusText: "",
      data: {},
    });
    render(<ErrorBoundary />);
    const p = document.querySelector("p.mb-6");
    expect(p).toHaveTextContent("common.error");
  });

  it("Error 인스턴스일 때 error.message를 보여하고 errorStatus h1이 없다", () => {
    mockRouteError = new Error("Something broke");
    render(<ErrorBoundary />);
    expect(screen.getByText("Something broke")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("string 에러일 때 해당 문자열을 보여준다", () => {
    mockRouteError = "oops";
    render(<ErrorBoundary />);
    expect(screen.getByText("oops")).toBeInTheDocument();
  });

  it("그 외(예: {})일 때 t(common.error)를 보여준다", () => {
    mockRouteError = {};
    render(<ErrorBoundary />);
    const p = document.querySelector("p.mb-6");
    expect(p).toHaveTextContent("common.error");
  });

  it("reload 버튼 클릭 시 window.location.reload를 호출한다", async () => {
    mockRouteError = new Error("x");
    const reload = vi.fn();
    const orig = window.location;
    vi.stubGlobal("location", { ...orig, reload });
    render(<ErrorBoundary />);
    await userEvent.click(screen.getByRole("button", { name: "common.retry" }));
    expect(reload).toHaveBeenCalled();
    vi.stubGlobal("location", orig);
  });

  it("back 버튼 클릭 시 window.history.back을 호출한다", async () => {
    mockRouteError = new Error("x");
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    render(<ErrorBoundary />);
    await userEvent.click(
      screen.getByRole("button", { name: "common.goBack" })
    );
    expect(back).toHaveBeenCalled();
    back.mockRestore();
  });

  it("home 링크는 href=/ 이다", () => {
    mockRouteError = new Error("x");
    render(<ErrorBoundary />);
    const home = screen.getByRole("link", { name: "common.goHome" });
    expect(home).toHaveAttribute("href", "/");
  });
});
