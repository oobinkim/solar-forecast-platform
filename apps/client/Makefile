SHELL := /bin/bash

.PHONY: install install-dev build up down test clean lint check

# 기본값
ENV_FILE ?= .env.local

# 의존성 설치
install:
	@echo "📦 프로덕션 의존성 설치..."
	npm install

install-dev:
	@echo "🛠️ 개발 의존성 설치..."
	npm install --include=dev

# 빌드
build:
	@echo "🏗️ 프로덕션 빌드..."
	npm run build

# Docker 관련 명령어
up:
	@echo "🚀 Docker 컨테이너 시작..."
	docker-compose up --build -d

down:
	@echo "🛑 Docker 컨테이너 중지..."
	docker-compose down

logs:
	@echo "📋 Docker 로그 보기..."
	docker-compose logs -f

# 이미지 빌드
build-image:
	@echo "🐳 Docker 이미지 빌드..."
	docker build -t solarteq-frontend:latest .

# 테스트
test:
	@echo "✅ 테스트 실행..."
	npm run test

# 코드 품질
lint:
	@echo "🔍 Lint 실행..."
	npm run lint

check:
	@echo "🔍 Lint, 타입체크, 테스트 실행..."
	npm run check

# 정리
clean:
	@echo "🧹 정리..."
	rm -rf dist
	rm -rf node_modules/.cache
	docker system prune -f

# 배포 관련
deploy-dev:
	@echo "🚀 개발 환경 배포..."
	./scripts/deploy-dev.sh

deploy-prod:
	@echo "🚀 프로덕션 배포..."
	./scripts/deploy-prod.sh

# Blue-Green 배포
deploy-blue:
	@echo "🔵 Blue 환경 배포..."
	docker-compose -f docker-compose.blue.yml up --build -d

deploy-green:
	@echo "🟢 Green 환경 배포..."
	docker-compose -f docker-compose.green.yml up --build -d

# 상태 확인
status:
	@echo "📊 상태 확인..."
	docker-compose ps

# 도움말
help:
	@echo "사용 가능한 명령어:"
	@echo "  install      - 의존성 설치"
	@echo "  build        - 프로덕션 빌드"
	@echo "  up           - Docker 시작"
	@echo "  down         - Docker 중지"
	@echo "  test         - 테스트 실행"
	@echo "  lint         - Lint 실행"
	@echo "  check        - Lint, 타입체크, 테스트"
	@echo "  clean        - 정리"
	@echo "  deploy-blue  - Blue 환경 배포"
	@echo "  deploy-green - Green 환경 배포"
