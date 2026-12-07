import { useEffect, useRef, useState } from "react";
import { Alert, Button, Callout, Divider } from "@solarteq/design-system";

import { useEstimateStore } from "@src/entities";
import { createHideManager } from "@src/shared";
import { calculateTotalCapacity } from "@src/features/quotation/lib/calculateCapacity";

// RPS 결과를 표시하는 컴포넌트
function RpsResultDisplay() {
  const rpsResult = useEstimateStore(state => state.rpsResult);

  if (!rpsResult) {
    return null;
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("ko-KR").format(Math.round(num));
  };

  return (
    <div className="space-y-6 px-[16px] py-[12px]">
      {/* RPS 결과 표시 - 임시로 비활성화 */}
      {/* <div className="rounded-lg bg-green-50 p-[16px]">
        <h3 className="mb-4 text-lg font-semibold text-green-800">
          RPS 발전량 예측 결과
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded bg-white p-3">
            <div className="text-sm text-gray-600">연간 발전량</div>
            <div className="text-xl font-bold text-gray-900">
              {formatNumber(rpsResult.annualGeneration)} kWh
            </div>
          </div>

          <div className="rounded bg-white p-3">
            <div className="text-sm text-gray-600">설비 용량</div>
            <div className="text-xl font-bold text-gray-900">
              {Math.floor(rpsResult.capacity)} kW
            </div>
          </div>

          <div className="rounded bg-white p-3">
            <div className="text-sm text-gray-600">CO₂ 절감량</div>
            <div className="text-xl font-bold text-gray-900">
              {rpsResult.co2Reduction.toFixed(2)} t/년
            </div>
          </div>

          <div className="rounded bg-white p-3">
            <div className="text-sm text-gray-600">연간 경제적 편익</div>
            <div className="text-xl font-bold text-gray-900">
              {formatNumber(rpsResult.economicBenefit)} 원
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-sm font-medium text-gray-700">
            월별 발전량 (kWh)
          </div>
          <div className="flex h-20 items-end justify-between gap-1">
            {rpsResult.monthlyGeneration.map((generation, index) => (
              <div
                key={index}
                className="flex-1 rounded-t bg-green-400"
                style={{
                  height: `${(generation / Math.max(...rpsResult.monthlyGeneration)) * 100}%`,
                }}
                title={`${index + 1}월: ${formatNumber(generation)} kWh`}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between">
            {["1월", "4월", "7월", "10월", "12월"].map(month => (
              <div key={month} className="text-xs text-gray-500">
                {month}
              </div>
            ))}
          </div>
        </div>
      </div> */}
    </div>
  );
}

export function Step2DrawPolygon() {
  const didShowRef = useRef(false);
  const nextStep = useEstimateStore(state => state.nextStep);
  const hasDrawnPolygon = useEstimateStore(state => state.hasDrawnPolygon);

  // 슬라이더 로컬 상태 (드래그 중 임시값)
  const selectedShapeIndex = useEstimateStore(
    state => state.selectedShapeIndex
  );
  const selectedShapeAngle = useEstimateStore(
    state => state.selectedShapeAngle
  );
  const setSelectedShapeAngle = useEstimateStore(
    state => state.setSelectedShapeAngle
  );
  const shapeAngles = useEstimateStore(state => state.shapeAngles);
  const setPendingRemoveShapeIndex = useEstimateStore(
    state => state.setPendingRemoveShapeIndex
  );
  const [sliderValue, setSliderValue] = useState(selectedShapeAngle ?? 0);
  const totalPanels = useEstimateStore(state => state.totalPanels);
  // const panelLayoutSettings = useEstimateStore(
  //   state => state.panelLayoutSettings
  // );
  // const setPanelLayoutSettings = useEstimateStore(
  //   state => state.setPanelLayoutSettings
  // );
  // const detailedAddress = useEstimateStore(state => state.detailedAddress);
  // const setDetailedAddress = useEstimateStore(
  //   state => state.setDetailedAddress
  // );
  // const zipCode = useEstimateStore(state => state.zipCode);
  // 고급 설정 펼침 여부
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const displayPanels = totalPanels;
  const displayCapacity = calculateTotalCapacity(displayPanels);

  useEffect(() => {
    if (didShowRef.current) {
      return;
    }
    didShowRef.current = true;

    const popupManager = createHideManager("POPUP_PANEL_DRAW");

    if (popupManager.isVisible()) {
      Alert.show({
        title: "패널 그리기 안내",
        message:
          "패널은 여러 영역에 그릴 수 있어요. 그리기 툴을 선택해 계속 진행하세요.",
        cancelText: "오늘 그만보기",
        confirmText: "확인",
        onCancel: () => {
          popupManager.hideForDays(1);
        },
      });
    }
  }, []);

  // 선택된 shape가 바뀌면 슬라이더 값 동기화
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSliderValue(selectedShapeAngle ?? 0);
  }, [selectedShapeAngle]);

  return (
    <>
      <Divider>
        <Divider.Rectangle />
      </Divider>
      <div className="flex h-full flex-col justify-between">
        {/* 상단 */}
        <Callout variant="info">
          <Callout.Icon />
          <Callout.Description>
            그리기 도구를 이용해 패널을 그려주세요.
          </Callout.Description>
        </Callout>

        {/* RPS 결과 표시 */}
        <RpsResultDisplay />

        {/* 사용 방법 보기 접이식 섹션 */}
        <div className="border-b border-gray-100 px-[16px] pb-[8px]">
          <button
            type="button"
            onClick={() => setIsHowToOpen(v => !v)}
            className="flex w-full items-center justify-between py-[8px] text-sm text-gray-500"
          >
            <span>{isHowToOpen ? "▾" : "▸"} 사용 방법 보기</span>
          </button>
          {isHowToOpen && (
            <ol className="mb-[8px] flex flex-col gap-[6px] rounded-[8px] bg-gray-50 px-[12px] py-[10px] text-sm text-gray-600">
              <li>1. 우측 그리기(✏) 버튼 클릭</li>
              <li>2. 지도에서 클릭하며 경계선 그리기</li>
              <li>3. 마지막 점에서 우클릭으로 완성</li>
              <li>4. 구역 클릭으로 배치 방향 조절 가능</li>
            </ol>
          )}
        </div>
        {/* 배치 방향 슬라이더 */}
        <div className="flex flex-col gap-[12px] px-[16px] py-[12px]">
          {/* 구역 목록 (폴리곤이 그려진 경우) */}
          {shapeAngles.length > 0 && (
            <div className="flex flex-col gap-[4px]">
              <span className="text-xs font-medium text-gray-500">
                구역 목록
              </span>
              <div className="flex flex-col gap-[2px]">
                {shapeAngles.map((angle, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-[6px] bg-gray-50 px-[10px] py-[6px]"
                  >
                    <span className="text-sm text-gray-700">구역 {i + 1}</span>
                    <div className="flex items-center gap-[8px]">
                      <span className="font-mono text-xs text-gray-500">
                        {angle !== null ? `${angle}°` : "자동"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingRemoveShapeIndex(i)}
                        className="flex h-[20px] w-[20px] items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
                        aria-label={`구역 ${i + 1} 삭제`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 선택 상태 표시 */}
          {selectedShapeIndex !== null ? (
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                선택된 구역: {selectedShapeIndex + 1}
              </span>
              <span className="font-mono text-sm text-blue-600">
                {sliderValue}°
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-[6px]">
              <span className="text-sm text-gray-400">
                ℹ️ 구역을 클릭하면 방향을 조절할 수 있어요
              </span>
            </div>
          )}

          {/* 슬라이더 */}
          <div className="flex items-center gap-[8px]">
            <span className="text-xs text-gray-400">정남향 0°</span>
            <input
              type="range"
              min={0}
              max={180}
              step={1}
              value={sliderValue}
              disabled={selectedShapeIndex === null}
              onChange={e => setSliderValue(Number(e.target.value))}
              onPointerUp={e =>
                setSelectedShapeAngle(Number(e.currentTarget.value))
              }
              className="flex-1 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
            />
            <span className="text-xs text-gray-400">180°</span>
          </div>

          {/* 패널 수 / kW 표시 (폴리곤 그린 후에만) */}
          {hasDrawnPolygon && totalPanels > 0 && (
            <div className="flex items-center justify-between rounded-[8px] bg-blue-50 px-[12px] py-[8px]">
              <span className="text-sm text-blue-700">
                총 <strong>{displayPanels.toLocaleString()}</strong> 패널
              </span>
              <span className="text-sm font-semibold text-blue-900">
                {displayCapacity}
              </span>
            </div>
          )}

          {/* 고정된 설치 기준 정보 */}
          <div className="border-t border-gray-100 pt-[8px]">
            <button
              type="button"
              onClick={() => setIsAdvancedOpen(v => !v)}
              className="flex w-full items-center justify-between py-[4px] text-sm text-gray-500"
            >
              <span>{isAdvancedOpen ? "▾" : "▸"} 설치 기준 (고정값)</span>
            </button>

            {isAdvancedOpen && (
              <div className="mt-[8px] rounded-[8px] bg-gray-50 px-[12px] py-[10px]">
                <div className="mb-2 text-sm font-medium text-gray-700">
                  적용되는 기준값
                </div>
                <ul className="flex flex-col gap-[6px] text-xs text-gray-600">
                  <li className="flex justify-between">
                    <span>패널 용량</span>
                    <span className="font-mono">750W</span>
                  </li>
                  <li className="flex justify-between">
                    <span>경계 세트백</span>
                    <span className="font-mono">1.0m</span>
                  </li>
                  <li className="flex justify-between">
                    <span>행 간격 계수</span>
                    <span className="font-mono">1.4</span>
                  </li>
                </ul>
                <div className="mt-3 rounded-[4px] bg-blue-50 px-[8px] py-[6px] text-xs text-blue-700">
                  💡 보수적인 설계를 위해 단순 면적 대비 40~55% 낮은 용량이
                  산출됩니다.
                </div>
              </div>
            )}
          </div>
        </div>
        {/* 하단 */}
        <div className="px-[16px] py-[24px]">
          <Button
            variant="primary"
            className="w-full"
            onClick={nextStep}
            disabled={!hasDrawnPolygon}
          >
            <Button.Text>다음</Button.Text>
          </Button>
        </div>
      </div>
    </>
  );
}
