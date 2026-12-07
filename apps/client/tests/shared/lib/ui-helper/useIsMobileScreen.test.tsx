import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIsMobileScreen } from "@src/shared";

function Test() {
  const isMobile = useIsMobileScreen();
  return <span data-testid="value">{String(isMobile)}</span>;
}

describe("useIsMobileScreen", () => {
  let removeListener: ReturnType<typeof vi.fn>;
  const origMatchMedia = window.matchMedia;

  beforeEach(() => {
    removeListener = vi.fn();
  });

  afterEach(() => {
    (window as { matchMedia?: typeof origMatchMedia }).matchMedia =
      origMatchMedia;
  });

  it("matchMedia matches가 true이면 true를 반환한다", () => {
    (window as { matchMedia: () => MediaQueryList }).matchMedia = vi
      .fn()
      .mockReturnValue({
        matches: true,
        addEventListener: () => {},
        removeEventListener: removeListener,
      } as unknown as MediaQueryList);
    render(<Test />);
    expect(screen.getByTestId("value")).toHaveTextContent("true");
  });

  it("matchMedia matches가 false이면 초기에는 false를 반환한다", () => {
    (window as { matchMedia: () => MediaQueryList }).matchMedia = vi
      .fn()
      .mockReturnValue({
        matches: false,
        addEventListener: () => {},
        removeEventListener: removeListener,
      } as unknown as MediaQueryList);
    render(<Test />);
    expect(screen.getByTestId("value")).toHaveTextContent("false");
  });

  it("change 이벤트 시 matches로 상태가 갱신된다", async () => {
    let listener: ((e: MediaQueryListEvent) => void) | null = null;
    (window as { matchMedia: () => MediaQueryList }).matchMedia = vi
      .fn()
      .mockReturnValue({
        matches: false,
        addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => {
          listener = fn;
        },
        removeEventListener: removeListener,
      } as unknown as MediaQueryList);
    render(<Test />);
    expect(screen.getByTestId("value")).toHaveTextContent("false");
    await act(async () => {
      listener!({ matches: true } as MediaQueryListEvent);
    });
    expect(screen.getByTestId("value")).toHaveTextContent("true");
  });

  it("언마운트 시 removeEventListener가 호출된다", () => {
    (window as { matchMedia: () => MediaQueryList }).matchMedia = vi
      .fn()
      .mockReturnValue({
        matches: false,
        addEventListener: () => {},
        removeEventListener: removeListener,
      } as unknown as MediaQueryList);
    const { unmount } = render(<Test />);
    unmount();
    expect(removeListener).toHaveBeenCalledWith("change", expect.any(Function));
  });
});
