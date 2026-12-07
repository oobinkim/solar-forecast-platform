import { http, HttpResponse } from "msw";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const alertShow = vi.hoisted(() => vi.fn());
const mockUseWindowManager = vi.hoisted(() => vi.fn());

vi.mock("@solarteq/design-system", async importOriginal => {
  const mod = await importOriginal<typeof import("@solarteq/design-system")>();
  return { ...mod, Alert: { show: alertShow } };
});

vi.mock("@src/shared/lib/broadcast", () => ({
  useWindowManager: mockUseWindowManager,
}));

vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  const testApi = {
    get: (path: string) => ({
      json: <T,>() => {
        const url = path.startsWith("/")
          ? `http://localhost${path}`
          : `http://localhost/${path}`;
        return fetch(url, { credentials: "include" }).then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        }) as Promise<T>;
      },
    }),
    post: (path: string, opts?: { json?: object }) => ({
      json: <T,>() => {
        const url = path.startsWith("/")
          ? `http://localhost${path}`
          : `http://localhost/${path}`;
        return fetch(url, {
          method: "POST",
          body: JSON.stringify(opts?.json ?? {}),
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        }).then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        }) as Promise<T>;
      },
    }),
  };
  return { ...mod, api: testApi };
});

import { server } from "@shared-test";
import { useLeasePrice } from "@src/features";

const LEASE_FIXTURE = {
  calculations: {
    total_kepco_20years: 100000000,
    total_lease_20years: 80000000,
    savings_20years: 20000000,
    savings_rate_lease_percent: 20,
  },
  total_savings: "2천만원",
  lease_rate: "100",
  kepco_rate: "120",
  yearly_breakdown: [
    { year: 1, kepco_cost: 5000000, lease_cost: 4000000 },
    { year: 2, kepco_cost: 5100000, lease_cost: 4000000 },
  ],
  chart_data: {
    lease: [{ id: "l1", name: "리스", lease: 4000000, KEPCO: 0 }],
    kepco: [{ id: "k1", name: "한전", lease: 0, KEPCO: 5000000 }],
  },
};

function Test({ panelCount }: { panelCount: number }) {
  const r = useLeasePrice(panelCount);
  return (
    <div>
      {r.isLoading && "loading"}
      {r.error && `error:${r.error}`}
      {r.leaseData && `data:${r.leaseData.total_savings}`}
      {r.hasDuplicateTab && "hasDuplicate"}
    </div>
  );
}

describe("useLeasePrice", () => {
  beforeEach(() => {
    alertShow.mockClear();
    mockUseWindowManager.mockReturnValue({
      hasOtherWindows: false,
      isInitialized: true,
      isLaterWindow: false,
      onNewWindow: () => () => {},
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("panelCount 0이면 API를 호출하지 않고 leaseData는 null이다", async () => {
    render(<Test panelCount={0} />);
    await waitFor(() =>
      expect(screen.queryByText("loading")).not.toBeInTheDocument()
    );
    expect(screen.queryByText(/data:/)).not.toBeInTheDocument();
  });

  it("MSW 200이면 leaseData에 응답 data가 담긴다", async () => {
    server.use(
      http.post("http://localhost/api/lease-comparison/", () =>
        HttpResponse.json({
          status: true,
          statusCode: 200,
          message: null,
          data: LEASE_FIXTURE,
        })
      )
    );
    render(<Test panelCount={10} />);
    await waitFor(() =>
      expect(screen.queryByText("loading")).not.toBeInTheDocument()
    );
    expect(screen.getByText(/data:/)).toHaveTextContent("2천만원");
  });

  it("중첩된 data 응답이어도 실제 leaseData를 정상 추출한다", async () => {
    server.use(
      http.post("http://localhost/api/lease-comparison/", () =>
        HttpResponse.json({
          status: true,
          statusCode: 200,
          message: null,
          data: {
            status: true,
            code: 200,
            message: null,
            data: LEASE_FIXTURE,
          },
        })
      )
    );

    render(<Test panelCount={10} />);

    await waitFor(() =>
      expect(screen.queryByText("loading")).not.toBeInTheDocument()
    );

    expect(screen.getByText(/data:/)).toHaveTextContent("2천만원");
  });

  it("MSW 500이면 error가 설정된다", async () => {
    server.use(
      http.post("http://localhost/api/lease-comparison/", () =>
        HttpResponse.json({}, { status: 500 })
      )
    );
    render(<Test panelCount={10} />);
    await waitFor(() =>
      expect(screen.getByText(/error:/)).toHaveTextContent(
        "리스 비교 계산에 실패했습니다."
      )
    );
  });

  it("useWindowManager(hasOtherWindows,isInitialized,isLaterWindow)가 (T,T,T)이면 showDuplicateTabAlert에서 Alert.show가 1회 호출된다", async () => {
    mockUseWindowManager.mockReturnValue({
      hasOtherWindows: true,
      isInitialized: true,
      isLaterWindow: true,
      onNewWindow: () => () => {},
    });
    render(<Test panelCount={10} />);
    await waitFor(() => expect(alertShow).toHaveBeenCalledTimes(1));
    expect(alertShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "견적 결과를 찾을 수 없어요",
        message: "다른 창이 열려 있거나 세션이 만료되었습니다.",
        confirmText: "닫기",
      })
    );
  });

  it("showDuplicateTabAlert 2회 유도 시 Alert.show는 1회만 호출된다", async () => {
    vi.resetModules();
    const { useLeasePrice } = await import("@src/features");
    const TestAlt = () => {
      const r = useLeasePrice(10);
      return (
        <div>
          {r.isLoading && "loading"}
          {r.error && `error:${r.error}`}
          {r.leaseData && `data:${r.leaseData.total_savings}`}
          {r.hasDuplicateTab && "hasDuplicate"}
        </div>
      );
    };
    mockUseWindowManager.mockReturnValue({
      hasOtherWindows: true,
      isInitialized: true,
      isLaterWindow: true,
      onNewWindow: () => () => {},
    });
    const { unmount } = render(<TestAlt />);
    await waitFor(() => expect(alertShow).toHaveBeenCalledTimes(1));
    unmount();
    render(<TestAlt />);
    await waitFor(() => expect(alertShow).toHaveBeenCalledTimes(1));
  });

  it("onConfirm 호출 시 window.close를 호출하고, 100ms 후 닫히지 않았으면 history.length>1일 때 history.back을 호출한다", async () => {
    vi.resetModules();
    const { useLeasePrice } = await import("@src/features");
    const TestAlt = () => {
      const r = useLeasePrice(10);
      return (
        <div>
          {r.isLoading && "loading"}
          {r.error && `error:${r.error}`}
          {r.leaseData && `data:${r.leaseData.total_savings}`}
          {r.hasDuplicateTab && "hasDuplicate"}
        </div>
      );
    };
    mockUseWindowManager.mockReturnValue({
      hasOtherWindows: true,
      isInitialized: true,
      isLaterWindow: true,
      onNewWindow: () => () => {},
    });
    const close = vi.fn();
    const back = vi.fn();
    Object.defineProperty(window, "closed", { value: false, writable: true });
    Object.defineProperty(window, "close", { value: close, writable: true });
    vi.stubGlobal("history", { length: 2, back });

    render(<TestAlt />);
    await waitFor(() => expect(alertShow).toHaveBeenCalled());
    const onConfirm = alertShow.mock.calls[0][0].onConfirm as () => void;

    vi.useFakeTimers();
    onConfirm();
    expect(close).toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(back).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("onConfirm 호출 후 100ms 뒤 window가 안 닫히고 history.length<=1이면 location.replace(/)를 호출한다", async () => {
    vi.resetModules();
    const { useLeasePrice } = await import("@src/features");
    const TestAlt = () => {
      const r = useLeasePrice(10);
      return (
        <div>
          {r.isLoading && "loading"}
          {r.error && `error:${r.error}`}
          {r.leaseData && `data:${r.leaseData.total_savings}`}
          {r.hasDuplicateTab && "hasDuplicate"}
        </div>
      );
    };
    mockUseWindowManager.mockReturnValue({
      hasOtherWindows: true,
      isInitialized: true,
      isLaterWindow: true,
      onNewWindow: () => () => {},
    });
    const close = vi.fn();
    const replace = vi.fn();
    Object.defineProperty(window, "closed", { value: false, writable: true });
    Object.defineProperty(window, "close", { value: close, writable: true });
    vi.stubGlobal("history", { length: 1 });
    vi.stubGlobal("location", { replace });

    render(<TestAlt />);
    await waitFor(() => expect(alertShow).toHaveBeenCalled());
    const onConfirm = alertShow.mock.calls[0][0].onConfirm as () => void;

    vi.useFakeTimers();
    onConfirm();
    vi.advanceTimersByTime(100);
    expect(replace).toHaveBeenCalledWith("/");
    vi.useRealTimers();
  });
});
