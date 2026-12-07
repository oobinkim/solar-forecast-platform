from SolarAnalysisEngine import SolarAnalysisEngine
from dataclass import SiteInfo
import json

# 테스트 사이트 (서울)
site = SiteInfo(
    site_id='test-001',
    name='서울 테스트',
    lat=37.5665,
    lon=126.9780,
    capacity_kw=100
)

print("=== Solar Analysis Engine 테스트 ===\n")

# 엔진 생성 (최근 1년만 테스트용)
engine = SolarAnalysisEngine(
    pr_scenario='typical',
    threshold=3.5,
    start_date='2024-01-01',
    end_date='2024-12-31'
)

print(f"분석 기간: {engine.config.period_str}")
print(f"PR: {engine.config.pr}")
print(f"Threshold: {engine.config.threshold} h/day\n")

print("NASA POWER API 호출 중...")
result = engine.analyze_single(site)

print("\n=== 결과 ===")
print(f"성공: {result.success}")
print(f"메시지: {result.message}")
print(f"평균 EFLH: {result.expected_avg_eflh} h/day")
print(f"연간 EFLH: {result.expected_annual_eflh} h/year")
print(f"일일 발전량: {result.total_daily_generation_kwh} kWh")
print(f"연간 발전량: {result.total_annual_generation_mwh} MWh")
print(f"기준 달성률: {result.threshold_achievement_rate}%")

print("\n=== JSON 출력 ===")
print(json.dumps(result.to_dict(), indent=2, ensure_ascii=False))
