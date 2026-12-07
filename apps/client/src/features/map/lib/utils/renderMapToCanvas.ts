import type { PanelLayoutResult } from "../../model";

interface PolygonBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

interface RenderMapToCanvasOptions {
  readonly polygon: naver.maps.LatLngObjectLiteral[][];
  readonly panelLayoutResult?: PanelLayoutResult | null;
  readonly width?: number;
  readonly height?: number;
  readonly backgroundColor?: string;
  readonly mapBackgroundImage?: string;
  readonly mapBounds?: PolygonBounds;
}

function calculateBounds(
  polygon: naver.maps.LatLngObjectLiteral[][]
): PolygonBounds {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  polygon.forEach(polygonGroup => {
    polygonGroup.forEach(point => {
      minLat = Math.min(minLat, point.lat);
      maxLat = Math.max(maxLat, point.lat);
      minLng = Math.min(minLng, point.lng);
      maxLng = Math.max(maxLng, point.lng);
    });
  });

  return { minLat, maxLat, minLng, maxLng };
}

function latLngToPixel(
  lat: number,
  lng: number,
  bounds: PolygonBounds,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const latRange = bounds.maxLat - bounds.minLat;
  const lngRange = bounds.maxLng - bounds.minLng;

  const x = ((lng - bounds.minLng) / lngRange) * canvasWidth;
  const y = ((bounds.maxLat - lat) / latRange) * canvasHeight;

  return { x, y };
}

async function loadMapBackgroundImage(
  imageDataUrl: string
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      console.log("✅ [Canvas] Map background image loaded");
      resolve(img);
    };
    img.onerror = error => {
      console.error("❌ [Canvas] Map background image load error:", error);
      reject(new Error("Failed to load map background"));
    };
    img.src = imageDataUrl;
  });
}

export async function renderMapToCanvas({
  polygon,
  panelLayoutResult,
  width = 800,
  height = 600,
  backgroundColor = "#f5f5f5",
  mapBackgroundImage,
  mapBounds,
}: RenderMapToCanvasOptions): Promise<string> {
  let actualWidth = width;
  let actualHeight = height;

  // 지도 배경 이미지가 있으면 먼저 로드하여 실제 크기 확인
  let mapImage: HTMLImageElement | null = null;
  if (mapBackgroundImage) {
    try {
      console.log("[Canvas] Loading map background image");
      mapImage = await loadMapBackgroundImage(mapBackgroundImage);

      // 지도 이미지의 실제 크기를 canvas 크기로 사용
      actualWidth = mapImage.width;
      actualHeight = mapImage.height;
      console.log(
        "[Canvas] Using map image size:",
        actualWidth,
        "x",
        actualHeight
      );
    } catch (error) {
      console.error("❌ [Canvas] Failed to load map background:", error);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = actualWidth;
  canvas.height = actualHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context not available");
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, actualWidth, actualHeight);

  // 지도 bounds가 제공되면 사용, 아니면 폴리곤 bounds 계산
  const bounds = mapBounds || calculateBounds(polygon);

  console.log("[Canvas] Using bounds:", bounds);

  if (mapImage) {
    ctx.drawImage(mapImage, 0, 0, actualWidth, actualHeight);
    console.log("✅ [Canvas] Map background drawn");
  } else {
    console.warn("⚠️ [Canvas] No map background image provided");
  }

  polygon.forEach(polygonGroup => {
    if (polygonGroup.length === 0) {
      return;
    }

    ctx.beginPath();
    polygonGroup.forEach((point, index) => {
      const { x, y } = latLngToPixel(
        point.lat,
        point.lng,
        bounds,
        actualWidth,
        actualHeight
      );

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.closePath();

    ctx.fillStyle = "rgba(0, 160, 233, 0.3)";
    ctx.fill();

    ctx.strokeStyle = "#00a0e9";
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  if (panelLayoutResult && panelLayoutResult.panels.length > 0) {
    panelLayoutResult.panels.forEach(panel => {
      ctx.beginPath();
      panel.corners.forEach((corner, index) => {
        const { x, y } = latLngToPixel(
          corner.lat(),
          corner.lng(),
          bounds,
          actualWidth,
          actualHeight
        );

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.closePath();

      ctx.fillStyle = "rgba(255, 107, 53, 0.3)";
      ctx.fill();

      ctx.strokeStyle = "#ff6b35";
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  return canvas.toDataURL("image/png");
}
