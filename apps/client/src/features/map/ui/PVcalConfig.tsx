import { useState } from "react";
// import { CapacityConfig } from "./CapacityConfig";
// import { TooltipProvider, TooltipTrigger, TOOLTIP_CONTENTS } from "./Tooltip";
// import { HistoryControls, HistoryStatus } from "./HistoryControls";
import { createHistoryManager } from "../lib/utils/historyManager";

// 가상의 폴리곤 타입 (실제 프로젝트에 맞게 수정 필요)
interface Polygon {
  id: string;
  points: { lat: number; lng: number }[];
}

interface PVcalConfigProps {
  // 폴리곤 관련
  polygons: Polygon[];
  onPolygonsChange: (polygons: Polygon[]) => void;

  // 용량 설정
  rowGap: number;
  columnGap: number;
  setback: number;
  layoutRate: number;
  onCapacityChange: (config: {
    rowGap: number;
    columnGap: number;
    setback: number;
    layoutRate: number;
  }) => void;

  // 기타
  disabled?: boolean;
  className?: string;
}

export function PVcalConfig({
  polygons,
  onPolygonsChange,
  rowGap,
  columnGap,
  setback,
  layoutRate,
  onCapacityChange,
  disabled = false,
  className = "",
}: PVcalConfigProps) {
  // 히스토리 관리자 설정
  const [historyManager] = useState(() =>
    createHistoryManager<Polygon>(
      // removeItem callback
      polygon => {
        // 실제로는 지도에서 폴리곤을 제거하는 로직 필요
        console.log("Removing polygon:", polygon.id);
      },
      // restoreItem callback
      polygon => {
        // 실제로는 지도에 폴리곤을 복원하는 로직 필요
        console.log("Restoring polygon:", polygon.id);
      },
      {
        onStateChanged: (canUndo, canRedo) => {
          // 상태 변경 시 UI 업데이트 (필요시)
          console.log("History state changed:", { canUndo, canRedo });
        },
        onItemAdded: polygon => {
          // 폴리곤 추가 시 처리
          onPolygonsChange([...polygons, polygon]);
        },
        onItemRemoved: polygon => {
          // 폴리곤 제거 시 처리
          onPolygonsChange(polygons.filter(p => p.id !== polygon.id));
        },
      }
    )
  );

  // 히스토리 관리자에 현재 상태 동기화
  const handleSaveState = () => {
    historyManager.saveState(polygons);
  };

  const handleClearAll = () => {
    historyManager.clear();
    onPolygonsChange([]);
  };

  return (
    <div
      className={`pvcal-config rounded-lg bg-white p-6 shadow-lg ${className}`}
    >
      <h2 className="mb-6 text-lg font-semibold text-gray-900">가배치 설정</h2>

      {/* 면적 지정 안내 */}
      <div className="mb-6 rounded-lg bg-blue-50 p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm font-medium text-blue-900">
            면적 지정 방법
          </span>
          {/* <TooltipTrigger content={TOOLTIP_CONTENTS.areaSelection}> */}
          <svg
            className="h-4 w-4 text-blue-600"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          {/* </TooltipTrigger> */}
        </div>
        <div className="text-sm text-blue-700">
          좌클릭으로 모서리 지정, 마지막 모서리는 우클릭으로 완성하세요.
        </div>
      </div>

      {/* 방향 선택은 Step2DrawPolygon에서 슬라이더로 관리 */}

      {/* 용량 설정 */}
      {/* <div className="mb-6">
          <CapacityConfig
            rowGap={rowGap}
            columnGap={columnGap}
            setback={setback}
            layoutRate={layoutRate}
            onChange={onCapacityChange}
            disabled={disabled}
          />
        </div> */}

      {/* 적용 버튼 */}
      <button
        type="button"
        onClick={() => {
          onCapacityChange({
            rowGap,
            columnGap,
            setback,
            layoutRate,
          });
        }}
        disabled={disabled}
        className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        적용
      </button>

      {/* 히스토리 컨트롤 */}
      {/* <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-900">편집 도구</h3>
            <HistoryStatus historyManager={historyManager} />
          </div>
          <HistoryControls historyManager={historyManager} />
        </div> */}
    </div>
  );
}
