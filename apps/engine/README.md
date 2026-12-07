# Solar Engine

NestJS 서버가 `runner.py`를 통해 직접 호출하는 순수 Python 엔진입니다.

## 남겨둔 구성

- `runner.py`: Nest가 stdin/stdout JSON으로 호출하는 단일 진입점
- `apps/solar/engine`: EFLH 계산 엔진
- `apps/solar/*.py`: 발전량 추정, 가배치 추정, 리스 비교 등 순수 서비스
- `apps/proposal/core`: PPT 제안서 생성 코어
- `requirements/`: Python 의존성
- `tests/`: runner 기반 검증

## 제거한 구성

- Django 엔트리포인트(`manage.py`, `config/`)
- Django/DRF API 레이어(`views.py`, `urls.py`, `serializers.py`, `apps.py`, `models.py`, `tests.py`)
- Celery/Redis/Gunicorn/Whitenoise 기반 실행 설정
- Django 전용 Docker 및 compose 설정

## 실행

```bash
cd apps/engine
python -m venv .venv
source .venv/bin/activate
pip install -r requirements/dev.txt
python runner.py
```

직접 실행 시 stdin으로 JSON payload를 넣어야 합니다.

```bash
echo '{"action":"solar_estimate","data":{"roof_area":120}}' | python runner.py
```

## 검증

```bash
pnpm --dir apps/engine test
pnpm --dir apps/engine lint
```
