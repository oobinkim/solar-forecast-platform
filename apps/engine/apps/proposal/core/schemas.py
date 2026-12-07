"""Pydantic 기반 입력 검증 스키마."""

from __future__ import annotations

import base64
from typing import Dict

from pydantic import BaseModel, Field, ValidationInfo, field_validator


class EfficiencySchema(BaseModel):
    """태양광 패널 효율 설정을 검증하는 스키마.
    
    시간이 지남에 따라 태양광 패널의 효율이 감소하는 것을 모델링하기 위한
    파라미터들을 정의하고 검증함.
    """
    # 초기 효율 퍼센트 (0 이상이어야 함)
    start_pct: float = Field(99.0, ge=0)
    # 연간 효율 감소율 퍼센트 (0 이상이어야 함)
    drop_pct: float = Field(0.4, ge=0)
    # 운영 기간 년수 (1년 이상 50년 이하)
    years: int = Field(20, ge=1, le=50)

    @field_validator("drop_pct")
    @classmethod
    def validate_drop_pct(cls, v: float, info: ValidationInfo) -> float:
        """효율 감소율이 너무 커서 마지막 해 효율이 0 이하가 되지 않는지 검증.
        
        최종 효율 = 초기 효율 - 감소율 × (운영 기간 - 1) 공식을 사용하여
        운영 기간 종료 시점에 효율이 0보다 큰 값을 유지하는지 확인함.
        
        Args:
            v: 검증할 효율 감소율 값
            info: 검증 과정에서 접근 가능한 전체 데이터
            
        Returns:
            검증 통과한 효율 감소율
            
        Raises:
            ValueError: 계산된 최종 효율이 0 이하인 경우
        """
        data = info.data or {}
        start = data.get("start_pct", 99.0)
        years = data.get("years", 20)
        # 운영 기간이 1년 초과이고 최종 효율이 0 이하가 되는 경우 에러 발생
        if years > 1 and start - v * (years - 1) <= 0:
            raise ValueError("효율 감소폭(drop_pct)이 너무 커서 마지막 해 효율이 0 이하가 됩니다.")
        return v


class ProposalInputSchema(BaseModel):
    """태양광 발전 제안서 생성 요청의 입력 데이터를 검증하는 스키마.
    
    클라이언트로부터 받은 요청 데이터의 유효성을 검사하고
    서비스 계층으로 전달하기 전에 데이터 정합성을 보장함.
    """
    # 고객명 (1자 이상 100자 이하, 필수)
    name: str = Field(..., min_length=1, max_length=100)
    # 설치 주소 (1자 이상 200자 이하, 필수)
    address: str = Field(..., min_length=1, max_length=200)
    # 설비 용량 kW (0보다 큰 값, 필수)
    capacity_kw: float = Field(..., gt=0)
    # 전력 공급 단가 원/kWh (0보다 큰 값, 기본값 149원)
    power_supply_rate: float = Field(149, gt=0)
    # RE100 단가 (원/kWh, 기본값 71.10)
    re100_rate: float = Field(71.10, ge=0)
    # 탄소 저감 금액 (원/kWh, 기본값 3.99)
    carbon_offset_rate: float = Field(3.99, ge=0)
    # 전기 요금 정보 딕셔너리 (선택, 기본값 빈 딕셔너리)
    rates: Dict[str, Dict[str, float]] = Field(default_factory=dict)
    # 교체할 이미지 정보 (선택) - 키는 shape 이름 또는 Alt 텍스트
    images: Dict[str, "ImageSchema"] = Field(default_factory=dict)
    # 효율 설정 정보 (선택, 기본값은 EfficiencySchema의 기본값 사용)
    efficiency: EfficiencySchema = Field(default_factory=EfficiencySchema)

    @field_validator("name", "address", mode="before")
    @classmethod
    def strip_strings(cls, v: str) -> str:
        """문자열 필드의 앞뒤 공백을 제거.
        
        사용자가 실수로 입력한 앞뒤 공백을 자동으로 제거하여
        데이터 정합성을 높임.
        
        Args:
            v: 검증할 문자열 값
            
        Returns:
            앞뒤 공백이 제거된 문자열
        """
        if isinstance(v, str):
            return v.strip()
        return v
class RpsProposalInputSchema(BaseModel):
    """RPS 제안서 생성 요청 입력 검증 스키마."""

    name: str = Field(..., min_length=1, max_length=100)
    address: str = Field(..., min_length=1, max_length=200)
    capacity_kw: float = Field(..., gt=0)
    panel_count: int = Field(0, ge=0)
    images: Dict[str, "ImageSchema"] = Field(default_factory=dict)

    @field_validator("name", "address", mode="before")
    @classmethod
    def strip_strings(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v


class ImageSchema(BaseModel):
    """PPT 이미지 교체용 파일 입력 스키마."""

    name: str = Field(..., min_length=1)
    content: str = Field(..., description="Base64 인코딩된 이미지 데이터 또는 data URI")

    @staticmethod
    def _sanitize_base64(value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("이미지 데이터는 문자열이어야 합니다.")
        trimmed = value.strip()
        if trimmed.startswith("data:"):
            if "," not in trimmed:
                raise ValueError("data URI 형식이 올바르지 않습니다.")
            _, trimmed = trimmed.split(",", 1)
        # 개행/공백 제거
        return "".join(trimmed.split())

    @field_validator("content")
    @classmethod
    def validate_base64(cls, value: str) -> str:
        sanitized = cls._sanitize_base64(value)
        try:
            base64.b64decode(sanitized, validate=True)
        except Exception as exc:  # pragma: no cover - Base64 검증 실패
            raise ValueError("images.content 는 Base64 인코딩 문자열이어야 합니다.") from exc
        return sanitized
