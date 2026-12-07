import type { PanelLayoutResult } from "../model";
import { extractLat, extractLng } from "./utils";

const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * PanelLayoutResult를 localStorage 저장용으로 직렬화
 * 각 패널을 flat 배열로 압축: [cLat, cLng, c0lat, c0lng, c1lat, c1lng, c2lat, c2lng, c3lat, c3lng, rowId, colId, angle, polygonIndex?]
 * 좌표는 소수점 6자리로 제한 (~0.1m 정확도)
 */
export function serializePanelLayout(layout: PanelLayoutResult | null): {
  panels: number[][];
  totalPanels: number;
  rows: number;
  columns: number;
  orientation: number;
  rowDetails: Array<{ rowId: number; panelCount: number }>;
} | null {
  if (!layout) {
    return null;
  }

  return {
    panels: layout.panels.map(panel => {
      const compact: number[] = [
        r6(extractLat(panel.center)),
        r6(extractLng(panel.center)),
        ...panel.corners.flatMap(c => [r6(extractLat(c)), r6(extractLng(c))]),
        panel.rowId,
        panel.colId,
        panel.angle,
      ];
      if (panel.polygonIndex !== undefined) {
        compact.push(panel.polygonIndex);
      }
      return compact;
    }),
    totalPanels: layout.totalPanels,
    rows: layout.rows,
    columns: layout.columns,
    orientation: layout.orientation,
    rowDetails: layout.rowDetails,
  };
}
