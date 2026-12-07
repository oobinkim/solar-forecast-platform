#!/usr/bin/env python3
"""Next.js 직접 호출 진입점.

사용법:
    echo '{"action": "eflh_analyze", "data": {...}}' | python runner.py

stdin:  JSON { action: str, data: dict }
stdout: JSON { success: true, data: dict } | { success: false, error: str }
"""

from __future__ import annotations

import json
import sys
import traceback
from contextlib import redirect_stdout
from pathlib import Path
from typing import Any, Dict

# engine 루트를 sys.path에 추가해 순수 Python 모듈을 직접 import
ENGINE_ROOT = Path(__file__).parent
sys.path.insert(0, str(ENGINE_ROOT))

EXPORTS_DIR = ENGINE_ROOT / "proposal_exports"
TEMPLATES_DIR = ENGINE_ROOT / "proposal_templates"
RPS_TEMPLATE = TEMPLATES_DIR / "[양식]에너지리스사업 제안서.pptx"

# 한국 월별 평균 EFLH (h/day) — 지역 보정 없는 전국 평균
MONTHLY_EFLH_KR = [3.0, 3.4, 3.8, 4.0, 4.1, 3.8, 3.2, 3.5, 3.7, 3.7, 3.2, 2.8]
DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]


# ────────────────────────────────────────────
# action handlers
# ────────────────────────────────────────────


def handle_eflh_analyze(data: Dict[str, Any]) -> Dict[str, Any]:
    """위·경도 기반 단일 사이트 EFLH 분석 (NASA POWER API)."""
    from apps.solar.services import SolarAnalysisService

    lat = float(data["latitude"])
    lon = float(data["longitude"])
    capacity = float(data["capacity"])

    result = SolarAnalysisService.analyze(
        sites_data=[
            {
                "site_id": "1",
                "name": "분석 사이트",
                "lat": lat,
                "lon": lon,
                "capacity_kw": capacity,
            }
        ]
    )

    if not result.get("success"):
        raise ValueError(result.get("message", "EFLH 분석 실패"))

    sites = result.get("sites", [])
    site = sites[0] if sites else {}

    monthly_generation = [
        {"month": m["month"], "generation": round(m["total_kwh"], 1)}
        for m in site.get("monthly_data", [])
    ]

    return {
        "eflh": round(site.get("annual_eflh", 0), 1),
        "monthlyGeneration": monthly_generation,
        "location": {"latitude": lat, "longitude": lon, "address": ""},
    }


def handle_solar_estimate(data: Dict[str, Any]) -> Dict[str, Any]:
    """설치 면적 기반 발전량·재무 추정."""
    from apps.solar.estimate_services import calculate_solar_estimate

    roof_area = float(data.get("roof_area", 100))
    result = calculate_solar_estimate(total_area_m2=roof_area, calculation_year=1)

    capacity_kw = result.total_capacity_kw
    annual_gen = result.adjusted_annual_generation_kwh
    monthly_gen = annual_gen / 12
    electricity_rate = 190  # 원/kWh
    monthly_savings = monthly_gen * electricity_rate
    installation_cost = capacity_kw * 1_500_000
    annual_savings = monthly_savings * 12
    payback_years = installation_cost / annual_savings if annual_savings > 0 else 25
    co2_reduction = annual_gen * 0.000456  # tCO2/year

    return {
        "recommended_capacity": round(capacity_kw, 2),
        "estimated_monthly_generation": round(monthly_gen, 1),
        "monthly_savings": round(monthly_savings),
        "installation_cost": round(installation_cost),
        "payback_period": round(payback_years, 1),
        "annual_irr": 5.5,
        "co2_reduction": round(co2_reduction, 2),
    }


def handle_solar_calculate_generation(data: Dict[str, Any]) -> Dict[str, Any]:
    """설비 용량 기반 월별·연간 발전량 계산 (한국 평균 EFLH 기준)."""
    capacity = float(data.get("capacity", 10))

    monthly_generation = [
        {
            "month": i + 1,
            "generation": round(capacity * MONTHLY_EFLH_KR[i] * DAYS_IN_MONTH[i], 1),
        }
        for i in range(12)
    ]

    annual_kwh = sum(m["generation"] for m in monthly_generation)
    annual_mwh = annual_kwh / 1000
    eflh = round(annual_kwh / capacity) if capacity > 0 else 0

    return {
        "annualGeneration": round(annual_mwh, 2),
        "monthlyGeneration": monthly_generation,
        "eflh": eflh,
        "performanceRatio": 85,
    }


def handle_rps_estimate(data: Dict[str, Any]) -> Dict[str, Any]:
    """RPS 재무 추정 (SMP + REC 기반)."""
    capacity = float(data.get("capacity", 100))
    contract_period = int(data.get("contract_period", 15))
    smp = float(data.get("expected_smp") or 90)  # 원/kWh

    eflh = 1300  # 한국 연평균 EFLH
    annual_gen_kwh = capacity * eflh
    rec_weight = 1.0
    rec_price = 40_000  # 원/MWh
    annual_revenue = annual_gen_kwh * smp + (annual_gen_kwh / 1000) * rec_price * rec_weight
    total_investment = capacity * 1_200_000  # 원/kW

    discount_rate = 0.05
    npv = (
        sum(annual_revenue / ((1 + discount_rate) ** t) for t in range(1, contract_period + 1))
        - total_investment
    )

    # 이진 탐색으로 IRR 계산
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        pv = sum(annual_revenue / ((1 + mid) ** t) for t in range(1, contract_period + 1))
        if pv > total_investment:
            lo = mid
        else:
            hi = mid
    irr = round((lo + hi) / 2 * 100, 2)

    return {
        "annual_revenue": round(annual_revenue),
        "rec_weight": rec_weight,
        "rec_price": rec_price,
        "total_investment": round(total_investment),
        "npv": round(npv),
        "irr": irr,
    }


def handle_rps_estimate_sync(data: Dict[str, Any]) -> Dict[str, Any]:
    """RPS 재무 추정 + 제안서 ID 즉시 반환."""
    import time

    result = handle_rps_estimate(data)
    proposal_id = f"RPS{int(time.time())}"
    return {
        **result,
        "proposal_id": proposal_id,
        "download_url": f"/api/proposals/download/{proposal_id}.pptx",
    }


def handle_layout_estimate(data: Dict[str, Any]) -> Dict[str, Any]:
    """지붕 치수 기반 가배치 용량 추정."""
    from apps.solar.layout_estimator import ORIENTATION_AZIMUTH_MAP, LayoutEstimator

    roof = data.get("roof_dimensions", {})
    width = float(roof.get("width", 10))
    length = float(roof.get("length", 10))
    area_m2 = width * length

    orientation = data.get("panel_orientation", "south")
    azimuth = ORIENTATION_AZIMUTH_MAP.get(orientation, 180.0)

    estimator = LayoutEstimator(
        module_power_w=750.0,
        setback_m=1.0,
        row_spacing_factor=1.4,
        coverage_ratio=0.90,
    )
    result = estimator.estimate(area_m2, azimuth)
    return result.to_dict()


def handle_lease_comparison(data: Dict[str, Any]) -> Dict[str, Any]:
    """리스 vs 한전 요금 비교 분석."""
    from apps.solar.lease_comparison_service import LeaseComparisonService

    service = LeaseComparisonService()
    return service.calculate_lease_comparison(
        generation_capacity_kw=float(data.get("generation_capacity_kw", 0)),
        annual_generation_kwh=float(data.get("annual_generation_kwh", 0)),
        electricity_rate=data.get("electricity_rate"),
        generation_efficiency=data.get("generation_efficiency"),
        lease_rate=data.get("lease_rate"),
        panel_efficiency=data.get("panel_efficiency"),
        degradation_rate=data.get("degradation_rate"),
        calculation_year=data.get("calculation_year"),
        panel_count=data.get("panel_count"),
    )


def handle_proposal_rps_generate(data: Dict[str, Any]) -> Dict[str, Any]:
    """RPS PPT 제안서 생성."""
    from apps.proposal.core.dto import ImageFile, RpsProposalRequestDTO
    from apps.proposal.core.ppt_renderer import PptRenderer
    from apps.proposal.core.rps_service import RpsProposalService

    capacity_kw = float(data.get("capacity_kw", data.get("capacity", 100)))
    panel_count = int(capacity_kw / 0.715)

    images: dict = {}
    image_path = data.get("image_path")
    if image_path:
        p = Path(image_path)
        if p.exists():
            images = {"layout": ImageFile(name=p.name, content=p.read_bytes())}

    request_dto = RpsProposalRequestDTO(
        name=data.get("name", data.get("address", "태양광 설치 제안")),
        address=data.get("address", ""),
        capacity_kw=capacity_kw,
        panel_count=panel_count,
        images=images,
    )

    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

    renderer = PptRenderer()
    service = RpsProposalService(renderer)
    _, output_path = service.generate_proposal(
        request=request_dto,
        template_path=RPS_TEMPLATE,
        export_dir=EXPORTS_DIR,
    )

    return {
        "file_path": str(output_path),
        "proposal_id": output_path.stem,
    }


def handle_proposal_generate(data: Dict[str, Any]) -> Dict[str, Any]:
    """일반 PPT 제안서 생성."""
    from apps.proposal.core.dto import EfficiencyConfig, ImageFile, ProposalRequestDTO, UsageFile
    from apps.proposal.core.ppt_renderer import PptRenderer
    from apps.proposal.core.services import ProposalService
    from apps.proposal.core.tariff_calculator import TariffCalculator

    template_candidates = [
        p for p in TEMPLATES_DIR.glob("*.pptx")
        if "RPS" not in p.name.upper() and not p.name.startswith("~")
    ]
    if not template_candidates:
        raise FileNotFoundError(f"PPT 템플릿을 찾을 수 없습니다: {TEMPLATES_DIR}")

    usage_file_payload = data.get("usage_file") or {}
    usage_name = usage_file_payload.get("name")
    usage_content = usage_file_payload.get("content")
    if not usage_name or usage_content is None:
        raise ValueError("usage_file이 필요합니다.")

    usage_file = UsageFile(
        name=str(usage_name),
        content=bytes(usage_content),
    )

    images: dict = {}
    images_payload = data.get("images") or {}
    for key, info in images_payload.items():
        if not info:
            continue
        name = info.get("name")
        content = info.get("content")
        if not name or content is None:
            continue
        images[key] = ImageFile(name=str(name), content=bytes(content))

    request_dto = ProposalRequestDTO(
        name=data["name"],
        address=data["address"],
        capacity_kw=float(data["capacity_kw"]),
        power_supply_rate=float(data.get("power_supply_rate", 149)),
        usage_file=usage_file,
        rates=data.get("rates") or {},
        images=images,
        efficiency=EfficiencyConfig(**(data.get("efficiency") or {})),
        re100_rate=float(data.get("re100_rate", 71.10)),
        carbon_offset_rate=float(data.get("carbon_offset_rate", 3.99)),
    )

    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

    tariff = TariffCalculator(rates=data.get("rates"))
    renderer = PptRenderer(tariff)
    service = ProposalService(
        tariff=tariff,
        renderer=renderer,
    )
    summary, output_path = service.generate_proposal(
        request=request_dto,
        template_path=template_candidates[0],
        export_dir=EXPORTS_DIR,
    )

    return {
        "file_path": str(output_path),
        "proposal_id": output_path.stem,
        "ppt_filename": summary.ppt_filename,
    }


# ────────────────────────────────────────────
# 라우팅 테이블
# ────────────────────────────────────────────

HANDLERS = {
    "eflh_analyze": handle_eflh_analyze,
    "solar_estimate": handle_solar_estimate,
    "solar_calculate_generation": handle_solar_calculate_generation,
    "rps_estimate": handle_rps_estimate,
    "rps_estimate_sync": handle_rps_estimate_sync,
    "layout_estimate": handle_layout_estimate,
    "lease_comparison": handle_lease_comparison,
    "proposal_generate": handle_proposal_generate,
    "proposal_rps_generate": handle_proposal_rps_generate,
}


def main() -> None:
    payload = json.loads(sys.stdin.read())
    action: str = payload.get("action", "")
    data: Dict[str, Any] = payload.get("data", {})

    handler = HANDLERS.get(action)
    if handler is None:
        output: Dict[str, Any] = {"success": False, "error": f"Unknown action: {action}"}
    else:
        try:
            # Downstream code may use print() for diagnostics. Keep stdout reserved
            # for the final JSON envelope so the Node caller can parse it reliably.
            with redirect_stdout(sys.stderr):
                result = handler(data)
            output = {"success": True, "data": result}
        except Exception as e:
            output = {"success": False, "error": str(e), "traceback": traceback.format_exc()}

    print(json.dumps(output, ensure_ascii=False))


if __name__ == "__main__":
    main()
