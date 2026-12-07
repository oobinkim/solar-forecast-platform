# Capacity Adjustment Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Step 2 패널 배치 화면에 "고급 설정" 접이식 섹션을 추가하여 행 간격·경계 이격거리·모듈 마진·유지보수 통로·배치 효율률을 조정할 수 있도록 한다.

**Architecture:** 설정값은 `useEstimateStore`의 `panelLayoutSettings` 객체에 저장된다. `efficiencyRate`는 표시 전용 보정 계수이고, 나머지 4개 값은 `PanelConfig`를 통해 알고리즘에 주입된다. `Map.tsx`에서 `useMemo`로 `panelConfig`를 조립하여 `MapControl`에 내려주고, `MapControl`에서 `updatePanelConfig(newConfig)` 패턴으로 DrawingManager 재초기화 없이 재계산을 트리거한다.

**Tech Stack:** React, TypeScript, Zustand (devtools), Vitest, Tailwind CSS

---

### Task 1: PanelConfig 타입에 3개 필드 추가

**Files:**
- Modify: `src/features/map/model/type.d.ts:3-9`

**Step 1: 타입 수정**

```typescript
// type.d.ts PanelConfig 인터페이스를 다음으로 교체
interface PanelConfig {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly layoutAngleDeg?: number; // null/undefined = 자동(긴 변 기준), 0~180 = 수동 지정(0=정남향)
  readonly boundarySetbackM?: number;       // 경계 이격거리 (기본 0.15m)
  readonly modulePaddingMm?: number;        // 모듈 크기 마진 (기본 0mm)
  readonly maintenanceRowInterval?: number; // 유지보수 통로 (기본 0 = 없음)
}
```

**Step 2: 타입 체크 확인**

```bash
npx tsc --noEmit
```

Expected: 에러 없음

**Step 3: 커밋**

```bash
git add src/features/map/model/type.d.ts
git commit -m "feat: PanelConfig에 boundarySetbackM, modulePaddingMm, maintenanceRowInterval 추가"
```

---

### Task 2: useEstimateStore에 panelLayoutSettings 추가

**Files:**
- Modify: `src/entities/estimate/model/useEstimateStore.ts`

**Step 1: PanelLayoutSettings 인터페이스와 state/action/initialState 추가**

`EstimateState` 인터페이스 마지막(`selectedShapeAngle` 아래)에 추가:
```typescript
/** 패널 배치 레이아웃 고급 설정 */
panelLayoutSettings: PanelLayoutSettings;
```

`EstimateActions` 인터페이스에 추가:
```typescript
/** 패널 배치 설정 부분 업데이트 */
setPanelLayoutSettings: (partial: Partial<PanelLayoutSettings>) => void;
```

파일 최상단 import 바로 아래(line 1 뒤)에 인터페이스 정의 추가:
```typescript
interface PanelLayoutSettings {
  rowGapMm: number;               // 기본 1200 (1.2m)
  boundarySetbackM: number;       // 기본 0.15m
  modulePaddingMm: number;        // 기본 0mm
  maintenanceRowInterval: number; // 기본 0 (없음)
  efficiencyRate: number;         // 기본 100 (%)
}
```

`initialState`에 추가:
```typescript
panelLayoutSettings: {
  rowGapMm: 1200,
  boundarySetbackM: 0.15,
  modulePaddingMm: 0,
  maintenanceRowInterval: 0,
  efficiencyRate: 100,
},
```

`(set, get) => ({...})` 구현부에 액션 추가 (`setSelectedShapeAngle` 아래):
```typescript
setPanelLayoutSettings: (partial: Partial<PanelLayoutSettings>) => {
  set(
    state => ({
      panelLayoutSettings: { ...state.panelLayoutSettings, ...partial },
    }),
    false,
    "setPanelLayoutSettings"
  );
},
```

`resetStore`가 `initialState`를 사용하므로 리셋은 자동으로 포함된다.

**Step 2: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 없음

**Step 3: 커밋**

```bash
git add src/entities/estimate/model/useEstimateStore.ts
git commit -m "feat: useEstimateStore에 panelLayoutSettings + setPanelLayoutSettings 추가"
```

---

### Task 3: calculatePanelLayout 알고리즘 파라미터 3개 적용 (TDD)

**Files:**
- Modify: `src/features/map/lib/panel/calculatePanelLayout.ts:68-176`
- Modify: `tests/features/map/panel/calculatePanelLayout.test.ts`

**Step 1: 실패 테스트 작성**

`tests/features/map/panel/calculatePanelLayout.test.ts` 파일 끝에 새 describe 블록 추가:

```typescript
describe("고급 설정 파라미터 동작", () => {
  // 공통 폴리곤: 위도 37.5°, 경도 127.0° 기준 약 100m×50m 직사각형
  const polygon = makeTestPolygon();

  it("boundarySetbackM=0 이면 SAFETY_MARGIN=0.15 보다 패널 수가 같거나 많다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const noSetback = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      boundarySetbackM: 0,
    });
    expect(noSetback.totalPanels).toBeGreaterThanOrEqual(baseline.totalPanels);
  });

  it("modulePaddingMm=200 이면 피치가 늘어나 기본값보다 패널 수가 같거나 적다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const withPadding = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      modulePaddingMm: 200,
    });
    expect(withPadding.totalPanels).toBeLessThanOrEqual(baseline.totalPanels);
  });

  it("maintenanceRowInterval=3 이면 기본값보다 패널 수가 적다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const withMaintenance = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      maintenanceRowInterval: 3,
    });
    expect(withMaintenance.totalPanels).toBeLessThan(baseline.totalPanels);
  });

  it("maintenanceRowInterval=0 이면 기본값과 패널 수가 동일하다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const noMaintenance = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      maintenanceRowInterval: 0,
    });
    expect(noMaintenance.totalPanels).toBe(baseline.totalPanels);
  });
});
```

**Step 2: 테스트 실패 확인**

```bash
npx vitest run tests/features/map/panel/calculatePanelLayout.test.ts
```

Expected: "고급 설정 파라미터 동작" 스위트의 테스트 3개 FAIL (maintenanceRowInterval 관련), 나머지 pass

**Step 3: calculatePanelLayout.ts 알고리즘 수정**

`calculatePanelLayoutForPolygon` 함수 내부 (`src/features/map/lib/panel/calculatePanelLayout.ts`):

**3a. pitch 계산 (line 70~74) — modulePaddingMm 적용**

기존:
```typescript
const gapM = (config.gapMm ?? 10) / 1000;
const rowGapM = (config.rowGapMm ?? 1200) / 1000;

const panelPitchX = panelWidthM + gapM;
const panelPitchY = panelHeightM + rowGapM;
```

변경:
```typescript
const gapM = (config.gapMm ?? 10) / 1000;
const rowGapM = (config.rowGapMm ?? 1200) / 1000;
const paddingM = (config.modulePaddingMm ?? 0) / 1000;

const panelPitchX = panelWidthM + gapM + paddingM;
const panelPitchY = panelHeightM + rowGapM + paddingM;
```

**3b. SAFETY_MARGIN (line 94) — boundarySetbackM으로 교체**

기존:
```typescript
const halfW = panelWidthM / 2;
const SAFETY_MARGIN = 0.15;
```

변경:
```typescript
const halfW = panelWidthM / 2;
const boundarySetback = config.boundarySetbackM ?? 0.15;
```

**3c. SAFETY_MARGIN 사용처 2곳 (line 106~107) — boundarySetback으로 교체**

기존:
```typescript
const minXAllowed = segStartX + halfW + SAFETY_MARGIN;
const maxXAllowed = segEndX - halfW - SAFETY_MARGIN;
```

변경:
```typescript
const minXAllowed = segStartX + halfW + boundarySetback;
const maxXAllowed = segEndX - halfW - boundarySetback;
```

**3d. row 루프 (line 96) — maintenanceRowInterval 적용**

기존:
```typescript
for (let row = 0; row < maxRows; row++) {
```

변경:
```typescript
const maintenanceInterval = config.maintenanceRowInterval ?? 0;
for (let row = 0; row < maxRows; row++) {
  if (maintenanceInterval > 0 && (row + 1) % maintenanceInterval === 0) continue;
```

(단, `continue`는 `for` 바로 다음 줄에 배치하고, 기존 `const rowY = startY + ...` 코드 앞에 위치)

**Step 4: 테스트 통과 확인**

```bash
npx vitest run tests/features/map/panel/calculatePanelLayout.test.ts
```

Expected: 모든 테스트 PASS

**Step 5: 전체 테스트 확인**

```bash
npx vitest run
```

Expected: 기존 테스트 모두 PASS

**Step 6: 커밋**

```bash
git add src/features/map/lib/panel/calculatePanelLayout.ts tests/features/map/panel/calculatePanelLayout.test.ts
git commit -m "feat: calculatePanelLayout에 boundarySetbackM, modulePaddingMm, maintenanceRowInterval 적용"
```

---

### Task 4: Map.tsx — panelLayoutSettings 구독 + panelConfig useMemo 조립

**Files:**
- Modify: `src/widgets/map/ui/Map.tsx`

**Step 1: panelLayoutSettings 구독 추가**

`Map.tsx` 내 `setSelectedShapeAngle` 구독 아래에 추가:

```typescript
const panelLayoutSettings = useEstimateStore(
  state => state.panelLayoutSettings
);
```

**Step 2: panelConfig useMemo 추가**

`handleShapeSelected` useCallback 아래에 추가:

```typescript
const panelConfig = useMemo(
  () => ({
    widthMm: 1000,
    heightMm: 2000,
    gapMm: 10,
    rowGapMm: panelLayoutSettings.rowGapMm,
    boundarySetbackM: panelLayoutSettings.boundarySetbackM,
    modulePaddingMm: panelLayoutSettings.modulePaddingMm,
    maintenanceRowInterval: panelLayoutSettings.maintenanceRowInterval,
  }),
  [panelLayoutSettings]
);
```

**Step 3: MapControl에 panelConfig prop 전달**

기존:
```tsx
<MapControl
  map={mapInstance}
  enableAreaCalculation={true}
  enablePanelLayout={true}
  onShapeSelected={handleShapeSelected}
  ...
/>
```

변경:
```tsx
<MapControl
  map={mapInstance}
  enableAreaCalculation={true}
  enablePanelLayout={true}
  panelConfig={panelConfig}
  onShapeSelected={handleShapeSelected}
  ...
/>
```

**Step 4: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 없음

**Step 5: 커밋**

```bash
git add src/widgets/map/ui/Map.tsx
git commit -m "feat: Map.tsx에 panelLayoutSettings 구독 및 panelConfig useMemo 조립"
```

---

### Task 5: MapControl.tsx — panelConfig 변경 시 updatePanelConfig useEffect 추가

**Files:**
- Modify: `src/features/map/ui/MapControl.tsx:13-36` (panelConfig prop 타입 확장 + useEffect 추가)

**Step 1: panelConfig prop 타입에 3개 필드 추가**

기존 `MapTypeControlProps`:
```typescript
readonly panelConfig?: {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
};
```

변경:
```typescript
readonly panelConfig?: {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly boundarySetbackM?: number;
  readonly modulePaddingMm?: number;
  readonly maintenanceRowInterval?: number;
};
```

**Step 2: panelConfig 변경 감지 useEffect 추가**

`selectedShapeAngle` useEffect (line 183-186) 아래에 추가:

```typescript
// panelConfig 변경 시 DrawingManager 재초기화 없이 재계산
useEffect(() => {
  if (!enablePanelLayout || !panelConfig) return;
  updatePanelConfig(panelConfig);
}, [panelConfig, enablePanelLayout, updatePanelConfig]);
```

**Step 3: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 없음

**Step 4: 커밋**

```bash
git add src/features/map/ui/MapControl.tsx
git commit -m "feat: MapControl에 panelConfig 변경 시 updatePanelConfig 호출 useEffect 추가"
```

---

### Task 6: Step2DrawPolygon.tsx — 접이식 고급 설정 섹션 추가

**Files:**
- Modify: `src/features/estimate/ui/Step2DrawPolygon.tsx`

**Step 1: 로컬 state 및 store 구독 추가**

컴포넌트 상단(기존 `sliderValue` 아래)에 추가:

```typescript
const panelLayoutSettings = useEstimateStore(
  state => state.panelLayoutSettings
);
const setPanelLayoutSettings = useEstimateStore(
  state => state.setPanelLayoutSettings
);

// 고급 설정 펼침 여부
const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

// 슬라이더 드래그 중 임시값 (로컬)
const [localRowGap, setLocalRowGap] = useState(
  panelLayoutSettings.rowGapMm / 1000
);
const [localBoundarySetback, setLocalBoundarySetback] = useState(
  panelLayoutSettings.boundarySetbackM
);
const [localModulePadding, setLocalModulePadding] = useState(
  panelLayoutSettings.modulePaddingMm
);
const [localEfficiencyRate, setLocalEfficiencyRate] = useState(
  panelLayoutSettings.efficiencyRate
);
```

**Step 2: 표시 패널 수 계산 추가**

기존 `const totalPanels = useEstimateStore(...)` 아래에 추가:

```typescript
const displayPanels = Math.floor(
  totalPanels * panelLayoutSettings.efficiencyRate / 100
);
const displayCapacity = calculateTotalCapacity(displayPanels);
```

**Step 3: 패널 수/kW 표시 영역 수정**

기존:
```tsx
{hasDrawnPolygon && totalPanels > 0 && (
  <div className="flex items-center justify-between rounded-[8px] bg-blue-50 px-[12px] py-[8px]">
    <span className="text-sm text-blue-700">
      총 <strong>{totalPanels.toLocaleString()}</strong> 패널
    </span>
    <span className="text-sm font-semibold text-blue-900">
      {calculateTotalCapacity(totalPanels)}
    </span>
  </div>
)}
```

변경:
```tsx
{hasDrawnPolygon && totalPanels > 0 && (
  <div className="flex items-center justify-between rounded-[8px] bg-blue-50 px-[12px] py-[8px]">
    <span className="text-sm text-blue-700">
      총 <strong>{displayPanels.toLocaleString()}</strong> 패널
      {panelLayoutSettings.efficiencyRate < 100 && (
        <span className="ml-1 text-xs text-blue-400">
          (효율률 {panelLayoutSettings.efficiencyRate}%)
        </span>
      )}
    </span>
    <span className="text-sm font-semibold text-blue-900">
      {displayCapacity}
    </span>
  </div>
)}
```

**Step 4: 고급 설정 섹션 JSX 추가**

패널 수/kW 표시 div 아래(`</div>` — `flex flex-col gap-[12px]` 닫히기 전)에 추가:

```tsx
{/* 고급 설정 접이식 섹션 */}
<div className="border-t border-gray-100 pt-[8px]">
  <button
    type="button"
    onClick={() => setIsAdvancedOpen(v => !v)}
    className="flex w-full items-center justify-between py-[4px] text-sm text-gray-500"
  >
    <span>{isAdvancedOpen ? "▾" : "▸"} 고급 설정</span>
  </button>

  {isAdvancedOpen && (
    <div className="mt-[8px] flex flex-col gap-[12px]">
      {/* 행 간격 */}
      <div className="flex flex-col gap-[4px]">
        <div className="flex justify-between text-xs text-gray-500">
          <span>행 간격</span>
          <span>{localRowGap.toFixed(1)}m</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={2.0}
          step={0.1}
          value={localRowGap}
          onChange={e => setLocalRowGap(Number(e.target.value))}
          onPointerUp={e =>
            setPanelLayoutSettings({
              rowGapMm: Math.round(Number(e.currentTarget.value) * 1000),
            })
          }
          className="w-full accent-blue-600"
        />
      </div>

      {/* 경계 이격거리 */}
      <div className="flex flex-col gap-[4px]">
        <div className="flex justify-between text-xs text-gray-500">
          <span>경계 이격거리</span>
          <span>{localBoundarySetback.toFixed(2)}m</span>
        </div>
        <input
          type="range"
          min={0}
          max={1.0}
          step={0.05}
          value={localBoundarySetback}
          onChange={e => setLocalBoundarySetback(Number(e.target.value))}
          onPointerUp={e =>
            setPanelLayoutSettings({
              boundarySetbackM: Number(e.currentTarget.value),
            })
          }
          className="w-full accent-blue-600"
        />
      </div>

      {/* 모듈 마진 */}
      <div className="flex flex-col gap-[4px]">
        <div className="flex justify-between text-xs text-gray-500">
          <span>모듈 마진</span>
          <span>{localModulePadding}mm</span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          step={5}
          value={localModulePadding}
          onChange={e => setLocalModulePadding(Number(e.target.value))}
          onPointerUp={e =>
            setPanelLayoutSettings({
              modulePaddingMm: Number(e.currentTarget.value),
            })
          }
          className="w-full accent-blue-600"
        />
      </div>

      {/* 유지보수 통로 */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">유지보수 통로</span>
        <select
          value={panelLayoutSettings.maintenanceRowInterval}
          onChange={e =>
            setPanelLayoutSettings({
              maintenanceRowInterval: Number(e.target.value),
            })
          }
          className="rounded border border-gray-200 px-[6px] py-[2px] text-xs"
        >
          <option value={0}>없음</option>
          <option value={3}>3행마다</option>
          <option value={4}>4행마다</option>
          <option value={5}>5행마다</option>
          <option value={6}>6행마다</option>
          <option value={8}>8행마다</option>
        </select>
      </div>

      {/* 배치 효율률 */}
      <div className="flex flex-col gap-[4px]">
        <div className="flex justify-between text-xs text-gray-500">
          <span>배치 효율률</span>
          <span>{localEfficiencyRate}%</span>
        </div>
        <input
          type="range"
          min={60}
          max={100}
          step={1}
          value={localEfficiencyRate}
          onChange={e => setLocalEfficiencyRate(Number(e.target.value))}
          onPointerUp={e =>
            setPanelLayoutSettings({
              efficiencyRate: Number(e.currentTarget.value),
            })
          }
          className="w-full accent-blue-600"
        />
      </div>
    </div>
  )}
</div>
```

**Step 5: 타입 체크 + 빌드**

```bash
npx tsc --noEmit
npx vite build 2>&1 | tail -20
```

Expected: 에러 없음

**Step 6: 전체 테스트**

```bash
npx vitest run
```

Expected: 모든 테스트 PASS

**Step 7: 커밋**

```bash
git add src/features/estimate/ui/Step2DrawPolygon.tsx
git commit -m "feat: Step2DrawPolygon에 고급 설정 접이식 섹션 추가 (행간격/이격/마진/통로/효율률)"
```

---

### Task 7: 통합 검증

**Step 1: tsc + vitest + build**

```bash
npx tsc --noEmit && npx vitest run && npx vite build 2>&1 | tail -20
```

Expected: 타입 에러 없음 / 테스트 전부 PASS / 빌드 성공

**Step 2: 최종 커밋 (필요 시)**

모든 검증 통과 후 단계별 커밋이 이미 완료되어 있으므로 추가 커밋 불필요. 완료.
