"""전력 사용량 원본 파일을 로드하고 월·시간 기준으로 집계하는 모듈.

이 모듈은 15분 단위로 기록된 전력 사용량 데이터를 읽어들여
1시간 단위로 집계하고, 이를 다시 월별·시간대별로 정리하는 기능.
주로 태양광 발전 제안서 작성 시 고객의 전력 사용 패턴 분석
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Dict

import pandas as pd
from io import StringIO

from .dto import UsageFile


def _normalize_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    normalized = df.copy()
    normalized.columns = [str(col).strip() for col in normalized.columns]
    return normalized


def _is_time_like(value: object) -> bool:
    text = str(value).strip()
    return bool(re.fullmatch(r"\d{1,2}:\d{2}", text))


def _has_time_columns(df: pd.DataFrame) -> bool:
    return any(_is_time_like(col) for col in df.columns)


def _looks_like_proposal_index(df: pd.DataFrame) -> bool:
    columns = {str(col).strip() for col in df.columns}
    return {"파일명", "크기(KB)", "수정일"}.issubset(columns)


def _looks_like_monthly_payment_history(df: pd.DataFrame) -> bool:
    columns = {str(col).strip() for col in df.columns}
    required_columns = {
        "billing_year_month",
        "usage_period_start",
        "usage_period_end",
        "usage_kwh",
    }
    return required_columns.issubset(columns)


def _find_timestamp_column(df: pd.DataFrame) -> str | None:
    for col in df.columns:
        col_text = str(col).strip().lower()
        if col_text in {"timestamp", "datetime", "date_time", "time", "일시", "측정일시"}:
            return str(col)
    return None


def _find_load_column(df: pd.DataFrame, timestamp_column: str | None) -> str | None:
    for col in df.columns:
        if str(col) == str(timestamp_column):
            continue
        col_text = str(col).strip().lower()
        if col_text in {"load_kw", "load", "usage_kw", "usage_kwh", "kwh", "kw", "power_kw"}:
            return str(col)
    return None


def _looks_like_timestamp_series(df: pd.DataFrame) -> bool:
    timestamp_column = _find_timestamp_column(df)
    load_column = _find_load_column(df, timestamp_column)
    return timestamp_column is not None and load_column is not None


def _load_monthly_payment_history_usage(
    df: pd.DataFrame,
    usage_file_name: str,
) -> pd.DataFrame:
    normalized = df.copy()
    normalized["usage_kwh"] = pd.to_numeric(normalized["usage_kwh"], errors="coerce")
    normalized["usage_period_start"] = pd.to_datetime(
        normalized["usage_period_start"], errors="coerce"
    )
    normalized["usage_period_end"] = pd.to_datetime(
        normalized["usage_period_end"], errors="coerce"
    )

    if normalized["usage_period_start"].isna().all() or normalized["usage_period_end"].isna().all():
        raise ValueError(
            f"업로드한 파일 '{usage_file_name}'에서 유효한 사용 기간을 찾을 수 없습니다."
        )

    hourly_rows: list[Dict[str, float | pd.Timestamp]] = []

    for _, row in normalized.iterrows():
        total_usage = row.get("usage_kwh")
        period_start = row.get("usage_period_start")
        period_end = row.get("usage_period_end")

        if pd.isna(total_usage) or pd.isna(period_start) or pd.isna(period_end):
            continue

        days = (period_end.normalize() - period_start.normalize()).days + 1
        if days <= 0:
            continue

        daily_usage = float(total_usage) / days
        hourly_usage = daily_usage / 24.0

        current_date = period_start.normalize()
        last_date = period_end.normalize()
        while current_date <= last_date:
            hourly_row: Dict[str, float | pd.Timestamp] = {"date": current_date}
            for hour in range(1, 25):
                hourly_row[f"hour_{hour}"] = hourly_usage
            hourly_rows.append(hourly_row)
            current_date += pd.Timedelta(days=1)

    if not hourly_rows:
        raise ValueError(
            f"업로드한 파일 '{usage_file_name}'에서 유효한 월별 사용량 데이터를 찾을 수 없습니다."
        )

    return pd.DataFrame(hourly_rows)


def _promote_time_header_row(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return _normalize_dataframe(df)

    probe_limit = min(len(df), 10)
    for idx in range(probe_limit):
        row_values = [str(v).strip() for v in df.iloc[idx].tolist()]
        time_like_count = sum(1 for value in row_values if _is_time_like(value))
        if time_like_count >= 4:
            promoted = df.iloc[idx + 1 :].copy()
            promoted.columns = row_values
            return _normalize_dataframe(promoted.reset_index(drop=True))

    return _normalize_dataframe(df)


def _sheet_summary(name: str, df: pd.DataFrame) -> str:
    normalized = _normalize_dataframe(df)
    columns = [str(col).strip() for col in normalized.columns[:8]]
    first_rows = normalized.head(3).values.tolist()
    time_like_columns = sum(1 for col in normalized.columns if _is_time_like(col))
    time_like_cells = 0
    probe_limit = min(len(normalized), 10)
    for idx in range(probe_limit):
        row_values = [str(v).strip() for v in normalized.iloc[idx].tolist()]
        time_like_cells = max(time_like_cells, sum(1 for value in row_values if _is_time_like(value)))
    return (
        f"{name}: cols={columns}, time_cols={time_like_columns}, "
        f"max_time_cells_in_row={time_like_cells}, rows={first_rows}"
    )


def _select_usage_sheet(sheets: Dict[str, pd.DataFrame], fallback_name: str) -> pd.DataFrame:
    normalized_sheets = {
        name: _promote_time_header_row(df)
        for name, df in sheets.items()
        if isinstance(df, pd.DataFrame) and not df.empty
    }

    for _, df in normalized_sheets.items():
        if _has_time_columns(df):
            return df

    for name, df in normalized_sheets.items():
        if any("날짜" in str(col) or "date" in str(col).lower() for col in df.columns):
            return df

    if fallback_name in normalized_sheets:
        return normalized_sheets[fallback_name]

    if normalized_sheets:
        return next(iter(normalized_sheets.values()))

    raise ValueError("엑셀 파일에서 유효한 시트를 찾을 수 없습니다.")


def _open_usage_file(usage_file: UsageFile) -> pd.DataFrame:
    """파일 확장자에 맞춰 pandas DataFrame으로 읽음.
    
    CSV 또는 Excel 형식의 전력 사용량 파일을 열어 DataFrame으로 변환.
    CSV 파일의 경우 UTF-8 BOM 인코딩을 고려하여 읽음.
    
    Args:
        usage_file: 읽어올 사용량 파일 객체 (UsageFile DTO)
    
    Returns:
        pd.DataFrame: 파일 내용을 담은 DataFrame
    
    Raises:
        ValueError: 지원하지 않는 파일 형식인 경우 (.csv, .xlsx, .xls만 지원)
    """
    # 파일 확장자 추출 (소문자로 변환하여 대소문자 구분 제거)
    suffix = Path(usage_file.name).suffix.lower()
    # CSV 파일 처리: 여러 인코딩 시도
    if suffix == ".csv":
        encodings = ["utf-8-sig", "utf-8", "cp949", "euc-kr"]
        for encoding in encodings:
            try:
                return _normalize_dataframe(pd.read_csv(usage_file.open(), encoding=encoding))
            except UnicodeDecodeError:
                continue
        raise ValueError(f"CSV 파일 인코딩 오류: {usage_file.name}")
    
    # Excel 파일 처리: .xlsx 또는 .xls 형식 모두 지원
    if suffix in [".xlsx", ".xls"]:
        # .xls 파일은 xlrd 엔진, .xlsx 파일은 openpyxl 엔진 사용
        engine = "xlrd" if suffix == ".xls" else "openpyxl"
        try:
            sheets = pd.read_excel(usage_file.open(), engine=engine, sheet_name=None)
            if not sheets:
                raise ValueError("엑셀 파일에 읽을 수 있는 시트가 없습니다.")
            has_any_time_sheet = any(
                _has_time_columns(_promote_time_header_row(df))
                for df in sheets.values()
                if isinstance(df, pd.DataFrame) and not df.empty
            )
            if not has_any_time_sheet:
                summaries = " | ".join(
                    _sheet_summary(name, df)
                    for name, df in sheets.items()
                    if isinstance(df, pd.DataFrame) and not df.empty
                )
                raise ValueError(
                    f"업로드한 파일 '{usage_file.name}'에서 시간 데이터 컬럼을 찾을 수 없습니다. "
                    f"sheet_diagnostics={summaries}"
                )
            return _select_usage_sheet(sheets, fallback_name="Sheet1")
        except Exception as e:
            # .xls 파일이 손상되었거나 다른 형식일 경우
            if "Expected BOF record" in str(e) or "Unsupported format" in str(e):
                # 파일 내용을 확인하여 HTML인지 체크
                content = usage_file.open().read()
                if b'<html' in content.lower() or b'<table' in content.lower():
                    # HTML 테이블에서 데이터 추출 시도
                    try:
                        # pandas의 read_html로 테이블 추출
                        tables = pd.read_html(StringIO(content.decode('utf-8', errors='ignore')))
                        if tables:
                            # 첫 번째 테이블 사용
                            return _normalize_dataframe(tables[0])
                    except Exception:
                        pass
                
                # CSV로 읽기 시도 (여러 인코딩)
                encodings = ["utf-8-sig", "utf-8", "cp949", "euc-kr"]
                for encoding in encodings:
                    try:
                        usage_file.open().seek(0)  # 파일 포인터 초기화
                        return _normalize_dataframe(pd.read_csv(usage_file.open(), encoding=encoding))
                    except UnicodeDecodeError:
                        continue
                    except Exception:
                        continue
                raise ValueError(f"파일을 읽을 수 없습니다: {usage_file.name}")
            raise
    
    # 지원하지 않는 형식인 경우 예외 발생
    raise ValueError(f"지원하지 않는 파일 형식입니다: {usage_file.name}")


def _load_timestamp_series_usage(df: pd.DataFrame, usage_file_name: str) -> pd.DataFrame:
    timestamp_column = _find_timestamp_column(df)
    load_column = _find_load_column(df, timestamp_column)

    if not timestamp_column or not load_column:
        raise ValueError(
            f"업로드한 파일 '{usage_file_name}'에서 시계열 컬럼을 찾을 수 없습니다. "
            f"columns={list(df.columns)}"
        )

    normalized = df[[timestamp_column, load_column]].copy()
    normalized[timestamp_column] = pd.to_datetime(
        normalized[timestamp_column], errors="coerce"
    )
    normalized[load_column] = pd.to_numeric(normalized[load_column], errors="coerce")
    normalized = normalized.dropna(subset=[timestamp_column, load_column])

    if normalized.empty:
        raise ValueError(
            f"업로드한 파일 '{usage_file_name}'에서 유효한 시계열 사용량 데이터를 찾을 수 없습니다."
        )

    normalized["date"] = normalized[timestamp_column].dt.floor("D")
    normalized["hour_bucket"] = normalized[timestamp_column].dt.hour + 1

    daily_hourly = (
        normalized.groupby(["date", "hour_bucket"], as_index=False)[load_column]
        .sum()
    )

    pivoted = daily_hourly.pivot(
        index="date",
        columns="hour_bucket",
        values=load_column,
    ).fillna(0.0)

    for hour in range(1, 25):
        if hour not in pivoted.columns:
            pivoted[hour] = 0.0

    pivoted = pivoted.reindex(sorted(pivoted.columns), axis=1)
    pivoted.columns = [f"hour_{int(hour)}" for hour in pivoted.columns]
    pivoted = pivoted.reset_index()

    return pivoted


def load_usage_data(usage_file: UsageFile) -> pd.DataFrame:
    """15분 단위 데이터를 1시간 합계로 변환해 일자별 DataFrame 생성.
    
    전력 사용량 원본 파일은 보통 15분 간격으로 기록됨.
    이 함수는 각 시간대의 4개 구간(00분, 15분, 30분, 45분)을 합산하여
    1시간 단위 사용량으로 집계함.
    
    예시:
        - 1시: 00:15, 00:30, 00:45, 01:00 합계
        - 2시: 01:15, 01:30, 01:45, 02:00 합계
        - ...
        - 24시: 23:15, 23:30, 23:45, 24:00(00:00) 합계
    
    Args:
        usage_file: 15분 단위 사용량 데이터가 담긴 파일 객체
    
    Returns:
        pd.DataFrame: 일자별로 hour_1 ~ hour_24 컬럼을 가진 DataFrame
            - date: 날짜 정보
            - hour_1 ~ hour_24: 각 시간대별 전력 사용량 합계 (kWh)
    
    Raises:
        ValueError: 시간 데이터 컬럼을 찾을 수 없는 경우
    """
    # 파일을 DataFrame으로 읽어오기
    df = _promote_time_header_row(_open_usage_file(usage_file))

    if _looks_like_proposal_index(df):
        raise ValueError(
            f"업로드한 파일 '{usage_file.name}'은 사용량 원본이 아니라 제안서 목록 파일입니다. "
            "시간 컬럼(예: 00:15, 00:30, 01:00)이 있는 전력 사용량 파일을 업로드해주세요."
        )

    if _looks_like_monthly_payment_history(df):
        return _load_monthly_payment_history_usage(df, usage_file.name)

    if _looks_like_timestamp_series(df):
        return _load_timestamp_series_usage(df, usage_file.name)
    
    # 시간 정보가 포함된 컬럼 찾기 (컬럼명에 ":"가 포함된 경우, 예: "00:15", "01:30")
    time_columns = [col for col in df.columns if ":" in str(col)]
    if not time_columns:
        raise ValueError(
            f"업로드한 파일 '{usage_file.name}'에서 시간 데이터 컬럼을 찾을 수 없습니다. "
            f"columns={list(df.columns)} preview={df.head(3).to_dict(orient='records')}"
        )

    # 일자별로 시간대별 사용량을 집계할 리스트
    hourly_rows: list[Dict[str, float]] = []
    
    # 원본 데이터의 각 행(일자)을 순회하며 처리
    for idx, row in df.iterrows():
        # 하루 24시간의 사용량을 저장할 딕셔너리
        daily_usage: Dict[str, float] = {}
        
        # 1시부터 24시까지 각 시간대 처리
        for hour in range(1, 25):
            hour_sum = 0.0  # 해당 시간대의 15분 단위 데이터 합계
            count = 0  # 유효한 데이터 개수 (결측치 제외)
            
            # 모든 시간 컬럼을 순회하며 해당 시간대의 데이터 찾기
            for col in time_columns:
                col_str = str(col)
                try:
                    # 컬럼명을 "HH:MM" 형식으로 파싱
                    parts = col_str.split(":")
                    col_hour = int(parts[0])  # 시간 부분
                    col_minute = int(parts[1])  # 분 부분
                except Exception:
                    # 파싱 실패 시 해당 컬럼 건너뛰기
                    continue
                
                # 1시는 특별 처리: 00:15, 00:30, 00:45, 01:00을 합산
                if hour == 1:
                    candidates = [(0, 15), (0, 30), (0, 45), (1, 0)]
                else:
                    # 나머지 시간대: (이전시간):15, :30, :45, (현재시간):00을 합산
                    # 예: 2시 = 01:15, 01:30, 01:45, 02:00
                    candidates = [
                        (hour - 1, 15),
                        (hour - 1, 30),
                        (hour - 1, 45),
                        (hour, 0),
                    ]
                
                # 현재 컬럼이 해당 시간대에 속하는지 확인
                if (col_hour, col_minute) in candidates:
                    value = row[col]
                    # 결측치가 아닌 경우에만 합산
                    if pd.notna(value):
                        hour_sum += float(value)
                        count += 1
            
            # 해당 시간대의 합계를 저장 (데이터가 없으면 0.0)
            daily_usage[f"hour_{hour}"] = hour_sum if count > 0 else 0.0

        # 날짜 컬럼 추출 (컬럼명에 "날짜" 또는 "date"가 포함된 경우)
        date_value = None
        for col in df.columns:
            if "날짜" in str(col) or "date" in str(col).lower():
                date_value = row[col]
                break
        
        # 날짜 컬럼이 없으면 DataFrame의 인덱스를 날짜로 사용
        if date_value is None:
            date_value = idx
        
        daily_usage["date"] = date_value
        hourly_rows.append(daily_usage)

    # 집계된 데이터를 DataFrame으로 변환하여 반환
    return pd.DataFrame(hourly_rows)


def aggregate_monthly_hourly_usage(usage_df: pd.DataFrame) -> Dict[int, Dict[int, float]]:
    """일자별 데이터를 월·시간 딕셔너리로 집계.
    
    load_usage_data로 생성된 일자별 시간대별 사용량 DataFrame을
    월별로 그룹화하여 각 월의 시간대별 총 사용량을 계산함.
    
    예시:
        1월 전체의 1시 사용량 = 1월 모든 날짜의 hour_1 합계
        1월 전체의 2시 사용량 = 1월 모든 날짜의 hour_2 합계
        ...
    
    Args:
        usage_df: load_usage_data가 반환한 일자별 시간대별 사용량 DataFrame
    
    Returns:
        Dict[int, Dict[int, float]]: 2단계 중첩 딕셔너리
            - 1단계 키: 월 (1~12)
            - 2단계 키: 시간 (1~24)
            - 값: 해당 월의 해당 시간대 총 사용량 (kWh)
        
        예: {1: {1: 1234.5, 2: 2345.6, ...}, 2: {1: 987.6, ...}, ...}
    """
    # 월별·시간대별 사용량을 저장할 딕셔너리 초기화
    monthly_hourly: Dict[int, Dict[int, float]] = {}

    # date 컬럼이 있으면 인덱스로 설정
    if "date" in usage_df.columns:
        usage_df = usage_df.set_index("date")

    # 인덱스가 날짜 형식이 아니면 변환
    if not isinstance(usage_df.index, pd.DatetimeIndex):
        try:
            # "YYYY.MM.DD" 형식으로 파싱 시도
            usage_df.index = pd.to_datetime(usage_df.index, format="%Y.%m.%d")
        except Exception:
            # 실패하면 pandas의 자동 파싱 사용
            usage_df.index = pd.to_datetime(usage_df.index)

    # 1월부터 12월까지 각 월 처리
    for month in range(1, 13):
        monthly_hourly[month] = {}
        
        # 해당 월에 속하는 데이터만 필터링
        month_data = usage_df[usage_df.index.month == month]
        
        # 해당 월의 데이터가 없는 경우 모든 시간대를 0으로 초기화
        if len(month_data) == 0:
            for hour in range(1, 25):
                monthly_hourly[month][hour] = 0.0
            continue

        # 1시부터 24시까지 각 시간대의 월간 합계 계산
        for hour in range(1, 25):
            col_name = f"hour_{hour}"
            # 해당 시간대 컬럼의 모든 값을 합산 (컬럼이 없으면 0)
            monthly_hourly[month][hour] = float(month_data.get(col_name, 0).sum())

    return monthly_hourly
