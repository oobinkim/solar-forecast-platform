import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NaverMap } from "@src/features";
import { createNaverMap, waitForNaverMaps } from "@src/features/map/lib";

vi.mock("@src/features/map/lib", () => ({
  usePanelLayout: vi.fn(() => null),
  usePolygonDrawer: vi.fn(() => ({
    drawPolygons: vi.fn(),
    clearPolygon: vi.fn(),
  })),
  waitForNaverMaps: vi.fn().mockResolvedValue(undefined),
  useLODPanelRenderer: vi.fn(),
  useMapResize: vi.fn(),
  createNaverMap: vi.fn(
    (opts: { onMapReady?: (m: naver.maps.Map) => void }) => {
      const m = {
        setCenter: vi.fn(),
        autoResize: vi.fn(),
      } as unknown as naver.maps.Map;
      queueMicrotask(() => opts.onMapReady?.(m));
      return m;
    }
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(waitForNaverMaps).mockResolvedValue(undefined);
  vi.mocked(createNaverMap).mockImplementation(opts => {
    const m = {
      setCenter: vi.fn(),
      autoResize: vi.fn(),
    } as unknown as naver.maps.Map;
    queueMicrotask(() => opts.onMapReady?.(m));
    return m;
  });
});

describe("NaverMap", () => {
  it("data-testid NaverMap 렌더", () => {
    render(<NaverMap center={{ lat: 37.5, lng: 127 }} />);
    expect(screen.getByTestId("NaverMap")).toBeInTheDocument();
  });

  it("MapLogo 렌더 (svg 포함)", () => {
    const { container } = render(<NaverMap center={{ lat: 37.5, lng: 127 }} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("waitForNaverMaps 후 createNaverMap 호출, onMapReady에 map 전달", async () => {
    const onMapReady = vi.fn();
    render(
      <NaverMap center={{ lat: 37.5, lng: 127 }} onMapReady={onMapReady} />
    );
    await waitFor(() => {
      expect(waitForNaverMaps).toHaveBeenCalled();
      expect(createNaverMap).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(onMapReady).toHaveBeenCalledWith(
        expect.objectContaining({ setCenter: expect.any(Function) })
      );
    });
  });

  it("createNaverMap에 center, zoom, initialMapType 등 전달", async () => {
    render(
      <NaverMap
        center={{ lat: 37.4, lng: 126.9 }}
        zoom={14}
        initialMapType="satellite"
      />
    );
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    expect(createNaverMap).toHaveBeenCalledWith(
      expect.objectContaining({
        center: { lat: 37.4, lng: 126.9 },
        zoom: 14,
        initialMapType: "satellite",
      })
    );
  });

  it("waitForNaverMaps가 resolve되지 않으면 createNaverMap 미호출", async () => {
    vi.mocked(waitForNaverMaps).mockImplementation(
      () => new Promise(() => {}) // never settles
    );
    render(<NaverMap center={{ lat: 37.5, lng: 127 }} />);
    expect(screen.getByTestId("NaverMap")).toBeInTheDocument();
    await waitFor(() => expect(waitForNaverMaps).toHaveBeenCalled());
    expect(createNaverMap).not.toHaveBeenCalled();
  });

  it("waitForNaverMaps 지연 시에도 컨테이너는 즉시 렌더 (로딩)", () => {
    vi.mocked(waitForNaverMaps).mockImplementation(
      () => new Promise(r => setTimeout(r, 500))
    );
    render(<NaverMap center={{ lat: 37.5, lng: 127 }} />);
    expect(screen.getByTestId("NaverMap")).toBeInTheDocument();
  });
});
