import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../mocks/naver-maps";
import { MapView } from "@src/widgets";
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

beforeAll(() => {
  const base = createNaverMapsMock();
  (base.maps as Record<string, unknown>).Marker = class MockMarker {
    setMap = vi.fn();
    constructor(_opts: { position?: unknown; map?: unknown; title?: string }) {}
  };
  vi.stubGlobal("naver", base);
});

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
  delete (window as Window & { __pdfMapInstance?: unknown }).__pdfMapInstance;
});

describe("MapView", () => {
  it("data-pdf-visible-map, NaverMap(data-testid) 렌더", async () => {
    render(<MapView />);
    expect(
      document.querySelector("[data-pdf-visible-map]")
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("NaverMap")).toBeInTheDocument();
    });
  });

  it("handleMapReady에서 window.__pdfMapInstance에 map 저장", async () => {
    render(<MapView />);
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    const mapInstance = (createNaverMap as ReturnType<typeof vi.fn>).mock
      .results[0]?.value as { setCenter: ReturnType<typeof vi.fn> };
    await waitFor(
      () => {
        expect(
          (window as Window & { __pdfMapInstance?: unknown }).__pdfMapInstance
        ).toBe(mapInstance);
      },
      { timeout: 500 }
    );
  });

  it("selectedLocation 없으면 mapCenter는 SOLARTEQ_LOCATION", async () => {
    render(<MapView />);
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    expect(createNaverMap).toHaveBeenCalledWith(
      expect.objectContaining({
        center: { lat: 37.4176904, lng: 126.8822104 },
      })
    );
  });

  it("selectedLocation 있으면 mapCenter는 selectedLocation", async () => {
    render(
      <MapView selectedLocation={{ lat: 37.5, lng: 127, name: "테스트" }} />
    );
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    expect(createNaverMap).toHaveBeenCalledWith(
      expect.objectContaining({
        center: { lat: 37.5, lng: 127 },
      })
    );
  });

  it("selectedLocation 있고 polygons 없을 때 setCenter 호출", async () => {
    const { rerender } = render(<MapView polygons={[]} />);
    await waitFor(
      () =>
        expect(
          (window as Window & { __pdfMapInstance?: unknown }).__pdfMapInstance
        ).toBeDefined(),
      { timeout: 500 }
    );
    const mapInstance = (
      window as Window & {
        __pdfMapInstance?: { setCenter: ReturnType<typeof vi.fn> };
      }
    ).__pdfMapInstance!;
    rerender(
      <MapView selectedLocation={{ lat: 37.5, lng: 127 }} polygons={[]} />
    );
    await waitFor(
      () =>
        expect(mapInstance.setCenter).toHaveBeenCalledWith(expect.anything()),
      { timeout: 500 }
    );
  });

  it("selectedLocation이 lat 0, lng 0이면 setCenter 미호출", async () => {
    render(<MapView selectedLocation={{ lat: 0, lng: 0 }} polygons={[]} />);
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    const mapInstance = (createNaverMap as ReturnType<typeof vi.fn>).mock
      .results[0]?.value as { setCenter: ReturnType<typeof vi.fn> };
    await new Promise(r => setTimeout(r, 50));
    expect(mapInstance.setCenter).not.toHaveBeenCalled();
  });

  it("polygons length > 0이면 selectedLocation 있어도 setCenter 미호출", async () => {
    const polys: naver.maps.LatLngObjectLiteral[][][] = [
      [[{ lat: 37.4, lng: 126.9 }]],
    ];
    render(
      <MapView selectedLocation={{ lat: 37.5, lng: 127 }} polygons={polys} />
    );
    await waitFor(() => expect(createNaverMap).toHaveBeenCalled());
    const mapInstance = (createNaverMap as ReturnType<typeof vi.fn>).mock
      .results[0]?.value as { setCenter: ReturnType<typeof vi.fn> };
    await new Promise(r => setTimeout(r, 50));
    expect(mapInstance.setCenter).not.toHaveBeenCalled();
  });
});
