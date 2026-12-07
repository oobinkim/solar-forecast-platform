# Stage 1: 개발 환경 (빌드용)
FROM node:20-alpine AS builder

# 빌드 인자
ARG VITE_NPM_TOKEN
ARG VITE_NAVER_API
ARG VITE_NAVER_SUBMODULES

# 환경 변수 설정
ENV VITE_NPM_TOKEN=$VITE_NPM_TOKEN
ENV VITE_NAVER_API=$VITE_NAVER_API
ENV VITE_NAVER_SUBMODULES=$VITE_NAVER_SUBMODULES

WORKDIR /app

# .npmrc 설정 (GitHub Packages 인증)
COPY .npmrc ./

# 의존성 설치
COPY package*.json ./
RUN npm ci --ignore-scripts

# 디자인 시스템 복사 (형제 디렉토리)
COPY design-system ./design-system

# 소스 코드 복사
COPY . .

# .env.production 파일 생성 및 치환
RUN echo "VITE_NAVER_API=${VITE_NAVER_API}" > .env.production && \
    echo "VITE_NAVER_SUBMODULES=${VITE_NAVER_SUBMODULES}" >> .env.production

# 빌드 실행 (패키지 유지)
RUN npm run build

# 빌드 후 패키지 삭제 (React 중복 방지)
RUN npm uninstall @solarteq/design-system && rm -rf node_modules/@solarteq

# Stage 2: 운영 환경 (Nginx)
FROM nginx:alpine AS production

# 빌드된 파일 복사
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx 설정 복사
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
