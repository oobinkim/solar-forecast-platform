#!/bin/bash
set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}→ [engine] 초기 설정 시작...${NC}"

# 1. Python 버전 확인
if command -v python3.11 &>/dev/null; then
  PYTHON=python3.11
elif command -v python3 &>/dev/null; then
  PYTHON=python3
  echo -e "  ${YELLOW}python3.11 없음 → $(python3 --version) 사용${NC}"
else
  echo -e "  ${RED}Python3 를 찾을 수 없습니다. Python 3.11+ 설치 후 다시 실행해주세요.${NC}"
  exit 1
fi

# 2. 가상환경 생성
if [ ! -d .venv ]; then
  echo "  가상환경(.venv) 생성 중... ($PYTHON)"
  $PYTHON -m venv .venv
else
  echo "  .venv 이미 존재"
fi

# 3. 의존성 설치
echo "  pip 패키지 설치 중 (requirements/dev.txt)..."
.venv/bin/pip install --quiet --upgrade pip
.venv/bin/pip install --quiet -r requirements/dev.txt

echo -e "${GREEN}✓ [engine] 준비 완료${NC}"
echo -e "  실행 예시: source apps/engine/.venv/bin/activate && python runner.py"
