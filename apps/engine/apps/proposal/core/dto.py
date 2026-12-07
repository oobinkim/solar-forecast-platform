"""제안서 생성 서비스에서 사용되는 데이터 전송 객체(DTO) 모듈.

이 모듈은 계층 간 데이터 전달을 위한 불변 데이터 구조체들을 정의함.
각 DTO는 특정 도메인 개념을 표현하며, 데이터의 일관성과 타입 안정성을 보장함.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict

from . import constants


@dataclass
class UsageFile:
    """전력 사용량 데이터 파일을 나타내는 DTO.
    
    클라이언트로부터 업로드된 엑셀 파일의 메타데이터와 실제 바이너리 데이터를
    캡슐화하여 서비스 계층으로 전달함. 파일 시스템 접근 없이 메모리 상에서
    파일 내용을 처리할 수 있도록 BytesIO 인터페이스를 제공함.
    
    Attributes:
        name: 원본 파일명 (확장자 포함)
        content: 파일의 바이너리 내용 (엑셀 파일 데이터)
    """
    name: str
    content: bytes

    def open(self):
        """파일 내용을 읽을 수 있는 파일 유사 객체를 반환.
        
        바이너리 데이터를 pandas나 openpyxl 등의 라이브러리에서
        직접 읽을 수 있도록 BytesIO 스트림으로 래핑함.
        
        Returns:
            io.BytesIO: 파일 내용을 담은 메모리 스트림 객체
        """
        import io

        return io.BytesIO(self.content)


@dataclass
class ImageFile:
    """PPT 이미지 교체에 사용되는 파일 DTO."""

    name: str
    content: bytes


@dataclass
class EfficiencyConfig:
    """태양광 패널의 효율 감소 설정을 나타내는 DTO.
    
    태양광 패널은 시간이 지남에 따라 효율이 점진적으로 감소함.
    이 설정은 장기 시뮬레이션 시 연차별 발전량을 계산하는 데 사용됨.
    
    Attributes:
        start_pct: 초기 효율 (%, 기본값 99.0)
                   신규 설치 시점의 패널 효율
        drop_pct: 연간 효율 감소율 (%, 기본값 0.4)
                  매년 감소하는 효율의 퍼센트 포인트
        years: 시뮬레이션 기간 (년, 기본값 20)
               발전량 및 수익을 계산할 총 운영 기간
    """
    start_pct: float = 99.0
    drop_pct: float = 0.4
    years: int = 20


@dataclass
class ProposalRequestDTO:
    """제안서 생성 요청에 필요한 모든 입력 데이터를 담는 DTO.
    
    클라이언트로부터 전달받은 고객 정보, 설비 사양, 사용량 데이터 등을
    하나의 객체로 묶어 서비스 계층으로 전달함. 이를 통해 함수 시그니처를
    단순화하고 데이터 일관성을 보장함.
    
    Attributes:
        name: 고객명 또는 사업장명 (필수)
        address: 설치 주소 (필수)
        capacity_kw: 태양광 설비 용량 (kW 단위, 필수)
                     발전량 계산의 기준이 되는 값
        power_supply_rate: 전력 공급 단가 (원/kWh, 필수)
                          임대 사업자가 전력을 공급하는 단가
        usage_file: 전력 사용량 데이터 파일 (필수)
                    일자별·시간대별 사용량이 기록된 엑셀 파일
        rates: 한전 요금 체계 정보 (선택)
               기본요금, 전력량 요금 등의 커스텀 요금표
               비어있으면 기본 요금표 사용
        images: PPT 템플릿 이미지 교체용 파일 딕셔너리 (선택)
                 키는 PPT에서 지정한 shape 이름, 값은 ImageFile
        efficiency: 효율 감소 설정 (선택)
                   비어있으면 기본값(99%, 0.4%/년, 20년) 사용
        re100_rate: RE100 단가 (원/kWh, 기본값 71.10)
        carbon_offset_rate: 탄소 저감 단가 (원/kWh, 기본값 3.99)
    """
    name: str
    address: str
    capacity_kw: float
    power_supply_rate: float
    usage_file: UsageFile
    rates: Dict[str, Dict[str, float]] = field(default_factory=dict)
    images: Dict[str, ImageFile] = field(default_factory=dict)
    efficiency: EfficiencyConfig = field(default_factory=EfficiencyConfig)
    re100_rate: float = 71.10
    carbon_offset_rate: float = 3.99

    def __post_init__(self):
        """입력값 검증."""
        if self.capacity_kw <= 0:
            raise ValueError("capacity_kw는 0보다 커야 합니다.")
        if not (0 < self.power_supply_rate < 10_000):
            raise ValueError("power_supply_rate는 0~10000 범위를 벗어날 수 없습니다.")
        if not (0 <= self.re100_rate < 10_000):
            raise ValueError("re100_rate는 0~10000 범위를 벗어날 수 없습니다.")
        if not (0 <= self.carbon_offset_rate < 10_000):
            raise ValueError("carbon_offset_rate는 0~10000 범위를 벗어날 수 없습니다.")

        if self.rates:
            constants.convert_rate_input(self.rates)

        if self.efficiency.years <= 0:
            raise ValueError("efficiency.years는 1 이상이어야 합니다.")
        if self.efficiency.start_pct <= 0 or self.efficiency.start_pct > 100:
            raise ValueError("efficiency.start_pct는 0~100 사이여야 합니다.")
        for key, image in self.images.items():
            if not isinstance(image, ImageFile):
                raise ValueError(f"images['{key}']가 ImageFile 형식이 아닙니다.")


@dataclass
class RpsProposalRequestDTO:
    """RPS 제안서 생성 요청 DTO.

    Attributes:
        name: 고객명 또는 사업장명
        address: 설치 주소
        capacity_kw: 태양광 설비 용량 (kW)
        panel_count: 태양광 패널 수량 (장)
        images: PPT 이미지 교체용 파일 딕셔너리 (선택)
    """

    name: str
    address: str
    capacity_kw: float
    panel_count: int = 0
    images: Dict[str, ImageFile] = field(default_factory=dict)

    def __post_init__(self):
        if self.capacity_kw <= 0:
            raise ValueError("capacity_kw는 0보다 커야 합니다.")
        for key, image in self.images.items():
            if not isinstance(image, ImageFile):
                raise ValueError(f"images['{key}']가 ImageFile 형식이 아닙니다.")


@dataclass
class RpsProposalSummaryDTO:
    """RPS 제안서 생성 결과 요약 DTO."""

    ppt_filename: str


@dataclass
class ProposalSummaryDTO:
    """제안서 생성 결과의 핵심 재무 지표를 요약한 DTO.
    
    20년 장기 시뮬레이션을 통해 계산된 주요 경제성 지표들을 담음.
    이 데이터는 API 응답으로 클라이언트에게 반환되며, 제안서 요약
    정보로 활용됨.
    
    Attributes:
        total_savings_20y: 20년 누적 절감액 (원)
                          한전 요금 대비 임대 요금의 차액 합계
        surplus_revenue_20y: 20년 누적 잉여 전력 판매 수익 (원)
                            사용되지 않은 발전량을 한전에 역판매한 수익
        total_benefit_20y: 20년 누적 총 편익 (원)
                          절감액 + 잉여 전력 판매 수익의 합계
        average_rate: 평균 전기요금 단가 (원/kWh)
                     현재 고객이 한전에 지불하는 평균 단가
        total_usage: 연간 총 전력 사용량 (kWh)
                    사용량 파일 기준 1년간 총 사용량
        sale_per: 1년차 잉여 전력 비율 (%)
                 총 발전량 대비 잉여 전력의 비율
        ppt_filename: 생성된 제안서 PPT 파일명
                     타임스탬프와 고객명이 포함된 고유 파일명
    """
    total_savings_20y: int
    surplus_revenue_20y: int
    total_benefit_20y: int
    average_rate: float
    total_usage: float
    sale_per: float
    ppt_filename: str
