SHELL := /bin/bash

.PHONY: install install-dev test test-cov lint run clean

install:
	@echo "기본 의존성 설치..."
	pip install -r requirements/base.txt

install-dev:
	@echo "개발 의존성 설치..."
	pip install -r requirements/dev.txt

test:
	pytest -c pytest.engine.ini tests -v

test-cov:
	pytest -c pytest.engine.ini tests --cov=runner --cov=apps.solar.engine --cov=apps.solar.services --cov=apps.solar.estimate_services --cov=apps.solar.layout_estimator --cov=apps.solar.lease_comparison_service --cov-report=html --cov-report=term

lint:
	flake8 runner.py apps/solar/engine apps/solar/constants.py apps/solar/services.py apps/solar/estimate_services.py apps/solar/layout_estimator.py apps/solar/lease_comparison_service.py tests --max-line-length=120
	mypy --config-file mypy.engine.ini runner.py apps/solar/engine apps/solar/constants.py apps/solar/services.py apps/solar/estimate_services.py apps/solar/layout_estimator.py apps/solar/lease_comparison_service.py tests

run:
	python runner.py

clean:
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete 2>/dev/null || true
	find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name "htmlcov" -exec rm -rf {} + 2>/dev/null || true
