"""RPS 제안서 생성 서비스 모듈."""

from __future__ import annotations

import re
from datetime import datetime
from pathlib import Path
from typing import Tuple

from .constants import RPS_TEMPLATE_PLACEHOLDERS
from .dto import RpsProposalRequestDTO, RpsProposalSummaryDTO
from .ppt_renderer import PptRenderer


class RpsProposalService:
    """RPS PPT 템플릿 플레이스홀더를 치환하고 저장하는 서비스."""

    def __init__(self, renderer: PptRenderer):
        self.renderer = renderer

    def generate_proposal(
        self,
        request: RpsProposalRequestDTO,
        template_path: Path,
        export_dir: Path,
    ) -> Tuple[RpsProposalSummaryDTO, Path]:
        """RPS 제안서를 생성하고 요약 정보와 파일 경로를 반환.

        Args:
            request: 고객 정보와 설비 용량을 담은 요청 DTO
            template_path: RPS PPT 템플릿 파일 경로
            export_dir: 생성된 제안서를 저장할 디렉터리

        Returns:
            (요약 DTO, 저장된 파일 경로) 튜플
        """
        ph = RPS_TEMPLATE_PLACEHOLDERS
        replacements = {
            ph["NAME"]: request.name,
            ph["ADDRESS"]: request.address,
            ph["TOTAL_WATT"]: f"{request.capacity_kw:,.3f}",
            ph["PANEL_COUNT"]: str(request.panel_count),
        }

        prs = self.renderer.replace_text(template_path, replacements)

        if request.images:
            prs = self.renderer.replace_images(prs, request.images)

        export_dir.mkdir(parents=True, exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_name = re.sub(r"[^0-9A-Za-z가-힣_.-]+", "_", request.name or "rps")
        output_filename = f"rps_{safe_name}_{timestamp}.pptx"
        output_path = export_dir / output_filename
        prs.save(str(output_path))

        summary = RpsProposalSummaryDTO(ppt_filename=output_filename)
        return summary, output_path
