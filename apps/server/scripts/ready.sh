#!/bin/bash
set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}→ [server] 초기 설정 시작...${NC}"

# 1. 의존성 설치
echo "  의존성 설치 중..."
npm install

# 2. 환경 변수 파일
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo -e "  ${YELLOW}.env.example → .env.local 복사 완료 (JUSO_API_KEY 등 값을 확인해주세요)${NC}"
else
  echo "  .env.local 이미 존재"
fi

# 3. Prisma 클라이언트 생성
echo "  Prisma 클라이언트 생성 중..."
npm run db:generate

# 4. DB 스키마 적용
echo "  DB 스키마 적용 중..."
npm run db:push

echo -e "${GREEN}✓ [server] 준비 완료${NC}"
