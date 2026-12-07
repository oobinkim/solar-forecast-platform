import type {
  RpsEstimateInput,
  RpsEstimateResult,
  RpsBreakdownItem,
} from "../model";
import { PANEL_TYPES } from "../model";

// ── 상수 (사업기획팀 원도급 견적서 기준) ──

const PANEL_UNIT_PRICE = 165600;

const BASE_UNIT_PRICE_NORMAL = 850000;
const BASE_UNIT_PRICE_UNDER100 = 90000;
const THRESHOLD_100KW = 100;

const STRUCTURE_PER_KW = 140000;
const INSTALL_PER_KW = 100000;

const DEFAULT_ELECTRIC_WORK_PER_KW = 150000;
const CABLE_PER_METER = 100000;
const FULL_EQUIPMENT_COST = 1600000;
const CABLE_THRESHOLD_M = 10;

const SITE_MGMT_FIXED = 100000;
const DEFAULT_PERMIT_COST = 300000;

const SAFETY_COST_UNDER300 = 3500000;
const SAFETY_COST_OVER300 = 5000000;

const DRONE_BASIC = 1000000;
const DRONE_MW = 2000000;
const THRESHOLD_1MW = 1000;

const FEE_THRESHOLD = 500000000;
const FEE_RATE_UNDER_5B = 0.0207;
const FEE_RATE_OVER_5B = 0.0159;
const FEE_FIXED_OVER_5B = 2450000;

/**
 * RPS 견적 산출 — 순수 함수
 * 모든 금액은 정수(원) 단위, Math.round 반올림
 */
export function calculateRpsEstimate(
  input: RpsEstimateInput
): RpsEstimateResult {
  const debug: Record<string, number | string | boolean> = {};
  const breakdown: RpsBreakdownItem[] = [];

  const totalKw = input.totalKw;
  const panelCount = input.panelCount;
  const miAn = input.miAn ?? totalKw;
  const cableLengthM = input.cableLengthM ?? 0;
  const segmentMarkupPerKw = input.segmentMarkupPerKw ?? 0;
  const electricWorkPerKw =
    input.electricWorkPerKw ?? DEFAULT_ELECTRIC_WORK_PER_KW;
  const permitCost = input.permitCost ?? DEFAULT_PERMIT_COST;

  debug.totalKw = totalKw;
  debug.panelCount = panelCount;
  debug.miAn = miAn;

  // ── A. 트리나 고정 모듈(패널) ──
  const panelCost = Math.round(PANEL_UNIT_PRICE * panelCount);
  breakdown.push({
    code: "PANEL",
    name: "트리나 고정 모듈",
    unitPrice: PANEL_UNIT_PRICE,
    quantity: panelCount,
    amount: panelCost,
    notes: "패널 1장당 165,600원",
  });

  // ── B. 기본단가(용량 기반) ──
  let baseUnitPricePerKw: number;
  let baseNotes: string;

  if (totalKw < THRESHOLD_100KW) {
    baseUnitPricePerKw = BASE_UNIT_PRICE_UNDER100;
    baseNotes = "100kW 미만: 90,000원/kW";
  } else {
    // 100kW 이상: 패널 종류별 단가 적용
    // const panelKey = `${input.panelManufacturer}_${input.panelCapacity}_${input.panelGrade}`;
    const panel = PANEL_TYPES.find(
      p =>
        p.manufacturer === input.panelManufacturer &&
        p.capacity === input.panelCapacity &&
        p.grade === input.panelGrade
    );

    if (panel) {
      baseUnitPricePerKw = panel.unitPricePerKw;
      baseNotes = `${panel.displayName} (1MW 기준): ${panel.unitPricePerKw}원/kW`;
    } else {
      baseUnitPricePerKw = BASE_UNIT_PRICE_NORMAL;
      baseNotes = "100kW 이상: 850,000원/kW";
    }
  }

  const baseCost = Math.round(totalKw * baseUnitPricePerKw);
  breakdown.push({
    code: "BASE",
    name: "기본단가",
    unitPrice: baseUnitPricePerKw,
    quantity: totalKw,
    amount: baseCost,
    notes: baseNotes,
  });

  // ── C. 구간 인상(용량 기반 가산) ──
  const inSeg1 = totalKw >= 500 && totalKw <= 600;
  const inSeg2 = totalKw >= 1000 && totalKw <= 1100;
  let segmentMarkupCost = 0;
  let segmentNotes = "해당 구간 없음";

  if ((inSeg1 || inSeg2) && segmentMarkupPerKw > 0) {
    segmentMarkupCost = Math.round(totalKw * segmentMarkupPerKw);
    segmentNotes = `구간 ${inSeg1 ? "500~600kW" : "1000~1100kW"}: kW당 +${segmentMarkupPerKw}원`;
  }
  breakdown.push({
    code: "SEGMENT_MARKUP",
    name: "구간 인상",
    unitPrice: segmentMarkupPerKw,
    quantity: totalKw,
    amount: segmentMarkupCost,
    notes: segmentNotes,
  });

  // ── D. 구조물 제작 ──
  const structureCost = Math.round(totalKw * STRUCTURE_PER_KW);
  breakdown.push({
    code: "STRUCTURE",
    name: "구조물 제작",
    unitPrice: STRUCTURE_PER_KW,
    quantity: totalKw,
    amount: structureCost,
    notes: "1kW당 140,000원",
  });

  // ── E. 설치 ──
  const installCost = Math.round(totalKw * INSTALL_PER_KW);
  breakdown.push({
    code: "INSTALL",
    name: "설치",
    unitPrice: INSTALL_PER_KW,
    quantity: totalKw,
    amount: installCost,
    notes: "1kW당 100,000원",
  });

  // ── F. 전기 공사 ──
  const electricWorkCost = Math.round(totalKw * electricWorkPerKw);
  breakdown.push({
    code: "ELECTRIC_WORK",
    name: "전기 공사",
    unitPrice: electricWorkPerKw,
    quantity: totalKw,
    amount: electricWorkCost,
    notes: `1kW당 ${electricWorkPerKw}원`,
  });

  // 케이블
  const cableCost =
    cableLengthM > 0 ? Math.round(cableLengthM * CABLE_PER_METER) : 0;
  breakdown.push({
    code: "CABLE",
    name: "케이블",
    unitPrice: CABLE_PER_METER,
    quantity: cableLengthM,
    amount: cableCost,
    notes: "1m당 100,000원",
  });

  // 전장치
  const fullEquipmentCost =
    cableLengthM >= CABLE_THRESHOLD_M ? FULL_EQUIPMENT_COST : 0;
  breakdown.push({
    code: "FULL_EQUIPMENT",
    name: "전장치",
    unitPrice: FULL_EQUIPMENT_COST,
    quantity: cableLengthM >= CABLE_THRESHOLD_M ? 1 : 0,
    amount: fullEquipmentCost,
    notes: "케이블 10m 이상 시 필수: 1,600,000원",
  });

  // ── G. 현장관리비 ──
  let siteMgmtDays: number;
  if (miAn < 300) {
    siteMgmtDays = 10;
  } else if (miAn < 700) {
    siteMgmtDays = 20;
  } else {
    siteMgmtDays = 30;
  }
  breakdown.push({
    code: "SITE_MGMT",
    name: "현장관리비",
    unitPrice: SITE_MGMT_FIXED,
    quantity: 1,
    amount: SITE_MGMT_FIXED,
    notes: `고정 100,000원 (참고 일수: ${siteMgmtDays}일, 미안기준: ${miAn})`,
  });

  // ── H. 대관업무 비용 ──
  breakdown.push({
    code: "PERMIT",
    name: "대관업무 비용",
    unitPrice: permitCost,
    quantity: 1,
    amount: permitCost,
    notes: "관리자 설정 가능 (기본 300,000원)",
  });

  // ── I. 정밀 안전진단 ──
  const safetyCost = miAn < 300 ? SAFETY_COST_UNDER300 : SAFETY_COST_OVER300;
  breakdown.push({
    code: "SAFETY_INSPECTION",
    name: "정밀 안전진단",
    unitPrice: safetyCost,
    quantity: 1,
    amount: safetyCost,
    notes: miAn < 300 ? "300 미만: 3,500,000원" : "300 이상: 5,000,000원",
  });

  // ── J. 드론 ──
  let droneCost: number;
  let droneNotes: string;
  if (input.droneMode === "BASIC") {
    droneCost = DRONE_BASIC;
    droneNotes = "기본 모드: 1,000,000원";
  } else if (input.droneMode === "MW") {
    droneCost = DRONE_MW;
    droneNotes = "MW 모드: 2,000,000원";
  } else {
    droneCost = totalKw >= THRESHOLD_1MW ? DRONE_MW : DRONE_BASIC;
    droneNotes =
      totalKw >= THRESHOLD_1MW
        ? "자동(1MW 이상): 2,000,000원"
        : "자동(1MW 미만): 1,000,000원";
  }
  breakdown.push({
    code: "DRONE",
    name: "드론",
    unitPrice: droneCost,
    quantity: 1,
    amount: droneCost,
    notes: droneNotes + " (관리자 설정 가능)",
  });

  // ── 재료비 / 노무비 분류 ──
  const materialCost =
    panelCost + structureCost + cableCost + fullEquipmentCost;
  const laborCost = baseCost + installCost + electricWorkCost + SITE_MGMT_FIXED;

  debug.materialCost = materialCost;
  debug.laborCost = laborCost;

  // ── K. 보험/수수료 ──
  const subtotalBeforeFee = breakdown.reduce(
    (sum, item) => sum + item.amount,
    0
  );
  const projectAmount = input.projectAmount ?? subtotalBeforeFee;

  let feeCost: number;
  let feeNotes: string;
  if (projectAmount < FEE_THRESHOLD) {
    feeCost = Math.round(projectAmount * FEE_RATE_UNDER_5B);
    feeNotes = `5억 미만: ${projectAmount} * 2.07% = ${feeCost}`;
  } else {
    feeCost = Math.round(
      (materialCost + laborCost) * FEE_RATE_OVER_5B + FEE_FIXED_OVER_5B
    );
    feeNotes = `5억 이상: (재료비+노무비) * 1.59% + 2,450,000 = ${feeCost}`;
  }
  breakdown.push({
    code: "FEE",
    name: "보험/수수료",
    unitPrice: 0,
    quantity: 1,
    amount: feeCost,
    notes: feeNotes,
  });

  // ── 총합 ──
  const totalCost = breakdown.reduce((sum, item) => sum + item.amount, 0);

  debug.feeCost = feeCost;
  debug.totalCost = totalCost;
  debug.projectAmountUsed = projectAmount;

  return {
    projectId: input.projectId,
    calculatedAt: new Date().toISOString(),
    totalKw,
    panelCount,
    inputs: {
      miAn,
      cableLengthM,
      segmentMarkupPerKw,
      projectAmount,
      electricWorkPerKw,
      permitCost,
      droneMode: input.droneMode,
    },
    breakdown,
    materialCost,
    laborCost,
    feeCost,
    totalCost,
    siteMgmtDays,
    debugValues: debug,
  };
}
