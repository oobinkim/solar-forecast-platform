"""PPT 템플릿 치환 및 표/하이라이트 갱신을 담당하는 모듈."""

from __future__ import annotations

import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Dict, Tuple

from io import BytesIO

from pptx import Presentation
from pptx.chart.data import ChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Pt

CHART_NS_URI = "http://schemas.openxmlformats.org/drawingml/2006/chart"
KOREAN_FONT_NAME = "Pretendard"


def _chart_tag(tag: str) -> str:
    return f"{{{CHART_NS_URI}}}{tag}"

from . import constants
from .constants import TEMPLATE_PLACEHOLDERS
from .dto import ImageFile, ProposalSummaryDTO
from .tariff_calculator import TariffCalculator


class PptRenderer:
    """TariffCalculator에서 계산된 데이터를 PPT 템플릿에 반영"""

    def __init__(self, tariff: TariffCalculator | None = None):
        self.tariff = tariff

    @staticmethod
    def _apply_run_font(run, font_name: str = KOREAN_FONT_NAME, font_size: int = None) -> None:
        """한글이 깨지지 않도록 런 폰트를 명시 지정하되 기존 서식을 보존."""
        r_pr = run._r.get_or_add_rPr()
        # 기존 폰트 크기/볼드 백업 (rPr에 이미 설정된 값)
        existing_sz = r_pr.attrib.get("sz")
        existing_b = r_pr.attrib.get("b")
        # a:latin, a:ea, a:cs 폰트 sub-element를 교체 또는 추가
        for tag in ("a:latin", "a:ea", "a:cs"):
            existing = r_pr.find(qn(tag))
            if existing is not None:
                existing.set("typeface", font_name)
            else:
                elem = OxmlElement(tag)
                elem.set("typeface", font_name)
                r_pr.append(elem)
        # 기존 서식 복원 (sub-element 추가 과정에서 변경되지 않도록)
        if existing_sz is not None:
            r_pr.set("sz", existing_sz)
        if existing_b is not None:
            r_pr.set("b", existing_b)
        # 폰트 크기가 명시적으로 지정된 경우에만 설정
        if font_size is not None:
            run.font.size = Pt(font_size)

    def _set_cell_text(self, cell, text: str, rgb_color: RGBColor | None = None) -> None:
        """셀 텍스트를 변경하면서 기존 서식(폰트, 크기, 볼드, 정렬)을 유지."""
        paragraphs = cell.text_frame.paragraphs
        if paragraphs and paragraphs[0].runs:
            # 기존 첫 번째 run의 서식을 보존하면서 텍스트만 교체
            first_run = paragraphs[0].runs[0]
            # 기존 서식 백업
            original_size = first_run.font.size
            original_bold = first_run.font.bold
            original_italic = first_run.font.italic
            original_font_name = first_run.font.name
            # 첫 번째 run에 텍스트 설정
            first_run.text = text
            # 나머지 run 비우기
            for run in paragraphs[0].runs[1:]:
                run.text = ""
            # 나머지 paragraph 비우기
            for para in paragraphs[1:]:
                for run in para.runs:
                    run.text = ""
            # 폰트 이름 적용 (Pretendard)
            self._apply_run_font(first_run)
            # 기존 서식 복원
            if original_size is not None:
                first_run.font.size = original_size
            if original_bold is not None:
                first_run.font.bold = original_bold
            if original_italic is not None:
                first_run.font.italic = original_italic
            # 색상 적용
            if rgb_color is not None:
                first_run.font.color.rgb = rgb_color
        else:
            # run이 없는 경우 fallback: 새로 텍스트 설정
            cell.text = text
            for paragraph in cell.text_frame.paragraphs:
                for run in paragraph.runs:
                    self._apply_run_font(run)
                    run.font.size = Pt(6)
                    run.font.bold = False
                    if rgb_color is not None:
                        run.font.color.rgb = rgb_color

    @staticmethod
    def _normalize_table_text(text: str) -> str:
        return (text or "").replace(" ", "").replace("\n", "").strip()

    @staticmethod
    def _match_load_type(normalized_text: str):
        if any(keyword in normalized_text for keyword in ("경부하", "경제부하")):
            return constants.LoadType.BASE
        if any(keyword in normalized_text for keyword in ("중간부하", "중간부", "중부하")):
            return constants.LoadType.MIDDLE
        if "최대부하" in normalized_text:
            return constants.LoadType.PEAK
        return None

    @staticmethod
    def _match_season(normalized_text: str):
        if any(keyword in normalized_text for keyword in ("간절기", "봄가을철", "봄가을")):
            return constants.Season.SHOULDER
        if any(keyword in normalized_text for keyword in ("하절기", "여름철")):
            return constants.Season.SUMMER
        if any(keyword in normalized_text for keyword in ("동절기", "겨울철")):
            return constants.Season.WINTER
        return None

    @staticmethod
    def _find_rate_target_column(row_cells, load_col_idx: int | None) -> int | None:
        if load_col_idx is None:
            return None
        for col_idx in range(load_col_idx + 1, len(row_cells)):
            if not row_cells[col_idx].text.strip():
                return col_idx
        if len(row_cells) > 1 and load_col_idx != len(row_cells) - 1:
            return len(row_cells) - 1
        return None

    def _replace_paragraph_runs(
        self, paragraph, replacements: Dict[str, str], replaced_count: Dict[str, int], apply_small_font: bool = False
    ) -> None:
        """paragraph 내 텍스트를 치환하되 기존 서식을 보존.
        
        1단계: 각 run 단위로 플레이스홀더 검사 및 치환 (서식 완전 보존)
        2단계: run 단위로 못 찾은 경우, 전체 텍스트를 합쳐서 검사 (첫 run 서식 기준)
        """
        runs = paragraph.runs
        if not runs:
            return
        # 1단계: 각 run 개별 치환 시도
        full_text = "".join(run.text for run in runs)
        any_placeholder_in_full = any(key in full_text for key, _ in replacements.items())
        if not any_placeholder_in_full:
            return
        # run 단위 치환 먼저 시도
        run_level_replaced = set()
        for run in runs:
            if not run.text:
                continue
            original_text = run.text
            modified = False
            for key, value in replacements.items():
                if key in original_text:
                    run.text = run.text.replace(key, value)
                    replaced_count[key] += 1
                    modified = True
                    run_level_replaced.add(key)
            if modified:
                self._apply_run_font(run, font_size=6 if apply_small_font else None)
        # 2단계: run 단위로 치환되지 않은 플레이스홀더가 남아있는지 확인
        remaining_text = "".join(run.text for run in runs)
        needs_full_replace = any(
            key in remaining_text and key not in run_level_replaced
            for key in replacements
        )
        if not needs_full_replace:
            return
        # 전체 텍스트를 합쳐서 치환 (플레이스홀더가 여러 run에 걸친 경우)
        # 첫 번째 run의 서식을 기준으로 보존
        first_run = runs[0]
        r_pr = first_run._r.find(qn("a:rPr"))
        original_sz = r_pr.attrib.get("sz") if r_pr is not None else None
        original_b = r_pr.attrib.get("b") if r_pr is not None else None
        replaced_text = remaining_text
        for key, value in replacements.items():
            if key in replaced_text:
                replaced_text = replaced_text.replace(key, value)
                replaced_count[key] += 1
        # 첫 번째 run에 전체 텍스트 설정, 나머지 비우기
        first_run.text = replaced_text
        for run in runs[1:]:
            run.text = ""
        # 폰트 적용 후 기존 서식 복원
        self._apply_run_font(first_run, font_size=6 if apply_small_font else None)
        if original_sz is not None:
            first_run._r.get_or_add_rPr().set("sz", original_sz)
        if original_b is not None:
            first_run._r.get_or_add_rPr().set("b", original_b)

    def _process_shape_recursive(
        self, shape, replacements: Dict[str, str], replaced_count: Dict[str, int], slide_index: int = -1
    ) -> None:
        """재귀적으로 shape 내부 텍스트 치환"""
        # 그룹 shape인 경우 내부 shape들을 재귀 처리
        if hasattr(shape, "shapes"):
            for sub_shape in shape.shapes:
                self._process_shape_recursive(sub_shape, replacements, replaced_count, slide_index)

        # 파워플래너 템플릿: 10~12페이지(0-based: 9, 10, 11) 요금표/데이터 테이블에 6pt 폰트 적용
        apply_small_font = slide_index in [9, 10, 11]

        # 텍스트 프레임이 있는 shape 처리
        if getattr(shape, "has_text_frame", False):
            for paragraph in shape.text_frame.paragraphs:
                self._replace_paragraph_runs(paragraph, replacements, replaced_count, apply_small_font)

        # 테이블이 있는 shape 처리
        if getattr(shape, "has_table", False):
            for row in shape.table.rows:
                for cell in row.cells:
                    for paragraph in cell.text_frame.paragraphs:
                        self._replace_paragraph_runs(paragraph, replacements, replaced_count, apply_small_font)

    def replace_text(self, pptx_path: Path, replacements: Dict[str, str]) -> Presentation:
        """PPT 파일의 모든 텍스트 플레이스홀더를 치환"""
        prs = Presentation(str(pptx_path))
        replaced_count = defaultdict(int)
        # 모든 슬라이드의 shape들을 순회하며 텍스트 치환
        for slide_idx, slide in enumerate(prs.slides):
            for shape in slide.shapes:
                self._process_shape_recursive(shape, replacements, replaced_count, slide_idx)
        return prs

    def replace_chart_titles(self, prs: Presentation, replacements: Dict[str, str]) -> Presentation:
        """차트 타이틀 텍스트에 포함된 플레이스홀더를 치환"""
        replaced_count = defaultdict(int)
        for slide in prs.slides:
            for shape in self._iter_shapes(slide.shapes):
                if not getattr(shape, "has_chart", False):
                    continue
                chart = shape.chart
                if not chart.has_title:
                    continue
                text_frame = chart.chart_title.text_frame
                if text_frame is None:
                    continue
                for paragraph in text_frame.paragraphs:
                    self._replace_paragraph_runs(paragraph, replacements, replaced_count)
        return prs

    @staticmethod
    def _normalize_chart_label(label: str) -> str:
        """차트 범례 텍스트 비교를 위한 정규화"""
        if label is None:
            return ""
        return (
            label.replace(" ", "")
            .replace("\n", "")
            .replace("(kWh)", "")
            .replace("%", "")
            .strip()
        )

    def _extract_series_name(self, ser_element) -> str:
        """시리즈 요소에서 텍스트 라벨을 추출"""
        if ser_element is None:
            return ""
        tx = ser_element.find(_chart_tag("tx"))
        if tx is None:
            return ""
        for node in tx.iter():
            if getattr(node, "tag", "") == _chart_tag("v"):
                return (node.text or "").strip()
        return ""

    def _update_series_name(self, ser_element, new_name: str) -> None:
        """시리즈의 표시 이름을 새로운 텍스트로 변경"""
        if not new_name or ser_element is None:
            return
        tx = ser_element.find(_chart_tag("tx"))
        if tx is None:
            return
        for node in tx.iter():
            if getattr(node, "tag", "") == _chart_tag("v"):
                node.text = new_name
        str_cache = None
        for node in tx.iter():
            if getattr(node, "tag", "") == _chart_tag("strCache"):
                str_cache = node
                break
        if str_cache is not None:
            pt_count = str_cache.find(_chart_tag("ptCount"))
            if pt_count is not None:
                pt_count.set("val", "1")

    @staticmethod
    def _format_chart_value(value) -> str:
        """차트 데이터에 기록할 문자열 포맷"""
        try:
            numeric = float(value)
        except (TypeError, ValueError):
            return str(value)
        if abs(numeric - round(numeric)) < 1e-6:
            return str(int(round(numeric)))
        return f"{numeric:.6f}"

    def _update_series_values(self, ser_element, values) -> None:
        """시리즈의 numCache 값을 주어진 리스트로 덮어씀"""
        if ser_element is None:
            return
        num_cache = None
        for node in ser_element.iter():
            if getattr(node, "tag", "") == _chart_tag("numCache"):
                num_cache = node
                break
        if num_cache is None:
            return
        pt_count = num_cache.find(_chart_tag("ptCount"))
        if pt_count is not None:
            pt_count.set("val", str(len(values)))
        for pt in list(num_cache.findall(_chart_tag("pt"))):
            num_cache.remove(pt)
        for idx, value in enumerate(values):
            pt = OxmlElement("c:pt")
            pt.set("idx", str(idx))
            val = OxmlElement("c:v")
            val.text = self._format_chart_value(value)
            pt.append(val)
            num_cache.append(pt)

    def update_primary_pie_chart(
        self,
        prs: Presentation,
        renewable_total: float,
        total_usage: float,
    ) -> Presentation:
        """신재생발전량 vs 전력사용량 도넛 차트를 최신 값으로 갱신"""

        if renewable_total is None or total_usage is None:
            return prs

        target_tokens = {
            self._normalize_chart_label("신재생발전량"),
            self._normalize_chart_label("전력사용량"),
        }

        for slide in prs.slides:
            for shape in self._iter_shapes(slide.shapes):
                if not getattr(shape, "has_chart", False):
                    continue
                chart = shape.chart
                if chart.chart_type not in {
                    XL_CHART_TYPE.DOUGHNUT,
                    XL_CHART_TYPE.DOUGHNUT_EXPLODED,
                }:
                    continue

                plot = chart.plots[0]
                try:
                    categories = [cat.label for cat in plot.categories]
                except AttributeError:
                    continue

                normalized = {self._normalize_chart_label(cat) for cat in categories}
                if normalized != target_tokens:
                    continue

                chart_data = ChartData()
                chart_data.categories = categories
                series_name = (
                    plot.series[0].name if plot.series and plot.series[0].name else "발전/사용"
                )
                values = []
                for label in categories:
                    text = self._normalize_chart_label(label)
                    if "신재생" in text or "발전" in text:
                        values.append(float(renewable_total))
                    else:
                        values.append(float(total_usage))
                chart_data.add_series(series_name, values)
                chart.replace_data(chart_data)
                return prs

        return prs

    def update_emission_pie_chart(
        self,
        prs: Presentation,
        reduction_value: float,
        emission_value: float,
    ) -> Presentation:
        """온실가스 감축/배출 도넛 차트를 최신 값으로 갱신"""

        if reduction_value is None or emission_value is None:
            return prs

        target_tokens = {
            self._normalize_chart_label("온실가스감축량"),
            self._normalize_chart_label("온실가스배출량"),
        }

        for slide in prs.slides:
            for shape in self._iter_shapes(slide.shapes):
                if not getattr(shape, "has_chart", False):
                    continue
                chart = shape.chart
                if chart.chart_type not in {
                    XL_CHART_TYPE.DOUGHNUT,
                    XL_CHART_TYPE.DOUGHNUT_EXPLODED,
                }:
                    continue

                plot = chart.plots[0]
                try:
                    categories = [cat.label for cat in plot.categories]
                except AttributeError:
                    continue

                normalized = {self._normalize_chart_label(cat) for cat in categories}
                if normalized != target_tokens:
                    continue

                chart_data = ChartData()
                chart_data.categories = categories
                series_name = (
                    plot.series[0].name if plot.series and plot.series[0].name else "감축/배출"
                )
                values = []
                for label in categories:
                    text = self._normalize_chart_label(label)
                    if "감축" in text:
                        values.append(float(reduction_value))
                    else:
                        values.append(float(emission_value))
                chart_data.add_series(series_name, values)
                chart.replace_data(chart_data)
                return prs

        return prs

    def update_expectation_chart(
        self,
        prs: Presentation,
        power_series: list[int],
        re100_series: list[int],
        carbon_series: list[int],
        total_series: list[int],
    ) -> Presentation:
        """기대효과(막대+라인) 조합 차트 값을 갱신."""

        if not (power_series and re100_series and carbon_series and total_series):
            return prs
        lengths = {len(power_series), len(re100_series), len(carbon_series), len(total_series)}
        if len(lengths) != 1:
            return prs

        for slide in prs.slides:
            for shape in self._iter_shapes(slide.shapes):
                if not getattr(shape, "has_chart", False):
                    continue
                chart = shape.chart
                if len(chart.plots) < 2:
                    continue

                bar_series_elements = [ser._element for ser in chart.plots[0].series]
                if len(bar_series_elements) != 1:
                    continue
                bar_name = self._extract_series_name(bar_series_elements[0])
                if self._normalize_chart_label(bar_name) not in {
                    self._normalize_chart_label("합계"),
                    self._normalize_chart_label("총합"),
                }:
                    continue

                line_series_elements = []
                for plot in chart.plots[1:]:
                    line_series_elements.extend([ser._element for ser in plot.series])

                mapping = {}
                for element in line_series_elements:
                    name = self._extract_series_name(element)
                    norm = self._normalize_chart_label(name)
                    if norm:
                        mapping[norm] = element

                if self._normalize_chart_label("전력부하") not in mapping:
                    continue
                if (
                    self._normalize_chart_label("RE100") not in mapping
                    and self._normalize_chart_label("re100") not in mapping
                ):
                    continue
                carbon_key = None
                for candidate in ["탄소저감금액", "탄소배출량", "잉여전력판매"]:
                    norm = self._normalize_chart_label(candidate)
                    if norm in mapping:
                        carbon_key = norm
                        break
                if not carbon_key:
                    continue

                self._update_series_values(bar_series_elements[0], total_series)
                self._update_series_values(
                    mapping[self._normalize_chart_label("전력부하")], power_series
                )

                re100_key = (
                    self._normalize_chart_label("RE100")
                    if self._normalize_chart_label("RE100") in mapping
                    else self._normalize_chart_label("re100")
                )
                self._update_series_values(mapping[re100_key], re100_series)

                carbon_element = mapping[carbon_key]
                self._update_series_values(carbon_element, carbon_series)
                self._update_series_name(carbon_element, "탄소저감금액")

                return prs

        return prs

    def _set_cell_text_color(self, cell, rgb_color: RGBColor) -> None:
        # 셀 내부 모든 텍스트 런의 색상을 지정된 RGB로 변경
        for paragraph in cell.text_frame.paragraphs:
            for run in paragraph.runs:
                run.font.color.rgb = rgb_color
                self._apply_run_font(run)

    def update_sale_ratio_text(self, prs: Presentation, ratio_text: str) -> Presentation:
        """템플릿에 하드코딩된 00.00% 판매 문구를 실제 비율로 교체."""

        def _replace_in_shape(shape, slide_index: int) -> None:
            if hasattr(shape, "shapes"):
                for sub_shape in shape.shapes:
                    _replace_in_shape(sub_shape, slide_index)
            if getattr(shape, "has_text_frame", False):
                # 10페이지와 14페이지(0-based: 9, 13)에서는 6pt 폰트 적용
                apply_small_font = slide_index in [9, 13]
                
                for paragraph in shape.text_frame.paragraphs:
                    # 각 run을 개별적으로 처리
                    for run in paragraph.runs:
                        if run.text:
                            original_text = run.text
                            if "판매" not in original_text or "%" not in original_text:
                                continue
                            
                            modified = False
                            # 플레이스홀더 치환
                            sale_placeholder = TEMPLATE_PLACEHOLDERS["SALE_PER"]
                            slae_placeholder = TEMPLATE_PLACEHOLDERS["SLAE_PER"]
                            if sale_placeholder in original_text or slae_placeholder in original_text:
                                run.text = original_text.replace(sale_placeholder, ratio_text).replace(
                                    slae_placeholder, ratio_text
                                )
                                modified = True
                            
                            # 하드코딩된 패턴 치환
                            candidates = [
                                (" 00.00% 판매", f" {ratio_text}% 판매"),
                                ("00.00% 판매", f"{ratio_text}% 판매"),
                            ]
                            for target, replacement in candidates:
                                if target in run.text:
                                    run.text = run.text.replace(target, replacement)
                                    modified = True
                            
                            # 폰트 설정 적용
                            if modified:
                                if apply_small_font:
                                    self._apply_run_font(run, font_size=6)
                                else:
                                    self._apply_run_font(run)

        for slide_idx, slide in enumerate(prs.slides):
            for shape in slide.shapes:
                _replace_in_shape(shape, slide_idx)
        return prs

    def _iter_shapes(self, container):
        for shape in container:
            yield shape
            if hasattr(shape, "shapes"):
                yield from self._iter_shapes(shape.shapes)

    def _absolute_position(self, shape):
        left = shape.left
        top = shape.top
        parent = getattr(shape, "_parent", None)
        while parent is not None:
            group_shape = getattr(parent, "parent", None)
            if getattr(group_shape, "left", None) is None:
                break
            left += group_shape.left
            top += group_shape.top
            parent = getattr(group_shape, "_parent", None)
        return left, top

    def replace_images(self, prs: Presentation, images: Dict[str, ImageFile]) -> Presentation:
        """템플릿에서 지정한 키(이름/Alt 텍스트/플레이스홀더)를 실제 이미지로 교체."""

        if not images:
            return prs

        lookup = dict(images)
        for key, value in images.items():
            lower = key.lower()
            if lower not in lookup:
                lookup[lower] = value

        # 설계/가배치 이미지 키 alias 정규화
        image_alias_group = (
            "image",
            "{image}",
            "layout_image",
            "{layout_image}",
            "expected_layout",
            "{expected_layout}",
        )
        canonical_image = next((lookup.get(alias) for alias in image_alias_group if alias in lookup), None)
        if canonical_image is not None:
            for alias in image_alias_group:
                lookup.setdefault(alias, canonical_image)

        def _normalize_tokens(value: str) -> list[str]:
            tokens = []
            if not value:
                return tokens
            stripped = value.strip()
            tokens.append(stripped)
            tokens.append(stripped.lower())
            if stripped.startswith("{") and stripped.endswith("}" ):
                inner = stripped[1:-1]
                tokens.append(inner)
                tokens.append(inner.lower())
            return tokens

        def _candidate_keys(shape) -> list[str]:
            keys: list[str] = []
            name = getattr(shape, "name", "") or ""
            keys.extend(_normalize_tokens(name))
            alt = getattr(shape, "alternative_text", "") or getattr(shape, "name_template", "") or ""
            keys.extend(_normalize_tokens(alt))
            if getattr(shape, "has_text_frame", False):
                # 일반 본문 텍스트(예: 제목)는 이미지 키로 오탐되지 않도록
                # 플레이스홀더 형태일 때만 후보에 포함한다.
                raw_text = (shape.text_frame.text or "").strip()
                if "{" in raw_text and "}" in raw_text:
                    keys.extend(_normalize_tokens(raw_text))
            return [k for k in keys if k]

        for slide in prs.slides:
            for shape in list(self._iter_shapes(slide.shapes)):
                target_key = None
                for candidate in _candidate_keys(shape):
                    if candidate in lookup:
                        target_key = candidate
                        break
                    lower = candidate.lower()
                    if lower in lookup:
                        target_key = lower
                        break
                if not target_key:
                    continue

                image_file = lookup[target_key]
                stream = BytesIO(image_file.content)
                abs_left, abs_top = self._absolute_position(shape)
                width, height = shape.width, shape.height

                sp_tree = shape._element.getparent()
                sp_tree.remove(shape._element)

                add_picture = getattr(slide.shapes, "add_picture")
                picture = add_picture(stream, abs_left, abs_top, width=width, height=height)
                picture.name = target_key
                picture.alternative_text = ""

        return prs

    def fill_table_with_20year_data(self, prs: Presentation, yearly_data_list, total_data):
        # 프레젠테이션 내 모든 슬라이드 순회
        for slide in prs.slides:
            for shape in slide.shapes:
                # 테이블이 아닌 shape 건너뜀
                if not shape.has_table:
                    continue
                table = shape.table
                
                # 테이블 헤더에서 각 컬럼의 의미를 파악해 인덱스 매핑
                col_mapping: Dict[str, int] = {}
                for row_idx in range(min(2, len(table.rows))):
                    for col_idx, cell in enumerate(table.rows[row_idx].cells):
                        text = cell.text.strip()
                        # 헤더 텍스트를 기준으로 컬럼 종류 판별
                        if "총 발전량" in text or "총발전량" in text:
                            col_mapping["generation"] = col_idx
                        elif "순 발전량" in text or "순발전량" in text:
                            col_mapping["usable"] = col_idx
                        elif "시스템" in text and "효율" in text:
                            col_mapping["efficiency"] = col_idx
                        elif "잉여" in text or "손실" in text:
                            col_mapping["loss"] = col_idx
                        elif "한전" in text and "전기" in text:
                            col_mapping["kepco"] = col_idx
                        elif "전기요금단가" in text or "요금단가" in text:
                            col_mapping["rate"] = col_idx
                        elif "리스" in text and "전기" in text:
                            col_mapping["lease"] = col_idx
                        elif "절감액" in text or "요금절감" in text:
                            col_mapping["savings"] = col_idx
                        elif "잔여발전량" in text or "잔여 발전량" in text:
                            col_mapping["residual"] = col_idx
                        elif "잔여" in text and "수익" in text:
                            col_mapping["surplus_revenue"] = col_idx
                        elif "합계" in text and "년" not in text:
                            col_mapping["total_benefit"] = col_idx
                
                # 매핑된 컬럼이 없으면 이 테이블은 건너뜀
                if not col_mapping:
                    continue

                # 데이터 입력 시작 행을 찾음 (보통 "1" 또는 "1년"으로 시작)
                data_start_row = None
                for row_idx, row in enumerate(table.rows):
                    cell_text = row.cells[0].text.strip()
                    if cell_text == "1" or "1년" in cell_text or cell_text.startswith("1"):
                        data_start_row = row_idx
                        break
                
                # 시작 행 못 찾으면 이 테이블 건너뜀
                if data_start_row is None:
                    continue

                # 연도별 데이터 각 행 채워넣음
                for i, data in enumerate(yearly_data_list):
                    row_idx = data_start_row + i
                    # 테이블 범위를 벗어나면 중단함
                    if row_idx >= len(table.rows):
                        break
                    row = table.rows[row_idx]
                    
                    # 각 컬럼에 해당하는 데이터 포맷팅해서 입력함
                    if "generation" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["generation"]],
                            f"{round(data['generation_capacity']):,}",
                        )
                    if "usable" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["usable"]],
                            f"{round(data['usable_generation']):,}",
                        )
                    if "efficiency" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["efficiency"]],
                            f"{data['efficiency']:.2f}",
                        )
                    if "loss" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["loss"]],
                            f"{round(data['surplus_loss']):,}",
                        )
                    if "kepco" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["kepco"]],
                            f"{round(data['kepco_cost']):,}",
                        )
                    if "rate" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["rate"]],
                            f"{round(data['electricity_rate_per_kwh']):,}",
                        )
                    if "lease" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["lease"]],
                            f"{round(data['lease_cost']):,}",
                        )
                    if "savings" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["savings"]],
                            f"{round(data['savings']):,}",
                        )
                    if "residual" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["residual"]],
                            f"{round(data['residual_generation']):,}",
                        )
                    if "surplus_revenue" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["surplus_revenue"]],
                            f"{round(data['surplus_revenue']):,}",
                        )
                    if "total_benefit" in col_mapping:
                        self._set_cell_text(
                            row.cells[col_mapping["total_benefit"]],
                            f"{round(data['total_benefit']):,}",
                        )

                # 합계 행을 찾음 (테이블 하단부터 역순 탐색)
                total_row_idx = None
                for row_idx in range(len(table.rows) - 1, -1, -1):
                    cell_text = table.rows[row_idx].cells[0].text.strip()
                    if "합계" in cell_text or "총" in cell_text or "{total" in cell_text:
                        total_row_idx = row_idx
                        break
                
                # 합계 행이 있으면 20년 누적 데이터를 입력하고 텍스트 색상을 흰색으로 변경함
                if total_row_idx is not None:
                    row = table.rows[total_row_idx]
                    if "generation" in col_mapping:
                        cell = row.cells[col_mapping["generation"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_generation_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "usable" in col_mapping:
                        cell = row.cells[col_mapping["usable"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_usable_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "loss" in col_mapping:
                        cell = row.cells[col_mapping["loss"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_surplus_loss_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "kepco" in col_mapping:
                        cell = row.cells[col_mapping["kepco"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_kepco_cost_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "lease" in col_mapping:
                        cell = row.cells[col_mapping["lease"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_lease_cost_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "savings" in col_mapping:
                        cell = row.cells[col_mapping["savings"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_savings_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "surplus_revenue" in col_mapping:
                        cell = row.cells[col_mapping["surplus_revenue"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_surplus_revenue_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
                    if "total_benefit" in col_mapping:
                        cell = row.cells[col_mapping["total_benefit"]]
                        self._set_cell_text(
                            cell,
                            f"{round(total_data['total_benefit_20years']):,}",
                            RGBColor(255, 255, 255),
                        )
        return prs

    def fill_hourly_rate_table(self, prs: Presentation) -> Presentation:
        """시간대별 요금표를 채워넣음"""
        # 모든 슬라이드 순회
        for slide in prs.slides:
            for shape in slide.shapes:
                # 테이블 아니면 건너뜀
                if not getattr(shape, "has_table", False):
                    continue
                table = shape.table
                
                # 월 이름과 컬럼 인덱스를 매핑함
                month_col_mapping = {}
                for row_idx in range(min(2, len(table.rows))):
                    for col_idx, cell in enumerate(table.rows[row_idx].cells):
                        cell_text = cell.text.strip()
                        # 영문 월 이름을 숫자로 변환하는 딕셔너리
                        month_names = {
                            "Jan": 1,
                            "Feb": 2,
                            "Mar": 3,
                            "Apr": 4,
                            "May": 5,
                            "Jun": 6,
                            "Jul": 7,
                            "Aug": 8,
                            "Sep": 9,
                            "Oct": 10,
                            "Nov": 11,
                            "Dec": 12,
                        }
                        # 셀 텍스트가 월 이름이면 매핑 추가
                        if cell_text in month_names:
                            month_col_mapping[month_names[cell_text]] = col_idx
                
                # 월 매핑 없으면 이 테이블 건너뜀
                if not month_col_mapping:
                    continue

                # 각 행을 순회하며 시간대별 요금 채움
                for row in table.rows:
                    first_cell = row.cells[0].text.strip()
                    # 시간 구간 표시가 없으면 건너뜀
                    if "-" not in first_cell and "~" not in first_cell:
                        continue
                    # 구분자를 찾아 시간 구간을 파싱함
                    separator = "-" if "-" in first_cell else "~"
                    parts = first_cell.split(separator)
                    if len(parts) < 2:
                        continue
                    # 시작 시간에서 숫자만 추출함
                    start_hour_str = re.sub(r"[^0-9]", "", parts[0])
                    if not start_hour_str:
                        continue
                    start_hour = int(start_hour_str)
                    
                    # 각 월의 해당 시간대 요금을 조회해 채움
                    for month, col_idx in month_col_mapping.items():
                        rate = self.tariff.get_hourly_rate(month, start_hour)
                        self._set_cell_text(row.cells[col_idx], f"{rate:.1f}")
        return prs

    def fill_rate_table(self, prs: Presentation) -> Presentation:
        """부하 유형별 계절별 요금표를 채워넣음"""
        all_load_types = set(constants.LoadType)
        all_seasons = set(constants.Season)

        # 모든 슬라이드를 순회함
        for slide in prs.slides:
            for shape in slide.shapes:
                # 테이블이 아니면 건너뜀
                if not getattr(shape, "has_table", False):
                    continue
                table = shape.table

                # 1) 행/열 교차형(부하 x 계절) 테이블 매핑
                row_mapping: Dict[constants.LoadType, int] = {}
                col_mapping: Dict[constants.Season, int] = {}
                for row_idx in range(len(table.rows)):
                    for col_idx, cell in enumerate(table.rows[row_idx].cells):
                        normalized = self._normalize_table_text(cell.text)
                        if not normalized:
                            continue

                        load_type = self._match_load_type(normalized)
                        if load_type:
                            row_mapping[load_type] = row_idx

                        season = self._match_season(normalized)
                        if season:
                            col_mapping[season] = col_idx

                # 교차형 구조를 찾은 경우 먼저 채움
                if (
                    set(row_mapping.keys()) == all_load_types
                    and set(col_mapping.keys()) == all_seasons
                    and len(set(row_mapping.values())) == len(all_load_types)
                    and len(set(col_mapping.values())) == len(all_seasons)
                ):
                    for load_type, row_idx in row_mapping.items():
                        for season, col_idx in col_mapping.items():
                            rate = self.tariff.rate_data[load_type][season]
                            self._set_cell_text(table.rows[row_idx].cells[col_idx], f"{rate:.1f}")
                    continue

                # 2) 행별 구조(계절 + 부하가 같은 행에 있고 우측 칸에 요금 기입)
                #    예: [여름철 ... 경부하 ... (빈칸)] -> 빈칸에 요금 채움
                for row in table.rows:
                    row_load_type = None
                    row_season = None
                    load_col_idx = None

                    for col_idx, cell in enumerate(row.cells):
                        normalized = self._normalize_table_text(cell.text)
                        if not normalized:
                            continue

                        load_type = self._match_load_type(normalized)
                        if load_type and row_load_type is None:
                            row_load_type = load_type
                            load_col_idx = col_idx

                        season = self._match_season(normalized)
                        if season and row_season is None:
                            row_season = season

                    if row_load_type is None or row_season is None:
                        continue

                    target_col_idx = self._find_rate_target_column(row.cells, load_col_idx)
                    if target_col_idx is None:
                        continue

                    rate = self.tariff.rate_data[row_load_type][row_season]
                    self._set_cell_text(row.cells[target_col_idx], f"{rate:.1f}")

        return prs

    def update_business_structure_highlight(
        self, prs: Presentation, total_watt_kw: float, annual_surplus_loss: float
    ) -> Presentation:
        """사업 구조 슬라이드에서 주황색 박스만 이동."""
        highlight_color = RGBColor(0xEC, 0x64, 0x28)
        from pptx.enum.dml import MSO_FILL

        def _contains_marker(slide) -> bool:
            for shape in self._iter_shapes(slide.shapes):
                if getattr(shape, "has_text_frame", False):
                    text_content = shape.text or ""
                    if any(marker in text_content for marker in ("①", "③", "④")):
                        return True
            return False

        target_slide = next((slide for slide in prs.slides if _contains_marker(slide)), None)
        if not target_slide:
            return prs

        highlight_shape = None
        for shape in self._iter_shapes(target_slide.shapes):
            name_contains_border = "테두리" in (shape.name or "")
            if name_contains_border:
                highlight_shape = shape
                break

        if highlight_shape is None:
            for shape in self._iter_shapes(target_slide.shapes):
                fill = getattr(shape, "fill", None)
                line = getattr(shape, "line", None)
                fill_matches = (
                    fill
                    and fill.type == MSO_FILL.SOLID
                    and getattr(fill, "fore_color", None)
                    and fill.fore_color.type
                    and getattr(fill.fore_color, "rgb", None) == highlight_color
                )
                line_matches = (
                    line
                    and line.color
                    and getattr(line.color, "rgb", None) == highlight_color
                )
                if fill_matches or line_matches:
                    highlight_shape = shape
                    break

        if highlight_shape is None:
            return prs

        surplus_threshold = 1.0
        has_surplus = annual_surplus_loss > surplus_threshold
        is_large_capacity = total_watt_kw >= 1000.0 - 1e-6

        target_label = "①"
        if has_surplus:
            target_label = "④" if is_large_capacity else "③"

        def _find_matching_table(slide, anchor):
            tables = [
                shape
                for shape in self._iter_shapes(slide.shapes)
                if getattr(shape, "has_table", False)
            ]
            if not tables:
                return None
            anchor_center_x = anchor.left + anchor.width // 2
            anchor_top = anchor.top

            def cost(tbl):
                center_x = tbl.left + tbl.width // 2
                return abs(center_x - anchor_center_x) + abs(tbl.top - anchor_top)

            return min(tables, key=cost)

        target_shape = None
        for shape in self._iter_shapes(target_slide.shapes):
            if not getattr(shape, "has_text_frame", False):
                continue
            text = shape.text or ""
            if target_label in text:
                target_shape = shape
                break

        if target_shape is None:
            return prs

        table_shape = _find_matching_table(target_slide, target_shape)

        PADDING_TOP = 80_000
        PADDING_LEFT = 60_000
        PADDING_RIGHT = 60_000
        PADDING_BOTTOM = 160_000

        if table_shape:
            left = min(target_shape.left, table_shape.left) - PADDING_LEFT
            top = min(target_shape.top - PADDING_TOP, table_shape.top - PADDING_TOP)
            right = max(
                target_shape.left + target_shape.width,
                table_shape.left + table_shape.width,
            ) + PADDING_RIGHT
            bottom = (
                max(target_shape.top + target_shape.height, table_shape.top + table_shape.height)
                + PADDING_BOTTOM
            )
            highlight_shape.left = max(0, left)
            highlight_shape.top = max(0, top)
            highlight_shape.width = max(1, right - left)
            highlight_shape.height = max(1, bottom - top)
        else:
            highlight_shape.left = target_shape.left
            highlight_shape.top = target_shape.top
            highlight_shape.width = target_shape.width
            highlight_shape.height = target_shape.height
        return prs

    @staticmethod
    def save_with_summary(
        prs: Presentation,
        export_dir: Path,
        base_filename: str,
        summary_payload: Dict[str, float],
    ) -> Tuple[ProposalSummaryDTO, Path]:
        # 출력 디렉토리가 없으면 생성함
        export_dir.mkdir(parents=True, exist_ok=True)
        # 타임스탬프를 포함한 파일명을 생성함
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        # 파일명에서 특수문자를 언더스코어로 치환함
        safe_name = re.sub(r"[^0-9A-Za-z가-힣_.-]+", "_", base_filename or "proposal")
        output_filename = f"proposal_{safe_name}_{timestamp}.pptx"
        output_path = export_dir / output_filename
        # PPT 파일 저장
        prs.save(str(output_path))

        # 재무 지표를 담은 요약 DTO 생성
        summary = ProposalSummaryDTO(
            total_savings_20y=int(summary_payload["total_savings_20years"]),
            surplus_revenue_20y=int(summary_payload["total_surplus_revenue_20years"]),
            total_benefit_20y=int(summary_payload["total_benefit_20years"]),
            average_rate=float(summary_payload["average_rate"]),
            total_usage=float(summary_payload["total_usage"]),
            sale_per=float(summary_payload.get("sale_per", 0.0)),
            ppt_filename=output_filename,
        )
        return summary, output_path
