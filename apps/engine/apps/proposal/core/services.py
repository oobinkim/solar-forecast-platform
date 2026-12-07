"""제안서 생성 과정을 조율하는 서비스 계층."""

from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from typing import Callable, Dict, Tuple

import pandas as pd

from .constants import SUMMARY_PAYLOAD_KEYS, TEMPLATE_PLACEHOLDERS
from .dto import ProposalRequestDTO, ProposalSummaryDTO, UsageFile
from .ppt_renderer import PptRenderer
from .tariff_calculator import TariffCalculator
from .usage_loader import aggregate_monthly_hourly_usage, load_usage_data

UsageLoader = Callable[[UsageFile], pd.DataFrame]
UsageAggregator = Callable[[pd.DataFrame], Dict[int, Dict[int, float]]]


class ProposalService:
    """도메인 계산 모듈들을 조합해 단일 요청을 처리하는 파사드."""

    def __init__(
        self,
        tariff: TariffCalculator,
        renderer: PptRenderer,
        usage_loader: UsageLoader = load_usage_data,
        usage_aggregator: UsageAggregator = aggregate_monthly_hourly_usage,
    ):
        """서비스 초기화.
        
        Args:
            tariff: 요금 및 발전량 계산을 담당하는 계산기
            renderer: PPT 템플릿 렌더링을 담당하는 렌더러
            usage_loader: 사용량 파일을 DataFrame으로 로드하는 함수
            usage_aggregator: 일자별 데이터를 월별·시간별로 집계하는 함수
        """
        self.tariff = tariff
        self.renderer = renderer
        self._usage_loader = usage_loader
        self._usage_aggregator = usage_aggregator

    def generate_proposal(
        self,
        request: ProposalRequestDTO,
        template_path: Path,
        export_dir: Path,
    ) -> Tuple[ProposalSummaryDTO, Path]:
        """제안서 생성 전체 파이프라인을 실행하고 결과 요약과 파일 경로를 반환.
        
        사용자 입력 데이터와 사용량 파일을 바탕으로 발전량 및 수익을 계산하고,
        PPT 템플릿에 계산 결과를 채워 최종 제안서를 생성함.
        
        Args:
            request: 고객 정보, 설비 용량, 사용량 파일 등을 담은 요청 DTO
            template_path: 수정할 PPT 템플릿 파일 경로
            export_dir: 생성된 제안서를 저장할 디렉터리 경로
            
        Returns:
            (요약 정보 DTO, 저장된 파일 경로) 튜플
        """

        # 1단계) 사용량 파일을 로드하고 발전량/요금 계산에 필요한 기초 데이터를 준비
        # 업로드된 엑셀 파일에서 일자별 시간대별 사용량 데이터를 읽어옴
        usage_df = self._usage_loader(request.usage_file)
        
        # 설비 용량을 기준으로 시간대별 예상 발전량을 계산
        expected_gen = self.tariff.calculate_expected_generation(request.capacity_kw)
        
        # 사용량 대비 발전량이 초과되는 잉여 전력량을 연간 합계로 계산
        annual_surplus_loss = self.tariff.calculate_surplus_power(usage_df, expected_gen)
        
        # 일자별 데이터를 월별·시간별 사용량 딕셔너리로 집계
        monthly_hourly_usage = self._usage_aggregator(usage_df)
        
        # 집계된 사용량을 바탕으로 연간 전기요금 및 평균 단가를 계산
        cost_result = self.tariff.calculate_annual_electricity_cost(monthly_hourly_usage)
        
        # 에버빌 요금 단가 = 평균 단가 + 18원 (고정 마진)
        base_ever_bill_charge = cost_result["average_rate"] + 18

        # 2단계) 장기 시뮬레이션으로 발전량·수익 데이터를 계산
        # 20년간 연도별 발전량, 절감액, 잉여전력 판매 수익 등을 시뮬레이션
        result_20y = self.tariff.calculate_20year_generation(
            request.capacity_kw,
            annual_surplus_loss,
            base_ever_bill_charge,
            request.power_supply_rate,
            request.efficiency,
        )

        # 3단계) 템플릿 치환에 필요한 텍스트 값을 정리
        # 20년 누적 절감액을 억 단위로 환산
        saving_rate_uk = result_20y["total_savings_20years"] / 100_000_000
        
        # 20년 누적 잉여전력 판매 수익을 억 단위로 환산
        saleing_rate_uk = result_20y["total_surplus_revenue_20years"] / 100_000_000
        
        # 20년 누적 총 편익(절감액 + 판매 수익)을 억 단위로 환산
        total_rate_uk = result_20y["total_benefit_20years"] / 100_000_000
        
        # 에버빌 요금과 공급 단가의 차액 계산
        suply_di_evr = base_ever_bill_charge - request.power_supply_rate

        # 1년차 잉여 전력 비율(%) = (총잉여량 / 총발전량) * 100 (분모가 0이면 0으로 처리)
        first_year_data = result_20y["yearly_data"][0] if result_20y["yearly_data"] else None
        if first_year_data:
            generation_capacity = first_year_data.get("generation_capacity")
            surplus_loss = first_year_data.get("surplus_loss")
        else:
            generation_capacity = None
            surplus_loss = None

        if generation_capacity and surplus_loss:
            sale_per_ratio_decimal = (
                Decimal(str(surplus_loss))
                / Decimal(str(generation_capacity))
                * Decimal("100")
            ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            sale_per_ratio_value = float(sale_per_ratio_decimal)
        else:
            sale_per_ratio_value = 0.0
        
        # PPT 템플릿 내 플레이스홀더를 실제 계산 결과로 치환할 딕셔너리 생성
        ph = TEMPLATE_PLACEHOLDERS
        renewable = float(result_20y["annual_generation"])
        usage = float(cost_result["total_usage"])
        total_for_ratio = renewable + usage
        chart1_ratio = (renewable / total_for_ratio * 100) if total_for_ratio else 0.0
        chart1_ratio_text = f"{chart1_ratio:.2f}%"
        emission_factor = 0.45942
        renewable_reduction = renewable * emission_factor / 1000.0
        usage_emission = usage * emission_factor / 1000.0
        total_emission = renewable_reduction + usage_emission
        chart2_ratio = (renewable_reduction / total_emission * 100) if total_emission else 0.0
        chart2_ratio_text = f"{chart2_ratio:.2f}%"

        re100_rate_dec = Decimal(str(request.re100_rate))
        carbon_rate_dec = Decimal(str(request.carbon_offset_rate))
        yearly_power_savings: list[int] = []
        yearly_re100_values: list[int] = []
        yearly_carbon_values: list[int] = []
        yearly_combined_totals: list[int] = []
        scale_dec = Decimal("100000000")

        # 20년 합계 누적용 변수
        carbon_total_20y = Decimal("0")
        re100_total_20y = Decimal("0")
        carbon_re100_total_20y = Decimal("0")
        total_benefit_20y = Decimal("0")

        for entry in result_20y["yearly_data"]:
            usable_dec = Decimal(str(entry["usable_generation"]))
            savings_dec = Decimal(str(entry["savings"]))
            power_load_value_dec = (savings_dec / scale_dec).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            re100_raw = (usable_dec * re100_rate_dec).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
            re100_value_dec = (re100_raw / scale_dec).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            carbon_raw = (usable_dec * carbon_rate_dec).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
            carbon_value_dec = (carbon_raw / scale_dec).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            total_value_dec = power_load_value_dec + re100_value_dec + carbon_value_dec

            yearly_power_savings.append(float(power_load_value_dec))
            yearly_re100_values.append(float(re100_value_dec))
            yearly_carbon_values.append(float(carbon_value_dec))
            yearly_combined_totals.append(float(total_value_dec))

            # 20년 합계 누적
            carbon_total_20y += carbon_value_dec
            re100_total_20y += re100_value_dec
            carbon_re100_total_20y += carbon_value_dec + re100_value_dec
            total_benefit_20y += total_value_dec

        replacements = {
            ph["NAME"]: request.name,  # 고객명
            ph["ADDRESS"]: request.address,  # 설치 주소
            ph["TOTAL_WATT"]: f"{request.capacity_kw:,.3f}",  # 설비 용량 (kW)
            ph["TOTAL_GEN"]: f"{result_20y['annual_generation']:,.0f}",  # 연간 예상 발전량 (kWh)
            ph["ALL_GEN"]: f"{cost_result['total_usage']:,.1f}",  # 연간 총 사용량 (kWh)
            ph["YEAR_BILL"]: f"{cost_result['total_cost']:,.0f}",  # 연간 전기요금 (원)
            ph["EVR_BILL"]: f"{cost_result['average_rate']:.2f}",  # 평균 전기요금 단가 (원/kWh)
            ph["EVER_BILL_CHARGE"]: f"{cost_result['average_rate'] + 18:.2f}",  # 에버빌 요금 단가 (원/kWh)
            ph["SAVING_RATE"]: f"{saving_rate_uk:.2f}",  # 20년 누적 절감액 (억원)
            ph["SALEING_RATE"]: f"{saleing_rate_uk:.2f}",  # 20년 누적 판매 수익 (억원)
            ph["TOTAL_RATE"]: f"{float(total_benefit_20y):.2f}",  # 20년 누적 총 편익 (1+2+3) (억원) - 수정!
            ph["SUPLY_BILL"]: f"{request.power_supply_rate:.0f}",  # 전력 공급 단가 (원/kWh)
            ph["SUPLY_DI_EVR"]: f"{suply_di_evr:.2f}",  # 에버빌 대비 공급단가 차액 (원/kWh)
            ph["SALE_PER"]: f"{sale_per_ratio_value:.2f}",  # 1년차 총발전량 대비 잉여 비율 (%)
            ph["SLAE_PER"]: f"{sale_per_ratio_value:.2f}",  # (오타) 템플릿 대응
            # 기대효과 20년 합계 플레이스홀더 추가
            ph["CARBON_TOTAL"]: f"{float(carbon_total_20y):.2f}",  # 탄소저감금액 20년 합계 (억원)
            ph["RE100_TOTAL"]: f"{float(re100_total_20y):.2f}",  # RE100 20년 합계 (억원)
            ph["CARBON_RE100_TOTAL"]: f"{float(carbon_re100_total_20y):.2f}",  # RE100+탄소저감 20년 합계 (억원)
            ph["TOTAL_BENEFIT_20Y"]: f"{float(total_benefit_20y):.2f}",  # 총 기대효과(1+2+3) 20년 합계 (억원)
            # yearly_carbon_values 플레이스홀더에 RE100+탄소저감 합산 금액 할당
            "yearly_carbon_values": f"{float(carbon_re100_total_20y):.2f}",  # RE100+탄소저감 20년 합계 (억원)
        }
        # 템플릿 오타 대응 상수는 Optional (기존 워커가 오래된 상수 캐싱 중일 수 있음)
        chart1_ph = ph.get("CHART1_RATE")
        if chart1_ph:
            replacements[chart1_ph] = chart1_ratio_text
        cart1_ph = ph.get("CART1_RATE")
        if cart1_ph:
            replacements[cart1_ph] = chart1_ratio_text
        chart2_ph = ph.get("CHART2_RATE")
        if chart2_ph:
            replacements[chart2_ph] = chart2_ratio_text
        cart2_ph = ph.get("CART2_RATE")
        if cart2_ph:
            replacements[cart2_ph] = chart2_ratio_text

        # 4단계) PPT 템플릿을 수정하고 표 데이터를 채운 뒤 저장
        # 템플릿 파일을 열고 플레이스홀더를 실제 값으로 치환
        prs = self.renderer.replace_text(template_path, replacements)

        # 차트 타이틀에도 동일한 플레이스홀더가 쓰이므로 함께 치환
        prs = self.renderer.replace_chart_titles(prs, replacements)

        # 잉여 전력 비율이 템플릿에 직접 박혀 있는 경우 텍스트를 갱신
        prs = self.renderer.update_sale_ratio_text(prs, f"{sale_per_ratio_value:.2f}")

        if request.images:
            prs = self.renderer.replace_images(prs, request.images)

        prs = self.renderer.update_primary_pie_chart(
            prs,
            renewable_total=result_20y["annual_generation"],
            total_usage=cost_result["total_usage"],
        )

        prs = self.renderer.update_emission_pie_chart(
            prs,
            reduction_value=renewable_reduction,
            emission_value=usage_emission,
        )

        prs = self.renderer.update_expectation_chart(
            prs,
            power_series=yearly_power_savings,
            re100_series=yearly_re100_values,
            carbon_series=yearly_carbon_values,
            total_series=yearly_combined_totals,
        )
        
        # 20년 시뮬레이션 결과를 연도별 표에 채움
        prs = self.renderer.fill_table_with_20year_data(prs, result_20y["yearly_data"], result_20y)
        
        # 시간대별 요금 정보를 표에 채움
        prs = self.renderer.fill_hourly_rate_table(prs)
        
        # 요금 체계 표를 채움
        prs = self.renderer.fill_rate_table(prs)
        
        # 사업 구조도에서 용량과 잉여전력에 따라 특정 영역을 강조 표시
        prs = self.renderer.update_business_structure_highlight(
            prs, request.capacity_kw, annual_surplus_loss
        )

        # 요약 정보를 담을 페이로드 구성
        sk = SUMMARY_PAYLOAD_KEYS
        summary_payload = {
            sk["TOTAL_SAVINGS_20Y"]: result_20y["total_savings_20years"],
            sk["TOTAL_SURPLUS_REVENUE_20Y"]: result_20y["total_surplus_revenue_20years"],
            sk["TOTAL_BENEFIT_20Y"]: result_20y["total_benefit_20years"],
            sk["AVERAGE_RATE"]: cost_result["average_rate"],
            sk["TOTAL_USAGE"]: cost_result["total_usage"],
            sk["SALE_PER"]: sale_per_ratio_value,
        }
        
        # 수정된 PPT를 파일로 저장하고 요약 정보와 함께 반환
        summary, output_path = self.renderer.save_with_summary(
            prs,
            export_dir,
            request.name,
            summary_payload,
        )
        return summary, output_path
