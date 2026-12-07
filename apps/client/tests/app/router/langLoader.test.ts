import { describe, expect, it, vi } from "vitest";

const mockRedirect = vi.hoisted(() =>
  vi.fn((url: string) => ({ _redirect: url }))
);
vi.mock("react-router", () => ({
  redirect: (...args: unknown[]) => mockRedirect(...args),
}));

import {
  langLoader,
  redirectDefaultLangLoader,
} from "@src/app/router/langLoader";

describe("langLoader", () => {
  it("params.lang이 없으면 redirect('/')를 반환한다", () => {
    langLoader({ params: {} } as never);
    expect(mockRedirect).toHaveBeenCalledWith("/");
  });

  it("params.lang이 지원 언어가 아니면 redirect('/')를 반환한다", () => {
    mockRedirect.mockClear();
    langLoader({ params: { lang: "xx" } } as never);
    expect(mockRedirect).toHaveBeenCalledWith("/");
  });

  it("params.lang이 DEFAULT_LANGUAGE(ko)이면 redirect('/')를 반환한다", () => {
    mockRedirect.mockClear();
    langLoader({ params: { lang: "ko" } } as never);
    expect(mockRedirect).toHaveBeenCalledWith("/");
  });

  it("params.lang이 지원 언어(en)이면 null을 반환한다", () => {
    mockRedirect.mockClear();
    const r = langLoader({ params: { lang: "en" } } as never);
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(r).toBeNull();
  });
});

describe("redirectDefaultLangLoader", () => {
  it("params.lang이 없으면 redirect('/')를 반환한다", () => {
    mockRedirect.mockClear();
    redirectDefaultLangLoader({ params: {} } as never);
    expect(mockRedirect).toHaveBeenCalledWith("/");
  });

  it("params.lang이 있으면 null을 반환한다(redirect 호출 안 함)", () => {
    mockRedirect.mockClear();
    const r = redirectDefaultLangLoader({ params: { lang: "ko" } } as never);
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(r).toBeNull();
  });
});
