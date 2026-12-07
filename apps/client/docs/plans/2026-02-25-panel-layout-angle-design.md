# 모듈 배치 방향 수동 지정 기능 설계

**날짜:** 2026-02-25
**상태:** 승인됨

## 배경

PVcal 시스템에서 현재 패널 배치 방향은 지정 면적의 가장 긴 변 방향을 자동으로 사용한다. 사업 구도(RPS/IPP)에 따라 배치 방향을 수동으로 조정할 수 있어야 한다.

## 요구사항

- 슬라이더(0°~180°)로 배치 방향 수동 지정
- 0° = 정남향(태양광 기준, 행이 동서 방향)
- 기본값: null (자동, 현재 긴 변 기준 유지)
- 슬라이더 손 뗀 후(onPointerUp) 재계산
- Step2DrawPolygon 사이드 패널에 슬라이더 + 총 패널 수 + kW 표시

## 아키텍처

### 데이터 흐름

```
[useEstimateStore]
  └─ layoutAngleDeg: number | null

[Step2DrawPolygon]
  ├─ 슬라이더 (0°~180°)
  ├─ 총 패널 수 (store.totalPanels)
  ├─ kW (calculateTotalCapacity(totalPanels))
  └─ onPointerUp → setLayoutAngleDeg(value)

[Map.tsx]
  └─ layoutAngleDeg 구독 → panelConfig에 포함
     └─ drawingManager.calculatePanels(newConfig)
        └─ calculatePanelLayout → calculatePanelLayoutForPolygon
           └─ layoutAngleDeg != null
              ? angleRad = layoutAngleDeg * π / 180
              : findLongestEdge() 자동 계산
```

### 각도 변환 규칙

| 사용자 각도 | 행(row) 방향 | angleRad |
|------------|------------|---------|
| 0°         | 동서(정남향) | 0       |
| 45°        | 북동~남서   | π/4     |
| 90°        | 남북        | π/2     |
| 180°       | 동서(동일)  | π       |

## 변경 파일

### 1. `src/entities/estimate/model/useEstimateStore.ts`
- `EstimateState`에 `layoutAngleDeg: number | null` 추가
- `EstimateActions`에 `setLayoutAngleDeg` 추가
- 초기값: `null` (자동)

### 2. `src/features/map/model/type.d.ts`
- `PanelConfig`에 `layoutAngleDeg?: number` 추가
- `NaverMapProps.panelConfig`에도 반영

### 3. `src/features/map/lib/panel/calculatePanelLayout.ts`
```typescript
// 현재
const longestEdge = findLongestEdge(ringsMeters[0]);
const rotationAngle = -longestEdge.angle;

// 변경 후
const edgeAngle = config.layoutAngleDeg != null
  ? (config.layoutAngleDeg * Math.PI) / 180
  : findLongestEdge(ringsMeters[0]).angle;
const rotationAngle = -edgeAngle;
```

### 4. `src/widgets/map/ui/Map.tsx`
- `layoutAngleDeg = useEstimateStore(s => s.layoutAngleDeg)` 구독
- `panelConfig`에 포함해서 `MapControl`로 전달
- `layoutAngleDeg` 변경 시 `drawingManager.calculatePanels` 재호출 useEffect 추가

### 5. `src/features/estimate/ui/Step2DrawPolygon.tsx`
- 슬라이더 컴포넌트 추가 (range input, 0~180)
- `store.totalPanels` 구독 → 패널 수 + kW 표시
- `onPointerUp` → `setLayoutAngleDeg(value)`

## kW 계산

기존 `calculateTotalCapacity(panelCount)` 함수 재사용
(`PANEL_CAPACITY_WATT = 715W` 기준)

## 미변경 파일

- `setupDrawingManager.ts` — PanelConfig를 그대로 전달하므로 수정 불필요
- `usePanelLayout.ts` — 동일
- `useDrawingManager.ts` — panelConfig 변경 시 재초기화 대신 `updatePanelConfig` 사용
