import html2canvas from "html2canvas";

import { renderMapToCanvas } from "@src/features/map";
import type { QuotationData } from "@src/features/quotation";

type SerializedPanel = NonNullable<
  QuotationData["panelLayout"]
>["panels"][number];

function createLatLng(lat: number, lng: number): naver.maps.LatLng {
  return new naver.maps.LatLng(lat, lng);
}

function normalizeSerializedPanel(panel: SerializedPanel) {
  if (Array.isArray(panel)) {
    if (panel.length < 13) {
      return null;
    }

    return {
      center: createLatLng(panel[0], panel[1]),
      corners: [
        createLatLng(panel[2], panel[3]),
        createLatLng(panel[4], panel[5]),
        createLatLng(panel[6], panel[7]),
        createLatLng(panel[8], panel[9]),
      ],
      rowId: panel[10],
      colId: panel[11],
      angle: panel[12],
      polygonIndex: panel[13],
    };
  }

  if (
    panel &&
    typeof panel === "object" &&
    "center" in panel &&
    "corners" in panel &&
    Array.isArray(panel.corners)
  ) {
    return {
      center: createLatLng(panel.center.lat, panel.center.lng),
      corners: panel.corners.map(corner =>
        createLatLng(corner.lat, corner.lng)
      ),
      rowId: panel.rowId,
      colId: panel.colId,
      angle: panel.angle,
      polygonIndex: panel.polygonIndex,
    };
  }

  return null;
}

async function convertDataUrlToFile(dataUrl: string): Promise<File> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], "layout_image.png", {
    type: "image/png",
  });
}

export function buildPanelLayoutResult(quotationData: QuotationData) {
  if (!quotationData.panelLayout) {
    return null;
  }

  const panels = quotationData.panelLayout.panels
    .map(normalizeSerializedPanel)
    .filter(panel => panel !== null);

  return {
    panels,
    totalPanels: quotationData.panelLayout.totalPanels,
    rows: quotationData.panelLayout.rows,
    columns: quotationData.panelLayout.columns,
    orientation: quotationData.panelLayout.orientation,
    rowDetails: quotationData.panelLayout.rowDetails,
  };
}

export async function captureProposalLayoutImage(
  quotationData: QuotationData | null
): Promise<{ file: File; previewUrl: string } | null> {
  if (!quotationData?.polygon || quotationData.polygon.length === 0) {
    return null;
  }
  const mapElement = document.querySelector(
    "[data-pdf-visible-map]"
  ) as HTMLElement | null;
  let mapBackgroundImage: string | undefined;
  let mapBounds:
    | { minLat: number; maxLat: number; minLng: number; maxLng: number }
    | undefined;
  if (mapElement) {
    const mapCanvas = await html2canvas(mapElement, {
      useCORS: true,
      logging: false,
      scale: 2,
    });
    mapBackgroundImage = mapCanvas.toDataURL("image/png");
    const mapInstance = (
      window as Window & { __pdfMapInstance?: naver.maps.Map }
    ).__pdfMapInstance;
    if (mapInstance) {
      const bounds = mapInstance.getBounds() as naver.maps.LatLngBounds;
      mapBounds = {
        minLat: bounds.getSW().lat(),
        maxLat: bounds.getNE().lat(),
        minLng: bounds.getSW().lng(),
        maxLng: bounds.getNE().lng(),
      };
    }
  }
  const previewUrl = await renderMapToCanvas({
    polygon: quotationData.polygon as naver.maps.LatLngObjectLiteral[][],
    panelLayoutResult: buildPanelLayoutResult(quotationData),
    width: 1600,
    height: 1200,
    mapBackgroundImage,
    mapBounds,
  });
  const file = await convertDataUrlToFile(previewUrl);
  return { file, previewUrl };
}
