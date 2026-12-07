# CI/CD 범용 템플릿 가이드

## 🎯 개요

프론트엔드/백엔드 프로젝트에서 범용적으로 사용할 수 있는 CI/CD 템플릿입니다. 변수를 통해 어떤 프로젝트든 적용할 수 있습니다.

## 📋 변수 목록

### 🔧 기본 설정 변수
| 변수명 | 설명 | 예시 |
|--------|------|------|
| `{PROJECT_NAME}` | 프로젝트 이름 | `solarteq-insight` |
| `{REPO_URL}` | GitHub 레포지토리 URL | `Solarteq/SolarteqInsightFE` |
| `{BRANCH_MAIN}` | 메인 브랜치 | `main` |
| `{BRANCH_DEV}` | 개발 브랜치 | `dev` |
| `{EC2_HOST}` | EC2 서버 IP | `43.203.113.132` |
| `{EC2_USER}` | EC2 사용자 | `ubuntu` |

### 🐳 Docker 변수
| 변수명 | 설명 | 예시 |
|--------|------|------|
| `{DOCKER_REGISTRY}` | Docker 레지스트리 | `your-registry.com` |
| `{IMAGE_NAME}` | 이미지 이름 | `frontend` |
| `{BLUE_PORT}` | Blue 포트 | `8080` |
| `{GREEN_PORT}` | Green 포트 | `8081` |
| `{EXTERNAL_PORT}` | 외부 접속 포트 | `80` |

### 🔐 Secrets 변수
| 변수명 | 설명 | 예시 |
|--------|------|------|
| `{SECRET_NPM_TOKEN}` | NPM 토큰 | `VITE_NPM_TOKEN` |
| `{SECRET_API_KEY}` | API 키 | `VITE_NAVER_API` |
| `{SECRET_API_SUBMODULES}` | 서브모듈 키 | `VITE_NAVER_SUBMODULES` |
| `{SECRET_EC2_KEY}` | EC2 SSH 키 | `EC2_KEY` |

### 🔧 워크플로우 설정 변수
| 변수명 | 설명 | 예시 |
|--------|------|------|
| `{WORKFLOW_NAME}` | 워크플로우 이름 | `Frontend Blue-Green Deploy` |
| `{WORKFLOW_PATH}` | 체크아웃 경로 | `frontend` |
| `{DEPLOY_PATH}` | 배포 경로 | `/home/ubuntu/{PROJECT_NAME}` |

---

## 🟦 프론트엔드 Blue-Green 템플릿

### 1. docker-compose.frontend.blue.yml
```yaml
version: "3.9"

services:
  {PROJECT_NAME}-frontend:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        {SECRET_NPM_TOKEN}: ${{{SECRET_NPM_TOKEN}}}
        {SECRET_API_KEY}: ${{{SECRET_API_KEY}}}
        {SECRET_API_SUBMODULES}: ${{{SECRET_API_SUBMODULES}}}
    container_name: {PROJECT_NAME}-frontend-blue
    ports:
      - "{BLUE_PORT}:80"
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - DEPLOY_ENV=blue
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    networks:
      - {PROJECT_NAME}-network

networks:
  {PROJECT_NAME}-network:
    driver: bridge
```

### 2. docker-compose.frontend.green.yml
```yaml
version: "3.9"

services:
  {PROJECT_NAME}-frontend:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        {SECRET_NPM_TOKEN}: ${{{SECRET_NPM_TOKEN}}}
        {SECRET_API_KEY}: ${{{SECRET_API_KEY}}}
        {SECRET_API_SUBMODULES}: ${{{SECRET_API_SUBMODULES}}}
    container_name: {PROJECT_NAME}-frontend-green
    ports:
      - "{GREEN_PORT}:80"
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - DEPLOY_ENV=green
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    networks:
      - {PROJECT_NAME}-network

networks:
  {PROJECT_NAME}-network:
    driver: bridge
```

### 3. deploy-compose.yml (Dev 환경)
```yaml
name: {PROJECT_NAME} Frontend Blue-Green Deploy (Dev)

on:
  push:
    branches: [{BRANCH_DEV}]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          path: {PROJECT_NAME}
          token: ${{ secrets.GITHUB_TOKEN }}

      - name: Deploy to EC2 (Blue-Green Zero Downtime)
        uses: appleboy/ssh-action@v1.0.0
        with:
          host: {EC2_HOST}
          username: {EC2_USER}
          key: ${{ secrets.{SECRET_EC2_KEY} }}
          script: |
            cd /home/ubuntu/{PROJECT_NAME}

            # 최신 코드 가져오기
            git pull origin {BRANCH_DEV}

            # 환경 변수 설정
            export {SECRET_NPM_TOKEN}=${{ secrets.{SECRET_NPM_TOKEN} }}
            export {SECRET_API_KEY}=${{ secrets.{SECRET_API_KEY} }}
            export {SECRET_API_SUBMODULES}=${{ secrets.{SECRET_API_SUBMODULES} }}

            echo "=== {PROJECT_NAME} Blue-Green Deployment Started ==="

            # 현재 실행 중인 컨테이너 확인
            if docker ps --format "table {{.Names}}" | grep -q "{PROJECT_NAME}-frontend-blue"; then
              CURRENT="blue"
              NEXT="green"
              CURRENT_PORT="{BLUE_PORT}"
              NEXT_PORT="{GREEN_PORT}"
            elif docker ps --format "table {{.Names}}" | grep -q "{PROJECT_NAME}-frontend-green"; then
              CURRENT="green"
              NEXT="blue"
              CURRENT_PORT="{GREEN_PORT}"
              NEXT_PORT="{BLUE_PORT}"
            else
              CURRENT=""
              NEXT="blue"
              CURRENT_PORT=""
              NEXT_PORT="{BLUE_PORT}"
            fi

            echo "Current: $CURRENT, Next: $NEXT"
            echo "Current Port: $CURRENT_PORT, Next Port: $NEXT_PORT"

            # 다음 환경에 빌드 및 배포
            echo "Building and deploying to $NEXT environment..."
            docker-compose -f docker-compose.frontend.${NEXT}.yml up --build -d

            # Health Check
            echo "Waiting for new container to be healthy..."
            for i in {1..12}; do
              if docker ps --format "table {{.Names}}\t{{.Status}}" | grep "{PROJECT_NAME}-frontend-${NEXT}" | grep -q "healthy"; then
                echo "✅ New container is healthy!"
                break
              fi
              echo "Checking health... ($i/12)"
              sleep 10
            done

            # Nginx 프록시 설정 업데이트
            echo "Updating Nginx proxy to port $NEXT_PORT..."
            
            if [ -f "/etc/nginx/sites-available/{PROJECT_NAME}" ]; then
              sudo sed -i "s|proxy_pass http://127.0.0.1:808[01];|proxy_pass http://127.0.0.1:$NEXT_PORT;|" /etc/nginx/sites-available/{PROJECT_NAME}
            elif [ -f "/etc/nginx/sites-enabled/default" ]; then
              sudo sed -i "s|proxy_pass http://127.0.0.1:808[01];|proxy_pass http://127.0.0.1:$NEXT_PORT;|" /etc/nginx/sites-enabled/default
            else
              sudo tee /etc/nginx/sites-available/{PROJECT_NAME} > /dev/null << EOL
server {
    listen {EXTERNAL_PORT};
    server_name _;
    
    location / {
        proxy_pass http://127.0.0.1:$NEXT_PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}
EOL
              sudo ln -sf /etc/nginx/sites-available/{PROJECT_NAME} /etc/nginx/sites-enabled/
              sudo rm -f /etc/nginx/sites-enabled/default
            fi

            sudo nginx -t
            if [ $? -eq 0 ]; then
              sudo systemctl reload nginx
              echo "✅ Nginx reloaded successfully"
            else
              echo "❌ Nginx configuration error!"
              exit 1
            fi

            # 이전 컨테이너 중지
            if [ "$CURRENT" != "" ]; then
              echo "Stopping old container {PROJECT_NAME}-frontend-${CURRENT}..."
              docker-compose -f docker-compose.frontend.${CURRENT}.yml down
            fi

            docker image prune -f

            echo "=== Blue-Green Deployment Completed ==="
            echo "✅ Active container: {PROJECT_NAME}-frontend-${NEXT} on port $NEXT_PORT"
            echo "🌐 Access via: http://{EC2_HOST}"
            
            docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

---

## 🟩 백엔드 Blue-Green 템플릿

### 1. docker-compose.blue.yml
```yaml
version: '3.8'

services:
  {PROJECT_NAME}-backend:
    build: .
    container_name: {PROJECT_NAME}-blue
    ports:
      - "{BLUE_PORT}:8000"
    environment:
      - ENV=production
      - DEPLOY_ENV=blue
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health/"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    networks:
      - {PROJECT_NAME}-network

  {PROJECT_NAME}-db:
    image: mysql:8.0
    container_name: {PROJECT_NAME}-db-blue
    environment:
      - MYSQL_ROOT_PASSWORD=${{MYSQL_ROOT_PASSWORD}}
      - MYSQL_DATABASE=${{MYSQL_DATABASE}}
      - MYSQL_USER=${{MYSQL_USER}}
      - MYSQL_PASSWORD=${{MYSQL_PASSWORD}}
    volumes:
      - db_blue_data:/var/lib/mysql
    networks:
      - {PROJECT_NAME}-network

volumes:
  db_blue_data:

networks:
  {PROJECT_NAME}-network:
    driver: bridge
```

### 2. docker-compose.green.yml
```yaml
version: '3.8'

services:
  {PROJECT_NAME}-backend:
    build: .
    container_name: {PROJECT_NAME}-green
    ports:
      - "{GREEN_PORT}:8000"
    environment:
      - ENV=production
      - DEPLOY_ENV=green
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health/"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    networks:
      - {PROJECT_NAME}-network

  {PROJECT_NAME}-db:
    image: mysql:8.0
    container_name: {PROJECT_NAME}-db-green
    environment:
      - MYSQL_ROOT_PASSWORD=${{MYSQL_ROOT_PASSWORD}}
      - MYSQL_DATABASE=${{MYSQL_DATABASE}}
      - MYSQL_USER=${{MYSQL_USER}}
      - MYSQL_PASSWORD=${{MYSQL_PASSWORD}}
    volumes:
      - db_green_data:/var/lib/mysql
    networks:
      - {PROJECT_NAME}-network

volumes:
  db_green_data:

networks:
  {PROJECT_NAME}-network:
    driver: bridge
```

### 3. backend-deploy.yml
```yaml
name: {PROJECT_NAME} Backend Blue-Green Deploy

on:
  push:
    branches: [{BRANCH_MAIN}]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Deploy to EC2 (Blue-Green)
        uses: appleboy/ssh-action@v1.0.0
        with:
          host: {EC2_HOST}
          username: {EC2_USER}
          key: ${{ secrets.{SECRET_EC2_KEY} }}
          script: |
            cd /home/ubuntu/{PROJECT_NAME}

            git pull origin {BRANCH_MAIN}

            echo "=== {PROJECT_NAME} Backend Blue-Green Deployment ==="

            # 현재 환경 확인
            if docker ps | grep -q "{PROJECT_NAME}-blue"; then
              CURRENT="blue"
              NEXT="green"
              CURRENT_PORT="{BLUE_PORT}"
              NEXT_PORT="{GREEN_PORT}"
            elif docker ps | grep -q "{PROJECT_NAME}-green"; then
              CURRENT="green"
              NEXT="blue"
              CURRENT_PORT="{GREEN_PORT}"
              NEXT_PORT="{BLUE_PORT}"
            else
              CURRENT=""
              NEXT="blue"
              CURRENT_PORT=""
              NEXT_PORT="{BLUE_PORT}"
            fi

            echo "Deploying to $NEXT environment..."

            # 다음 환경 배포
            docker-compose -f docker-compose.${NEXT}.yml up -d --build

            # Health Check
            sleep 60
            if curl -f http://localhost:$NEXT_PORT/health/; then
              echo "✅ Health check passed"
            else
              echo "❌ Health check failed"
              exit 1
            fi

            # Nginx 전환
            sudo sed -i "s|:{CURRENT_PORT}|:{NEXT_PORT}|" /etc/nginx/sites-enabled/{PROJECT_NAME}
            sudo nginx -t && sudo systemctl reload nginx

            # 이전 환경 정리
            if [ "$CURRENT" != "" ]; then
              docker-compose -f docker-compose.${CURRENT}.yml down
            fi

            echo "✅ Deployment completed: {PROJECT_NAME}-${NEXT}"
```

---

## 🔧 사용 방법

### 1. 변수 치환
```bash
# 프론트엔드 예시
PROJECT_NAME=solarteq-insight
REPO_URL=Solarteq/SolarteqInsightFE
BRANCH_MAIN=main
BRANCH_DEV=dev
EC2_HOST=43.203.113.132
BLUE_PORT=8080
GREEN_PORT=8081
SECRET_NPM_TOKEN=VITE_NPM_TOKEN
SECRET_API_KEY=VITE_NAVER_API
SECRET_API_SUBMODULES=VITE_NAVER_SUBMODULES
SECRET_EC2_KEY=EC2_KEY
```

### 2. 검색 및 치환
```bash
# VS Code에서
Ctrl+H → {PROJECT_NAME} → solarteq-insight
Ctrl+H → {BLUE_PORT} → 8080
Ctrl+H → {EC2_HOST} → 43.203.113.132
Ctrl+H → {SECRET_NPM_TOKEN} → VITE_NPM_TOKEN
```

### 3. 적용 순서
1. 기본 설정 변수 치환
2. Docker 변수 치환
3. Secrets 변수 치환
4. 워크플로우 설정 변수 치환
5. 프로젝트 특정 설정 추가

---

## 📝 중요 팁

### ⚠️ 워크플로우 중복 방지
```yaml
# ❌ 중복 실행 (피해야 함)
on:
  push:
    branches: [main]  # deploy.yml
    branches: [main]  # deploy-compose.yml

# ✅ 올바른 설정
# deploy.yml - main 브랜치만
on:
  push:
    branches: [main]

# deploy-compose.yml - dev 브랜치만
on:
  push:
    branches: [dev]
```

### 🔧 들여쓰기 주의사항
```yaml
# ❌ 잘못된 들여쓰기
script: |
  cd /home/ubuntu
    git pull  # 들여쓰기 오류

# ✅ 올바른 들여쓰기
script: |
  cd /home/ubuntu
  git pull  # 동일한 레벨
```

### 🚀 빠른 적용 체크리스트
- [ ] {PROJECT_NAME} → 실제 프로젝트명
- [ ] {BRANCH_MAIN} → 메인 브랜치명
- [ ] {BRANCH_DEV} → 개발 브랜치명
- [ ] {EC2_HOST} → 실제 서버 IP
- [ ] {SECRET_*} → 실제 secrets 키명
- [ ] 포트 번호 확인 (8080/8081)
- [ ] Nginx 설정 경로 확인
- [ ] YAML 들여쓰기 검증

---

## 📝 적용 예시

### 새 프로젝트 "my-app"에 적용
```yaml
# 변경 전
container_name: {PROJECT_NAME}-frontend-blue

# 변경 후
container_name: my-app-frontend-blue
```

### 포트 변경 예시
```yaml
# 변경 전
ports:
  - "{BLUE_PORT}:80"

# 변경 후
ports:
  - "9000:80"
```

---

## 🎯 커스터마이즈 포인트

1. **포트 설정**: `{BLUE_PORT}`, `{GREEN_PORT}`
2. **환경 변수**: 프로젝트별 필요한 변수 추가
3. **헬스체크**: 엔드포인트 및 경로 수정
4. **Nginx 설정**: 도메인 및 SSL 설정
5. **볼륨**: 데이터 저장 경로 수정

---

## ⚡ 팁

1. **일괄 치환**: VS Code의 확장 기능 활용
2. **환경 분리**: dev/staging/prod 별 변수 관리
3. **템플릿 저장**: 조직별 템플릿 레포지토리 운영
4. **자동화**: 스크립트로 변수 치환 자동화
