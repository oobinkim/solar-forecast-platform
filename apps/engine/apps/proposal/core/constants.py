# 제안서 계산에 사용되는 정적 설정 값 및 열거형 정의.

from enum import Enum
from typing import Dict


class LoadType(str, Enum):
    """부하 유형 열거형 (템플릿/계산 로직에서 공통 사용)."""

    BASE = "경부하"    # 경부하(저부하) 시간대
    MIDDLE = "중간부하"  # 중간 부하 시간대
    PEAK = "최대부하"   # 최대 부하 시간대


class Season(str, Enum):
    """계절 열거형 (간절기/하절기/동절기)."""

    SHOULDER = "간절기"  # 봄·가을
    SUMMER = "하절기"    # 여름
    WINTER = "동절기"    # 겨울

# 시간대별 발전 비율 (1시~24시)
# 각 시간대의 태양광 발전량 비율을 나타냄
GENERATION_RATIO = {
    1: 0.0,
    2: 0.0,
    3: 0.0,
    4: 0.0,
    5: 0.0,
    6: 0.000896,
    7: 0.008359,
    8: 0.026692,
    9: 0.059466,
    10: 0.093925,
    11: 0.121382,
    12: 0.139483,
    13: 0.142039,
    14: 0.1343507,
    15: 0.114328,
    16: 0.083741,
    17: 0.048886,
    18: 0.020327,
    19: 0.005713,
    20: 0.000411,
    21: 0.0,
    22: 0.0,
    23: 0.0,
    24: 0.0,
}

# 기본 전력 요금 데이터 (원/kWh)
# 부하 유형별, 계절별 전력 단가
DEFAULT_RATE_DATA = {
    LoadType.BASE: {
        Season.SHOULDER: 110.9,
        Season.SUMMER: 110.9,
        Season.WINTER: 117.9,
    },
    LoadType.MIDDLE: {
        Season.SHOULDER: 163.8,
        Season.SUMMER: 133.4,
        Season.WINTER: 164.0,
    },
    LoadType.PEAK: {
        Season.SHOULDER: 245.9,
        Season.SUMMER: 164.1,
        Season.WINTER: 221.5,
    },
}


def convert_rate_input(data: Dict[str, Dict[str, float]]) -> Dict[LoadType, Dict[Season, float]]:
    """사용자 입력으로 들어온 요금 정보를 열거형 기반 구조로 변환.

    Args:
        data: {부하 유형 문자열: {계절 문자열: 요금}} 형식의 딕셔너리

    Returns:
        {LoadType: {Season: 요금}} 형식의 딕셔너리

    Raises:
        ValueError: 지원하지 않는 부하 유형 또는 계절 문자열이 포함된 경우
    """

    converted: Dict[LoadType, Dict[Season, float]] = {}
    for load_type_key, seasons in data.items():
        try:
            load_type = LoadType(load_type_key)
        except ValueError as exc:
            raise ValueError(f"알 수 없는 부하 유형: {load_type_key}") from exc

        converted.setdefault(load_type, {})
        for season_key, value in seasons.items():
            try:
                season = Season(season_key)
            except ValueError as exc:
                raise ValueError(f"알 수 없는 계절 유형: {season_key}") from exc
            converted[load_type][season] = float(value)
    return converted

# PPT 템플릿에 치환되는 플레이스홀더 목록
# 키는 코드에서 사용할 식별자 (영문), 값은 PPT 템플릿의 실제 플레이스홀더 문자열
# - NAME           : 고객명 텍스트 박스
# - ADDRESS        : 설치 주소 텍스트 박스 (템플릿 오타로 'adress' 유지)
# - TOTAL_WATT     : 설비 용량 (kW)
# - TOTAL_GEN      : 1년차 총 발전량 (kWh)
# - ALL_GEN        : 연간 총 사용량 (kWh)
# - YEAR_BILL      : 연간 전기요금 (원)
# - EVR_BILL       : 평균 전기요금 단가 (원/kWh)
# - EVER_BILL_CHARGE : 평균단가 + 18원 (에버빌 요금 단가)
# - SAVING_RATE    : 20년 누적 절감액 (억 원)
# - SALEING_RATE   : 20년 누적 잉여전력 판매 수익 (억 원)
# - TOTAL_RATE     : 20년 누적 총 편익 (억 원)
# - SUPLY_BILL     : 전력 공급 단가 (원/kWh)
# - SUPLY_DI_EVR   : 에버빌 대비 공급단가 차액 (원/kWh)
# - SALE_PER       : 1년차 잉여 비율 (%)
# - SLAE_PER       : 템플릿 오타 대응용 플레이스홀더 (SALE_PER과 동일 값 사용)
# - CHART1_RATE    : 1년차 발전량/사용량 비율 표시 (타이틀 텍스트)
# - CART1_RATE     : 템플릿 오타 대응용 (CHART1_RATE과 동일 값 사용)
# - CHART2_RATE    : 온실가스 감축 비율 (타이틀 텍스트)
# - CART2_RATE     : 템플릿 오타 대응용 (CHART2_RATE과 동일 값 사용)
TEMPLATE_PLACEHOLDERS = {
    "NAME": "{name}",
    "ADDRESS": "{adress}",
    "TOTAL_WATT": "{total_watt}",
    "TOTAL_GEN": "{total_gen}",
    "ALL_GEN": "{all_gen}",
    "YEAR_BILL": "{year_bill}",
    "EVR_BILL": "{evr_bill}",
    "EVER_BILL_CHARGE": "{ever_bill_charge}",
    "SAVING_RATE": "{saving_rate}",
    "SALEING_RATE": "{saleing_rate}",
    "TOTAL_RATE": "{total_rate}",
    "SUPLY_BILL": "{suply_bill}",
    "SUPLY_DI_EVR": "{suply_di_evr}",
    "SALE_PER": "{sale_per}",
    # 템플릿 오타 대응
    "SLAE_PER": "{slae_per}",
    "CHART1_RATE": "{chart1_rate}",
    "CART1_RATE": "{cart1_rate}",
    "CHART2_RATE": "{chart2_rate}",
    "CART2_RATE": "{cart2_rate}",
    # 기대효과 20년 합계 플레이스홀더 추가
    "CARBON_TOTAL": "{carbon_total}",
    "RE100_TOTAL": "{re100_total}",
    "CARBON_RE100_TOTAL": "{carbon_re100_total}",
    "TOTAL_BENEFIT_20Y": "{total_benefit_20y}",
}

# RPS 제안서 PPT 템플릿 플레이스홀더
# {name}: 고객명, {adress}: 설치 주소(오타 유지), {total_watt}: 설비 용량(kW)
RPS_TEMPLATE_PLACEHOLDERS = {
    "NAME": "{name}",
    "ADDRESS": "{adress}",
    "TOTAL_WATT": "{total_watt}",
    "PANEL_COUNT": "{panel_count}",
}

# 요약 페이로드 키 상수 (ProposalSummaryDTO 및 API 응답에 사용)
# 각 키는 summary_payload 딕셔너리에 사용되는 문자열을 모아놓은 것
# - TOTAL_SAVINGS_20Y         : 20년 누적 전기요금 절감액 (원)
# - TOTAL_SURPLUS_REVENUE_20Y : 20년 누적 잉여전력 판매 수익 (원)
# - TOTAL_BENEFIT_20Y         : 20년 누적 총 편익 (원)
# - AVERAGE_RATE              : 평균 전기요금 단가 (원/kWh)
# - TOTAL_USAGE               : 연간 총 사용량 (kWh)
# - SALE_PER                  : 1년차 잉여 비율 (%)
SUMMARY_PAYLOAD_KEYS = {
    "TOTAL_SAVINGS_20Y": "total_savings_20years",
    "TOTAL_SURPLUS_REVENUE_20Y": "total_surplus_revenue_20years",
    "TOTAL_BENEFIT_20Y": "total_benefit_20years",
    "AVERAGE_RATE": "average_rate",
    "TOTAL_USAGE": "total_usage",
    "SALE_PER": "sale_per",
}
