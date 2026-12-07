import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderMapToCanvas } from "@src/features";

// --- canvas / 2d context mock
let mockCtx: {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  fillRect: ReturnType<typeof vi.fn>;
  beginPath: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  closePath: ReturnType<typeof vi.fn>;
  fill: ReturnType<typeof vi.fn>;
  stroke: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
};
let mockToDataURL: ReturnType<typeof vi.fn>;
let getContextReturn: unknown;

// --- Image for mapBackgroundImage (load vs error)
let imageLoadResult: "load" | "error" = "load";

function createLatLng(lat: number, lng: number) {
  return { lat: () => lat, lng: () => lng };
}

beforeEach(() => {
  vi.clearAllMocks();
  imageLoadResult = "load";
  mockCtx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    drawImage: vi.fn(),
  };
  getContextReturn = mockCtx;
  mockToDataURL = vi.fn().mockReturnValue("data:image/png;base64,ok");

  vi.stubGlobal(
    "Image",
    class ImageMock {
      onload: (() => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      _src = "";
      width = 0;
      height = 0;
      set src(v: string) {
        this._src = v;
        queueMicrotask(() => {
          if (imageLoadResult === "load") {
            this.width = 200;
            this.height = 150;
            if (this.onload) this.onload();
          } else {
            if (this.onerror) this.onerror(new Error("load failed"));
          }
        });
      }
      get src() {
        return this._src;
      }
    }
  );

  const origCreateElement = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
    if (tag === "canvas") {
      return {
        width: 0,
        height: 0,
        getContext: vi.fn(() => getContextReturn),
        toDataURL: mockToDataURL,
      } as unknown as HTMLCanvasElement;
    }
    return origCreateElement(tag);
  });
});

const defaultPolygon = [
  [
    { lat: 37.5, lng: 127 },
    { lat: 37.51, lng: 127 },
    { lat: 37.51, lng: 127.01 },
    { lat: 37.5, lng: 127.01 },
  ],
];

describe("renderMapToCanvas", () => {
  it("지정한 width/height/backgroundColor로 fillRect 후 toDataURL 반환", async () => {
    const out = await renderMapToCanvas({
      polygon: defaultPolygon,
      width: 100,
      height: 200,
      backgroundColor: "#fff",
    });
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 100, 200);
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
    expect(out).toBe("data:image/png;base64,ok");
  });

  it("mapBounds 없으면 polygon으로 calculateBounds 사용", async () => {
    await renderMapToCanvas({
      polygon: defaultPolygon,
      width: 800,
      height: 600,
    });
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(mockCtx.moveTo).toHaveBeenCalled();
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
  });

  it("mapBounds 제공 시 해당 bounds 사용", async () => {
    await renderMapToCanvas({
      polygon: defaultPolygon,
      mapBounds: {
        minLat: 37,
        maxLat: 38,
        minLng: 126,
        maxLng: 128,
      },
    });
    expect(mockCtx.moveTo).toHaveBeenCalled();
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
  });

  it("mapBackgroundImage 로드 성공 시 이미지 크기로 canvas, drawImage 호출", async () => {
    const out = await renderMapToCanvas({
      polygon: defaultPolygon,
      mapBackgroundImage: "data:image/png;base64,iVBORw0KGgo=",
      width: 800,
      height: 600,
    });
    expect(mockCtx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      200,
      150
    );
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 200, 150);
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
    expect(out).toBe("data:image/png;base64,ok");
  });

  it("mapBackgroundImage 로드 실패 시 width/height 유지, drawImage 미호출", async () => {
    imageLoadResult = "error";
    const out = await renderMapToCanvas({
      polygon: defaultPolygon,
      mapBackgroundImage: "data:image/png;base64,invalid",
      width: 800,
      height: 600,
    });
    expect(mockCtx.drawImage).not.toHaveBeenCalled();
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(out).toBe("data:image/png;base64,ok");
  });

  it("getContext('2d')가 null이면 'Canvas context not available' throw", async () => {
    getContextReturn = null;
    await expect(
      renderMapToCanvas({ polygon: defaultPolygon })
    ).rejects.toThrow("Canvas context not available");
    expect(mockToDataURL).not.toHaveBeenCalled();
  });

  it("polygon 빈 배열이면 폴리곤 그리기 없이 toDataURL만 반환", async () => {
    await renderMapToCanvas({ polygon: [] });
    expect(mockCtx.beginPath).not.toHaveBeenCalled();
    expect(mockCtx.moveTo).not.toHaveBeenCalled();
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
  });

  it("polygon 그룹이 length 0이면 해당 그룹 스킵", async () => {
    await renderMapToCanvas({
      polygon: [
        [],
        [
          { lat: 37.5, lng: 127 },
          { lat: 37.51, lng: 127.01 },
        ],
      ],
    });
    expect(mockCtx.moveTo).toHaveBeenCalledTimes(1);
    expect(mockCtx.lineTo).toHaveBeenCalledTimes(1);
    expect(mockCtx.closePath).toHaveBeenCalledTimes(1);
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalledTimes(1);
  });

  it("panelLayoutResult null이면 패널 그리기 없음", async () => {
    await renderMapToCanvas({
      polygon: defaultPolygon,
      panelLayoutResult: null,
    });
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalledTimes(1);
  });

  it("panelLayoutResult.panels.length 0이면 패널 그리기 없음", async () => {
    await renderMapToCanvas({
      polygon: defaultPolygon,
      panelLayoutResult: {
        panels: [],
        totalPanels: 0,
        rows: 0,
        columns: 0,
        orientation: 0,
        rowDetails: [],
      },
    });
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalledTimes(1);
  });

  it("panelLayoutResult에 panels 있으면 corner.lat()/lng()로 패널 경로 그리기", async () => {
    await renderMapToCanvas({
      polygon: [[]],
      panelLayoutResult: {
        panels: [
          {
            center: createLatLng(37.5, 127) as naver.maps.LatLng,
            corners: [
              createLatLng(37.5, 127) as naver.maps.LatLng,
              createLatLng(37.5, 127.01) as naver.maps.LatLng,
              createLatLng(37.51, 127.01) as naver.maps.LatLng,
              createLatLng(37.51, 127) as naver.maps.LatLng,
            ],
            rowId: 0,
            colId: 0,
            angle: 0,
          },
        ],
        totalPanels: 1,
        rows: 1,
        columns: 1,
        orientation: 0,
        rowDetails: [{ rowId: 0, panelCount: 1 }],
      },
      mapBounds: { minLat: 37, maxLat: 38, minLng: 126, maxLng: 128 },
    });
    expect(mockCtx.moveTo).toHaveBeenCalledTimes(1);
    expect(mockCtx.lineTo).toHaveBeenCalledTimes(3);
    expect(mockCtx.closePath).toHaveBeenCalledTimes(1);
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalledTimes(1);
    expect(mockToDataURL).toHaveBeenCalledWith("image/png");
  });

  it("기본 width/height/backgroundColor 사용", async () => {
    await renderMapToCanvas({ polygon: defaultPolygon });
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
  });
});
