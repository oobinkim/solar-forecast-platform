#!/bin/bash
set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}→ [client] 초기 설정 시작...${NC}"

# .env 파일 확인
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    echo -e "  ${YELLOW}.env.example → .env 복사 완료 (VITE_NAVER_API 값을 채워주세요)${NC}"
  else
    cat > .env << 'EOF'
VITE_NAVER_API=""
VITE_NAVER_SUBMODULES="geocoder,drawing"
VITE_USE_MSW=false
VITE_ANALYZE=false
EOF
    echo -e "  ${YELLOW}.env 생성 완료 (VITE_NAVER_API 값을 채워주세요)${NC}"
  fi
else
  echo "  .env 이미 존재"
fi

if [ -d "node_modules/@solarteq/design-system" ]; then
  echo -e "  ${GREEN}@solarteq/design-system 설치 확인${NC}"
else
  echo -e "  ${YELLOW}@solarteq/design-system 이 아직 설치되지 않았습니다.${NC}"
  echo -e "  ${YELLOW}워크스페이스 루트에서 VITE_NPM_TOKEN을 export 한 뒤 pnpm install 을 실행하세요.${NC}"
fi

echo -e "${GREEN}✓ [client] 준비 완료${NC}"
