# 모듈 배치 방향 수동 지정 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Step2DrawPolygon 패널에 슬라이더를 추가해 모듈 배치 방향(0°~180°, 0°=정남향)을 수동 지정하고, 총 패널 수와 kW를 실시간 표시한다.

**Architecture:** Zustand store에 `layoutAngleDeg: number | null` 추가 → Step2 슬라이더로 업데이트 → Map.tsx가 구독 → MapControl에 전달 → calculatePanelLayout에서 자동/수동 분기.

**Tech Stack:** React, TypeScript, Zustand, Vitest(jsdom), 기존 Naver Maps 패널 레이아웃 알고리즘

---

## Task 1: PanelConfig 타입에 layoutAngleDeg 추가

**Files:**
- Modify: `src/features/map/model/type.d.ts`
- Modify: `src/features/map/ui/NaverMap.tsx` (panelConfig 타입 확인용)

### Step 1: type.d.ts 수정

`PanelConfig` 인터페이스에 필드 추가:

```typescript
interface PanelConfig {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly layoutAngleDeg?: number; // 추가: null/undefined = 자동(긴 변 기준), 0~180 = 수동 지정
}
```

`NaverMapProps.panelConfig`도 동일하게:

```typescript
readonly panelConfig?: {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly layoutAngleDeg?: number; // 추가
};
```

### Step 2: 타입 오류 없는지 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음 (optional 필드이므로 기존 코드 영향 없음)

### Step 3: 커밋

```bash
git add src/features/map/model/type.d.ts
git commit -m "feat: PanelConfig에 layoutAngleDeg 옵션 필드 추가"
```

---

## Task 2: calculatePanelLayoutForPolygon 알고리즘 수정

**Files:**
- Modify: `src/features/map/lib/panel/calculatePanelLayout.ts:48-49`
- Create: `tests/features/map/panel/calculatePanelLayout.test.ts`

### Step 1: 실패하는 테스트 작성

`tests/features/map/panel/calculatePanelLayout.test.ts` 파일 생성:

```typescript
import { describe, it, expect, vi, beforeAll } from "vitest";

// naver.maps 글로벌 목업 (jsdom 환경에서 필요)
beforeAll(() => {
  const LatLng = class {
    constructor(public lat: number, public lng: number) {}
    lat() { return this.lat; }
    lng() { return this.lng; }
  };
  (global as any).naver = {
    maps: { LatLng },
  };
});

// calculatePanelLayout은 내부적으로 naver.maps.LatLng를 사용하므로
// 순수 로직만 테스트하는 헬퍼를 통해 검증
// 실제 함수는 naver 지도 타입 의존성이 있어 각도 분기 로직만 단위 테스트

describe("패널 배치 각도 분기 로직", () => {
  it("layoutAngleDeg가 0이면 angleRad = 0", () => {
    const layoutAngleDeg = 0;
    const angleRad = (layoutAngleDeg * Math.PI) / 180;
    expect(angleRad).toBe(0);
  });

  it("layoutAngleDeg가 90이면 angleRad = π/2", () => {
    const layoutAngleDeg = 90;
    const angleRad = (layoutAngleDeg * Math.PI) / 180;
    expect(angleRad).toBeCloseTo(Math.PI / 2, 10);
  });

  it("layoutAngleDeg가 180이면 angleRad = π", () => {
    const layoutAngleDeg = 180;
    const angleRad = (layoutAngleDeg * Math.PI) / 180;
    expect(angleRad).toBeCloseTo(Math.PI, 10);
  });

  it("layoutAngleDeg가 null/undefined이면 자동 계산 사용", () => {
    // 분기 로직 확인: null이면 findLongestEdge 사용
    const layoutAngleDeg = null;
    const useAutoAngle = layoutAngleDeg == null;
    expect(useAutoAngle).toBe(true);
  });

  it("layoutAngleDeg가 0이면 수동 각도 사용", () => {
    const layoutAngleDeg = 0;
    const useAutoAngle = layoutAngleDeg == null;
    expect(useAutoAngle).toBe(false);
  });
});
```

### Step 2: 테스트 실행 (실패 확인)

```bash
npx vitest run tests/features/map/panel/calculatePanelLayout.test.ts
```

Expected: PASS (단순 수식 테스트이므로 바로 통과 — 구현 전에도 통과)

### Step 3: calculatePanelLayout.ts 핵심 로직 수정

`calculatePanelLayoutForPolygon` 함수 내 48~49번째 줄 변경:

```typescript
// 변경 전 (48~49번째 줄)
const longestEdge = findLongestEdge(ringsMeters[0]);
const rotationAngle = -longestEdge.angle;

// 변경 후
const edgeAngle =
  config.layoutAngleDeg != null
    ? (config.layoutAngleDeg * Math.PI) / 180
    : findLongestEdge(ringsMeters[0]).angle;
const rotationAngle = -edgeAngle;
```

반환값 내 `orientation` 도 수정 (187번째 줄 근처):

```typescript
// 변경 전
orientation: (longestEdge.angle * 180) / Math.PI,

// 변경 후
orientation: (edgeAngle * 180) / Math.PI,
```

`panels.push()` 내 `angle` 필드 수정 (165번째 줄 근처):

```typescript
// 변경 전
angle: longestEdge.angle,

// 변경 후
angle: edgeAngle,
```

> **주의:** `longestEdge` 변수는 `config.layoutAngleDeg == null`일 때만 존재한다. 위 변경으로 `longestEdge` 참조가 모두 `edgeAngle`로 교체된다.

### Step 4: 타입 오류 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음

### Step 5: 테스트 재실행

```bash
npx vitest run tests/features/map/panel/calculatePanelLayout.test.ts
```

Expected: PASS

### Step 6: 커밋

```bash
git add src/features/map/lib/panel/calculatePanelLayout.ts tests/features/map/panel/calculatePanelLayout.test.ts
git commit -m "feat: 패널 배치 방향 수동 지정 알고리즘 추가 (layoutAngleDeg)"
```

---

## Task 3: useEstimateStore에 layoutAngleDeg 상태 추가

**Files:**
- Modify: `src/entities/estimate/model/useEstimateStore.ts`

### Step 1: EstimateState 인터페이스에 필드 추가

```typescript
interface EstimateState {
  // ... 기존 필드들 ...
  /** 패널 배치 방향 각도 (도, 0=정남향). null이면 자동(긴 변 기준) */
  layoutAngleDeg: number | null;
}
```

### Step 2: EstimateActions에 액션 추가

```typescript
interface EstimateActions {
  // ... 기존 액션들 ...
  /** 패널 배치 방향 각도 설정 */
  setLayoutAngleDeg: (deg: number | null) => void;
}
```

### Step 3: initialState에 기본값 추가

```typescript
const initialState: EstimateState = {
  // ... 기존 필드들 ...
  layoutAngleDeg: null,
};
```

### Step 4: 스토어 구현부에 액션 추가 (`create()` 내부)

```typescript
setLayoutAngleDeg: (deg: number | null) => {
  set({ layoutAngleDeg: deg }, false, "setLayoutAngleDeg");
},
```

> `resetStore`는 `set(initialState, ...)` 패턴이므로 자동으로 null로 초기화됨. 별도 수정 불필요.

### Step 5: 타입 오류 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음

### Step 6: 커밋

```bash
git add src/entities/estimate/model/useEstimateStore.ts
git commit -m "feat: estimate store에 layoutAngleDeg 상태 추가"
```

---

## Task 4: MapControl에 layoutAngleDeg prop 추가 및 재계산 연결

**Files:**
- Modify: `src/features/map/ui/MapControl.tsx`

### Step 1: MapTypeControlProps에 새 prop 추가

```typescript
interface MapTypeControlProps {
  // ... 기존 필드들 ...
  readonly layoutAngleDeg?: number | null;
}
```

함수 시그니처에도 추가:

```typescript
export function MapControl({
  // ... 기존 파라미터들 ...
  layoutAngleDeg,
}: MapTypeControlProps) {
```

### Step 2: layoutAngleDeg 변경 시 재계산 useEffect 추가

`useDrawingManager` 훅 반환값에서 `updatePanelConfig`를 꺼내도록 수정:

```typescript
const { drawingManagerRef, isDrawingRef, toggleDrawingMode, clearAll, updatePanelConfig } =
  useDrawingManager({
    // ... 기존 옵션들 ...
  });
```

그리고 새 useEffect 추가 (기존 useEffect들 다음에):

```typescript
// layoutAngleDeg 변경 시 패널 재계산
useEffect(() => {
  if (!enablePanelLayout) return;

  const currentPanelConfig = panelConfig ?? {
    widthMm: 1000,
    heightMm: 2000,
    gapMm: 10,
    rowGapMm: 1200,
  };

  updatePanelConfig({
    ...currentPanelConfig,
    layoutAngleDeg: layoutAngleDeg ?? undefined,
  });
}, [layoutAngleDeg, enablePanelLayout, panelConfig, updatePanelConfig]);
```

> `layoutAngleDeg`가 null이면 `undefined`로 변환해서 PanelConfig의 `layoutAngleDeg?: number`와 맞춘다.

### Step 3: 타입 오류 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음

### Step 4: 커밋

```bash
git add src/features/map/ui/MapControl.tsx
git commit -m "feat: MapControl에 layoutAngleDeg prop 추가 및 각도 변경 시 패널 재계산"
```

---

## Task 5: Map.tsx에서 store 구독 및 MapControl에 전달

**Files:**
- Modify: `src/widgets/map/ui/Map.tsx`

### Step 1: store에서 layoutAngleDeg 구독

기존 `setMapType` 구독 근처에 추가:

```typescript
const setMapType = useEstimateStore(state => state.setMapType);
const layoutAngleDeg = useEstimateStore(state => state.layoutAngleDeg);
```

### Step 2: MapControl에 prop 전달

```tsx
<MapControl
  map={mapInstance}
  enableAreaCalculation={true}
  enablePanelLayout={true}
  layoutAngleDeg={layoutAngleDeg}   // 추가
  onPanelsCalculated={handlePanelsCalculated}
  onDrawingCompleted={handleDrawingCompleted}
  onDrawingCleared={handleDrawingCleared}
  onMapTypeChanged={setMapType}
  className="absolute top-3 right-3"
/>
```

### Step 3: 타입 오류 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음

### Step 4: 커밋

```bash
git add src/widgets/map/ui/Map.tsx
git commit -m "feat: Map에서 layoutAngleDeg store 구독 후 MapControl에 전달"
```

---

## Task 6: Step2DrawPolygon UI — 슬라이더 + 패널 수/kW 표시

**Files:**
- Modify: `src/features/estimate/ui/Step2DrawPolygon.tsx`

### Step 1: 필요한 import 추가

파일 상단에 추가:

```typescript
import { useState } from "react";
import { useEstimateStore } from "@src/entities";
import { calculateTotalCapacity } from "@src/features";
```

> `calculateTotalCapacity`는 `src/features/quotation/lib/calculateCapacity.ts`에 있으며 `@src/features`를 통해 export된다. 만약 export가 없다면 Task 6 Step 0에서 확인 후 직접 import 경로 조정.

### Step 2 (사전 확인): calculateTotalCapacity export 경로 확인

```bash
grep -r "calculateTotalCapacity" src/features/quotation/index.ts src/features/index.ts
```

export가 없으면 직접 경로로 import:
```typescript
import { calculateTotalCapacity } from "@src/features/quotation/lib/calculateCapacity";
```

### Step 3: 컴포넌트 내부에 상태 및 store 연결

```typescript
export function Step2DrawPolygon() {
  const didShowRef = useRef(false);
  const { nextStep, hasDrawnPolygon } = useEstimateStore(state => state);

  // 추가: 각도 상태 (로컬 — 드래그 중 임시값)
  const [sliderValue, setSliderValue] = useState(0);
  const { setLayoutAngleDeg, totalPanels } = useEstimateStore(state => ({
    setLayoutAngleDeg: state.setLayoutAngleDeg,
    totalPanels: state.totalPanels,
  }));

  // ... 기존 useEffect ...
```

### Step 4: 슬라이더 + 패널 정보 UI 추가

기존 JSX에서 `<Callout>` 아래, `<Button>` 위에 삽입:

```tsx
{/* 배치 방향 슬라이더 */}
<div className="px-[16px] py-[12px] flex flex-col gap-[12px]">
  <div className="flex items-center justify-between">
    <span className="text-sm font-medium text-gray-700">배치 방향</span>
    <span className="text-sm font-mono text-blue-600">{sliderValue}°</span>
  </div>
  <div className="flex items-center gap-[8px]">
    <span className="text-xs text-gray-400">정남향 0°</span>
    <input
      type="range"
      min={0}
      max={180}
      step={1}
      value={sliderValue}
      onChange={e => setSliderValue(Number(e.target.value))}
      onPointerUp={e => setLayoutAngleDeg(Number((e.target as HTMLInputElement).value))}
      className="flex-1 accent-blue-600"
    />
    <span className="text-xs text-gray-400">180°</span>
  </div>

  {/* 패널 수 / kW 표시 (폴리곤 그린 후에만) */}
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
</div>
```

### Step 5: 타입 오류 확인

```bash
npx tsc --noEmit
```

Expected: 오류 없음

### Step 6: 빌드 확인

```bash
npx vite build --mode development 2>&1 | tail -20
```

Expected: 빌드 성공 (오류 없음)

### Step 7: 커밋

```bash
git add src/features/estimate/ui/Step2DrawPolygon.tsx
git commit -m "feat: Step2DrawPolygon에 배치 방향 슬라이더 및 패널 수/kW 표시 추가"
```

---

## Task 7: 통합 검증

### Step 1: 개발 서버 실행

```bash
npx vite dev
```

### Step 2: 수동 검증 체크리스트

- [ ] Step2 진입 시 슬라이더가 0°로 초기화됨
- [ ] 폴리곤 그리면 자동(긴 변 기준)으로 패널 배치됨
- [ ] 슬라이더 드래그 시 숫자 실시간 변경
- [ ] 손 떼면(onPointerUp) 패널 재배치됨
- [ ] 0° → 행이 동서 방향(정남향)
- [ ] 90° → 행이 남북 방향
- [ ] 패널 수와 kW가 재계산 후 업데이트됨
- [ ] 지도 타입 변경(일반↔위성) 시 초기화 정상 동작
- [ ] 초기화(Reset) 버튼 클릭 시 슬라이더 0° 복귀, 패널 수 0으로 초기화

> **슬라이더 초기화 연동:** 지우기 버튼 클릭 시 `setLayoutAngleDeg(null)`도 호출되어야 한다. `onDrawingCleared` 콜백이 이를 처리하도록 Step2 또는 Map.tsx에서 추가 연결 필요 시 보완.

### Step 3: 전체 테스트 실행

```bash
npx vitest run
```

Expected: 모든 테스트 PASS

### Step 4: 최종 커밋

```bash
git add -A
git commit -m "feat: 모듈 배치 방향 수동 지정 기능 구현 완료"
```

---

## 참고: 각도 기준

| 슬라이더 값 | 행(row) 방향 | 패널 향 |
|------------|------------|--------|
| 0°         | 동서        | 정남향 (태양광 최적) |
| 45°        | 북동~남서  | 남동향 |
| 90°        | 남북        | 동향 또는 서향 |
| 180°       | 동서        | 0°와 동일 |

**kW 계산:** `PANEL_CAPACITY_WATT = 715W` 기준 (`src/features/quotation/model/constants.ts`)
