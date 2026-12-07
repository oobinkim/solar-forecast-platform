"""생성된 PPT에서 차트 타이틀 확인"""
from pptx import Presentation
from pathlib import Path
import glob

# 최신 출력 PPT 찾기
candidates = sorted(glob.glob(r"C:\Users\dudgn\Downloads\proposal_*134447*.pptx"))
if not candidates:
    candidates = sorted(glob.glob(r"C:\Users\dudgn\Downloads\proposal_*20260305*.pptx"))
pptx_path = Path(candidates[-1])
print(f"파일: {pptx_path.name[:60]}...")

prs = Presentation(str(pptx_path))
print(f"슬라이드 수: {len(prs.slides)}")

# 모든 슬라이드에서 차트 타이틀 확인
for slide_idx, slide in enumerate(prs.slides):
    for shape_idx, shape in enumerate(slide.shapes):
        if getattr(shape, "has_chart", False):
            chart = shape.chart
            has_title = chart.has_title
            title_text = ""
            if has_title and chart.chart_title.text_frame:
                for para in chart.chart_title.text_frame.paragraphs:
                    title_text += "".join(r.text for r in para.runs)
            print(f"슬라이드 {slide_idx+1}, shape {shape_idx+1}: has_title={has_title}, title='{title_text[:60]}'")
        
        # 그룹 shape 내부 차트도 확인
        if hasattr(shape, "shapes"):
            for sub_idx, sub in enumerate(shape.shapes):
                if getattr(sub, "has_chart", False):
                    chart = sub.chart
                    has_title = chart.has_title
                    title_text = ""
                    if has_title and chart.chart_title.text_frame:
                        for para in chart.chart_title.text_frame.paragraphs:
                            title_text += "".join(r.text for r in para.runs)
                    print(f"슬라이드 {slide_idx+1}, shape {shape_idx+1} > sub {sub_idx}: has_title={has_title}, title='{title_text[:60]}'")
