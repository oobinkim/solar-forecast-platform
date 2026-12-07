# 용량 산정 수치 조정 기능 설계

**날짜:** 2026-02-25
**상태:** 승인됨

## 배경

현재 패널 배치 알고리즘은 면적 기반으로 계산하여 실제보다 높게 산정되는 경향이 있다. 실제 현장 여건(이격거리, 장애물, 유지보수 접근로 등)을 반영해 용량을 보정하는 설정 기능이 필요하다.

## 요구사항

1. **행 간격 (rowGap)**: 패널 행 사이 간격. 0.5m~2.0m, 0.1m 단위 슬라이더
2. **경계 이격거리 (boundarySetback)**: 폴리곤 경계선에서 패널까지 최소 거리. 0~1.0m, 0.05m 단위
3. **모듈 크기 마진 (modulePadding)**: 배치 격자 간격에 추가되는 여유 공간. 0~50mm, 5mm 단위
4. **유지보수 통로 (maintenanceRowInterval)**: N행마다 1행 비움. 없음/3/4/5/6/8 선택
5. **배치 효율률 (efficiencyRate)**: 최종 패널 수·용량에 곱하는 보정 계수. 60~100%, 1% 단위

## 아키텍처 (방안 B)

### 데이터 모델

#### Store (`useEstimateStore`)

```typescript
interface PanelLayoutSettings {
  rowGapMm: number;               // 기본 1200 (1.2m)
  boundarySetbackM: number;       // 기본 0.15m
  modulePaddingMm: number;        // 기본 0mm
  maintenanceRowInterval: number; // 기본 0 (없음)
  efficiencyRate: number;         // 기본 100 (%)
}
```

액션: `setPanelLayoutSettings(partial: Partial<PanelLayoutSettings>)` — 부분 업데이트 가능한 단일 setter.

#### PanelConfig 타입 확장 (`type.d.ts`)

```typescript
interface PanelConfig {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly layoutAngleDeg?: number;
  readonly boundarySetbackM?: number;       // 추가
  readonly modulePaddingMm?: number;        // 추가
  readonly maintenanceRowInterval?: number; // 추가
}
```

`efficiencyRate`는 알고리즘에 영향을 주지 않는 표시 전용 값이므로 PanelConfig에 포함하지 않는다.

### 알고리즘 변경 (`calculatePanelLayoutForPolygon`)

#### 1. boundarySetbackM — 경계 이격거리

하드코딩된 `SAFETY_MARGIN = 0.15`를 config 값으로 대체:

```typescript
const boundarySetback = config.boundarySetbackM ?? 0.15;
// minXAllowed = segStartX + halfW + boundarySetback
// maxXAllowed = segEndX - halfW - boundarySetback
```

#### 2. modulePaddingMm — 모듈 크기 마진

패널 배치 격자 피치에 패딩 추가 (패널 자체 크기는 유지):

```typescript
const paddingM = (config.modulePaddingMm ?? 0) / 1000;
const panelPitchX = panelWidthM + gapM + paddingM;
const panelPitchY = panelHeightM + rowGapM + paddingM;
```

#### 3. maintenanceRowInterval — 유지보수 통로

row 루프에서 N행마다 1행 skip:

```typescript
const interval = config.maintenanceRowInterval ?? 0;
for (let row = 0; row < maxRows; row++) {
  if (interval > 0 && (row + 1) % interval === 0) continue;
  // ... 기존 패널 배치 로직
}
```

예: `interval=5` → row index 4, 9, 14, … 건너뜀.

### 데이터 흐름

```
useEstimateStore.panelLayoutSettings
  │
  ├── efficiencyRate ──────────────→ Step2DrawPolygon (표시 전용)
  │                                  displayPanels = floor(totalPanels × rate/100)
  │
  └── rowGapMm, boundarySetbackM,
      modulePaddingMm,
      maintenanceRowInterval ──→ Map.tsx
                                  │  useMemo로 panelConfig 조립
                                  ↓
                                MapControl (panelConfig prop)
                                  │  panelConfig 변경 시 updatePanelConfig(newConfig) 호출
                                  ↓
                                setupDrawingManager.calculatePanelsForAllShapes
                                  │  per-shape shapeConfig에 주입
                                  ↓
                                calculatePanelLayoutForPolygon
```

#### Map.tsx panelConfig 조립

```typescript
const panelLayoutSettings = useEstimateStore(state => state.panelLayoutSettings);

const panelConfig = useMemo(() => ({
  widthMm: 1000,
  heightMm: 2000,
  gapMm: 10,
  rowGapMm: panelLayoutSettings.rowGapMm,
  boundarySetbackM: panelLayoutSettings.boundarySetbackM,
  modulePaddingMm: panelLayoutSettings.modulePaddingMm,
  maintenanceRowInterval: panelLayoutSettings.maintenanceRowInterval,
}), [panelLayoutSettings]);
```

#### MapControl panelConfig 변경 감지

DrawingManager 재초기화 방지를 위해 `updatePanelConfig` 패턴 사용:

```typescript
// MapControl.tsx
useEffect(() => {
  if (!enablePanelLayout || !panelConfig) return;
  updatePanelConfig(panelConfig);
}, [panelConfig, enablePanelLayout, updatePanelConfig]);
```

### UI — Step2DrawPolygon 고급 설정 섹션

기존 각도 슬라이더 아래에 접이식 "고급 설정" 섹션 추가.

```
[배치 방향 슬라이더 — 기존]

▸ 고급 설정                    [펼치기/접기]
─────────────────────────────────────
행 간격       [====●====]   1.2m
경계 이격거리  [●========]   0.15m
모듈 마진     [●========]    0mm
유지보수 통로  [드롭다운 ▾]   없음
배치 효율률   [========●]   100%
─────────────────────────────────────

총 84 패널 (효율률 적용)
47.88 kW
```

**슬라이더 동작**:
- `onChange` → 로컬 state (드래그 중 임시값)
- `onPointerUp` → `setPanelLayoutSettings({ key: value })`
- `efficiencyRate`는 store 업데이트만 (패널 재계산 없음, 표시값만 변경)

**표시 용량 계산**:
```typescript
const displayPanels = Math.floor(totalPanels * efficiencyRate / 100);
```

## 변경 파일 목록

1. **`src/features/map/model/type.d.ts`** — PanelConfig에 3개 필드 추가
2. **`src/entities/estimate/model/useEstimateStore.ts`** — `panelLayoutSettings` + `setPanelLayoutSettings` 추가
3. **`src/features/map/lib/panel/calculatePanelLayout.ts`** — 3개 알고리즘 파라미터 적용
4. **`src/widgets/map/ui/Map.tsx`** — `panelLayoutSettings` 구독 + `panelConfig` useMemo 조립 + `MapControl`에 전달
5. **`src/features/map/ui/MapControl.tsx`** — `panelConfig` 변경 시 `updatePanelConfig` 호출 useEffect 추가
6. **`src/features/estimate/ui/Step2DrawPolygon.tsx`** — 접이식 고급 설정 섹션 추가

## UI 상태 다이어그램

```
[기본 상태]
  배치 방향: ℹ️ 구역을 클릭하면 방향을 조절할 수 있어요
  [슬라이더 disabled]
  ▸ 고급 설정

[구역 선택 후]
  배치 방향: 선택된 구역 1  [===] 45°
  [슬라이더 enabled]
  ▸ 고급 설정

[고급 설정 펼침]
  ▾ 고급 설정
    행 간격 / 경계 이격 / 모듈 마진 / 통로 / 효율률
```
