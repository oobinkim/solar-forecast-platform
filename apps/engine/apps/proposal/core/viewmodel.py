"""MVVM 구조에서 ViewModel 역할을 수행하는 모듈.

이 모듈은 프레젠테이션 계층(View)과 비즈니스 로직 계층(Service) 사이의
중재자 역할을 수행하며, 사용자 입력 데이터를 검증하고 변환하여
서비스 계층으로 전달함.
"""

from __future__ import annotations

from pathlib import Path
from typing import Callable, Dict, Tuple, Type

import pandas as pd

from .dto import EfficiencyConfig, ProposalRequestDTO, ProposalSummaryDTO, UsageFile
from .ppt_renderer import PptRenderer
from .services import ProposalService
from .tariff_calculator import TariffCalculator
from .usage_loader import aggregate_monthly_hourly_usage, load_usage_data

# 타입 별칭 정의: 의존성 주입을 위한 팩토리 함수 타입들
TariffFactory = Callable[[Dict[str, Dict[str, float]] | None], TariffCalculator]
RendererFactory = Callable[[TariffCalculator], PptRenderer]
UsageLoader = Callable[[UsageFile], pd.DataFrame]
UsageAggregator = Callable[[pd.DataFrame], Dict[int, Dict[int, float]]]


class ProposalViewModel:
    """웹/GUI 계층의 입력을 검증하고 ProposalService 호출을 조율하는 ViewModel.
    
    이 클래스는 MVVM 패턴에서 ViewModel 역할을 수행(이하):
    - 사용자 입력 데이터의 유효성 검증 및 변환
    - 비즈니스 로직 계층(Service)과의 통신 조율
    - 의존성 주입을 통한 테스트 용이성 확보
    
    Attributes:
        template_dir: PPT 템플릿 파일이 위치한 디렉터리 경로
        export_dir: 생성된 제안서 파일을 저장할 디렉터리 경로
        service_cls: ProposalService 클래스 (의존성 주입용)
        tariff_factory: TariffCalculator 인스턴스를 생성하는 팩토리 함수
        renderer_factory: PptRenderer 인스턴스를 생성하는 팩토리 함수
        usage_loader: 사용량 데이터를 로드하는 함수
        usage_aggregator: 사용량 데이터를 집계하는 함수
    """

    def __init__(
        self,
        template_dir: Path,
        export_dir: Path,
        service_cls: Type[ProposalService] = ProposalService,
        tariff_factory: TariffFactory | None = None,
        renderer_factory: RendererFactory | None = None,
        usage_loader: UsageLoader | None = None,
        usage_aggregator: UsageAggregator | None = None,
    ):
        """ViewModel 초기화.
        
        Args:
            template_dir: PPT 템플릿 파일이 위치한 디렉터리 경로
            export_dir: 생성된 제안서 파일을 저장할 디렉터리 경로
            service_cls: ProposalService 클래스 또는 팩토리 (기본값: ProposalService)
            tariff_factory: 요금 계산기를 생성하는 팩토리 함수 (기본값: TariffCalculator 생성자)
            renderer_factory: PPT 렌더러를 생성하는 팩토리 함수 (기본값: PptRenderer 생성자)
            usage_loader: 사용량 파일을 로드하는 함수 (기본값: load_usage_data)
            usage_aggregator: 사용량 데이터를 집계하는 함수 (기본값: aggregate_monthly_hourly_usage)
        """
        self.template_dir = Path(template_dir)
        self.export_dir = Path(export_dir)
        self.service_cls = service_cls
        
        # 팩토리 함수들을 주입받거나 기본 구현 사용
        self.tariff_factory = tariff_factory or TariffCalculator
        self.renderer_factory = renderer_factory or (lambda tariff: PptRenderer(tariff))
        self.usage_loader = usage_loader or load_usage_data
        self.usage_aggregator = usage_aggregator or aggregate_monthly_hourly_usage

    def _find_template_file(self, template_type: str = "RE100") -> Path:
        """지정된 PPTX 템플릿 파일을 찾는다.
        
        template_type에 따라 적절한 템플릿 파일을 선택한다.
        - RE100: 에너지리스사업 제안서 (파워플래너 V1.4)
        - RPS: RPS 제안서 (추후 확장 예정)
        
        Args:
            template_type: 템플릿 유형 ("RE100" 또는 "RPS")
            
        Returns:
            Path: PPTX 템플릿 파일의 전체 경로
            
        Raises:
            FileNotFoundError: 템플릿 파일이 없는 경우
        """
        template_map = {
            "RE100": "#[양식]에너지리스사업 제안서_파워플래너O V1.4 260212.pptx",
            "RPS": "[양식]RPS제안서_v2 260130.pptx",
        }
        template_name = template_map.get(template_type)
        if template_name is None:
            raise ValueError(f"지원하지 않는 템플릿 유형: {template_type}")
        template_path = self.template_dir / template_name
        if not template_path.exists():
            raise FileNotFoundError(f"PPT 템플릿을 찾을 수 없습니다: {template_path}")
        return template_path

    @staticmethod
    def _parse_efficiency(data: Dict) -> EfficiencyConfig:
        """효율 관련 입력값을 보정해 EfficiencyConfig 객체로 변환.
        
        사용자가 입력한 태양광 패널 효율 관련 데이터를 검증 및 보정:
        - 시작 효율이 0 이하면 기본값 99.0%로 설정
        - 연간 효율 감소율이 음수면 기본값 0.4%로 설정
        - 계산된 최종 효율이 0 이하가 되지 않도록 감소율을 자동 조정
        
        Args:
            data: 효율 설정 정보를 담은 딕셔너리
                - start_pct: 초기 효율 (%, 기본값 99.0)
                - drop_pct: 연간 효율 감소율 (%, 기본값 0.4)
                - years: 운영 기간 (년, 기본값 20)
        
        Returns:
            EfficiencyConfig: 검증 및 보정된 효율 설정 객체
        """
        # 입력값 추출 및 기본값 적용
        start = float(data.get("start_pct", 99.0))
        drop = float(data.get("drop_pct", 0.4))
        years = int(data.get("years", 20))
        
        # 시작 효율 검증: 0 이하인 경우 기본값으로 대체
        if start <= 0:
            start = 99.0
        
        # 감소율 검증: 음수인 경우 기본값으로 대체
        if drop < 0:
            drop = 0.4
        
        # 최종 효율 검증: 운영 기간 종료 시 효율이 0 이하가 되지 않도록 감소율 조정
        # 공식: 최종효율 = 시작효율 - 감소율 * (년수 - 1)
        if start - drop * (years - 1) <= 0:
            drop = max(0.0, start / max(years - 1, 1))
        
        return EfficiencyConfig(start_pct=start, drop_pct=drop, years=years)

    def build_request(self, data: Dict, usage_file: UsageFile) -> ProposalRequestDTO:
        """사전 형태의 사용자 입력과 파일 객체를 ProposalRequestDTO로 묶음.
        
        웹 폼이나 GUI에서 전달받은 딕셔너리 형태의 입력 데이터를
        서비스 계층에서 사용할 수 있는 DTO 객체로 변환.
        
        Args:
            data: 사용자 입력 데이터를 담은 딕셔너리
                - name: 고객명 (필수)
                - address: 설치 주소 (필수)
                - capacity_kw: 설비 용량 (kW, 필수)
                - power_supply_rate: 전력 공급 단가 (원/kWh, 기본값 149)
                - rates: 요금 정보 딕셔너리 (선택)
                - efficiency: 효율 설정 딕셔너리 (선택)
            usage_file: 전력 사용량 데이터 파일 객체
        
        Returns:
            ProposalRequestDTO: 변환된 요청 데이터 객체
        """
        # 효율 설정 파싱 및 검증
        efficiency_conf = self._parse_efficiency(data.get("efficiency", {}))
        
        # 요금 정보 추출 (없으면 빈 딕셔너리)
        rates = data.get("rates") or {}
        
        # RE100/탄소 저감 단가 추출 (없으면 기본값 사용)
        re100_rate = float(data.get("re100_rate", 71.10))
        carbon_offset_rate = float(data.get("carbon_offset_rate", 3.99))

        # DTO 객체 생성 및 반환
        return ProposalRequestDTO(
            name=data["name"],
            address=data["address"],
            capacity_kw=float(data["capacity_kw"]),
            power_supply_rate=float(data.get("power_supply_rate", 149)),
            usage_file=usage_file,
            rates=rates,
            efficiency=efficiency_conf,
            re100_rate=re100_rate,
            carbon_offset_rate=carbon_offset_rate,
        )

    def generate(self, data: Dict, usage_file: UsageFile) -> Tuple[ProposalSummaryDTO, Path]:
        """DTO를 만들고 서비스 레이어를 호출한 뒤 결과를 그대로 전달.
        
        제안서 생성의 전체 흐름을 조율하는 메인 메서드:
        1. 사용자 입력 데이터를 DTO로 변환
        2. 템플릿 파일 경로 탐색
        3. 의존성 객체들(TariffCalculator, PptRenderer) 생성
        4. 서비스 인스턴스 생성 및 의존성 주입
        5. 서비스 계층에 제안서 생성 요청
        6. 생성 결과(요약 정보 + 파일 경로)를 호출자에게 반환
        
        Args:
            data: 사용자 입력 데이터 딕셔너리
            usage_file: 전력 사용량 데이터 파일 객체
        
        Returns:
            Tuple[ProposalSummaryDTO, Path]: 
                - ProposalSummaryDTO: 생성된 제안서의 요약 정보
                - Path: 생성된 PPTX 파일의 전체 경로
        
        Raises:
            FileNotFoundError: 템플릿 파일을 찾을 수 없는 경우
            ValueError: 입력 데이터 검증 실패 시
        """
        # 1단계: 입력 데이터를 DTO로 변환
        request_dto = self.build_request(data, usage_file)
        
        # 2단계: 사용할 템플릿 파일 경로 확인
        template_path = self._find_template_file()

        # 3단계: 의존성 객체들 생성
        # 요금 계산기 생성 (요금 정보 주입)
        tariff = self.tariff_factory(request_dto.rates or None)
        # PPT 렌더러 생성 (요금 계산기 주입)
        renderer = self.renderer_factory(tariff)
        
        # 4단계: 서비스 인스턴스 생성 및 모든 의존성 주입
        service = self.service_cls(
            tariff=tariff,
            renderer=renderer,
            usage_loader=self.usage_loader,
            usage_aggregator=self.usage_aggregator,
        )
        
        # 5단계: 서비스 계층에 제안서 생성 요청 및 결과 반환
        return service.generate_proposal(request_dto, template_path, self.export_dir)
