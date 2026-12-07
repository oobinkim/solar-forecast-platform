# 프론트엔드 Blue-Green 무중단 배포 가이드

## 🎯 개요

프론트엔드 애플리케이션을 Blue-Green 방식으로 무중단 배포하는 가이드입니다.

## 📋 파일 구조

```
.github/workflows/
├── deploy-compose.yml    # dev 브랜치 Blue-Green 배포
├── deploy-main.yml       # main 브랜치 Blue-Green 배포
└── deploy.yml            # 기존 배포 (보관용)

docker-compose.*
├── docker-compose.frontend.blue.yml   # Blue 환경
├── docker-compose.frontend.green.yml  # Green 환경
└── docker-compose.prod.yml           # 기존 단일 환경
```

## 🔄 배포 과정

### 1. 현재 상태 확인
```bash
# 현재 실행 중인 컨테이너 확인
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

### 2. 다음 환경 결정
- Blue 실행 중 → Green으로 배포
- Green 실행 중 → Blue로 배포
- 없으면 Blue로 배포

### 3. 새 환경 빌드
```bash
# 예: Green에 배포
docker-compose -f docker-compose.frontend.green.yml up --build -d
```

### 4. 헬스체크
- 최대 2분간 컨테이너 상태 확인
- `healthy` 상태 되면 다음 단계 진행

### 5. Nginx 프록시 전환
```bash
# 8080 → 8081 또는 8081 → 8080
sudo sed -i "s|proxy_pass http://127.0.0.1:808[01];|proxy_pass http://127.0.0.1:$NEXT_PORT;|" /etc/nginx/sites-available/frontend
sudo nginx -t && sudo systemctl reload nginx
```

### 6. 이전 환경 정리
```bash
docker-compose -f docker-compose.frontend.${CURRENT}.yml down
```

## 🚀 GitHub Actions 워크플로우

### Dev 환경 (deploy-compose.yml)
- **트리거**: `dev` 브랜치 푸시
- **포트**: Blue(8080), Green(8081)
- **다운타임**: 0초

### Production 환경 (deploy-main.yml)
- **트리거**: `main` 브랜치 푸시
- **포트**: Blue(8080), Green(8081)
- **다운타임**: 0초

## 📊 포트 구조

| 환경 | Blue | Green |
|------|------|-------|
| **프론트엔드** | 8080 | 8081 |
| **Nginx** | 80 → 8080 | 80 → 8081 |

## 🔧 로컬 테스트

### Blue 환경 테스트
```bash
docker-compose -f docker-compose.frontend.blue.yml up --build
```

### Green 환경 테스트
```bash
docker-compose -f docker-compose.frontend.green.yml up --build
```

### 직접 전환 테스트
```bash
# Blue → Green
sudo sed -i 's/8080/8081/g' /etc/nginx/sites-available/frontend
sudo nginx -t && sudo systemctl reload nginx
```

## 🛠️ 문제 해결

### 컨테이너가 healthy 상태가 아닐 때
```bash
# 로그 확인
docker logs frontend-blue
docker logs frontend-green

# 직접 헬스체크
curl http://localhost:8080/health
curl http://localhost:8081/health
```

### Nginx 설정 오류
```bash
# 설정 테스트
sudo nginx -t

# 설정 확인
cat /etc/nginx/sites-available/frontend

# Nginx 재시작
sudo systemctl restart nginx
```

### 수동 롤백
```bash
# Green → Blue로 롤백
sudo sed -i 's/8081/8080/g' /etc/nginx/sites-available/frontend
sudo nginx -t && sudo systemctl reload nginx
```

## 📈 모니터링

### 배포 상태 확인
```bash
# 실행 중인 컨테이너
docker ps

# Nginx 프록시 상태
curl -I http://localhost

# 헬스체크
curl http://localhost/health
```

### 로그 모니터링
```bash
# 실시간 로그
docker logs -f frontend-blue
docker logs -f frontend-green

# Nginx 로그
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## ⚡ 최적화 팁

1. **캐싱**: 정적 파일 1년 캐시
2. **압축**: Nginx gzip 압축
3. **헬스체크**: 30초 간격, 3회 재시도
4. **이미지 정리**: `docker image prune -f`

## 🎯 장점

- ✅ **무중단 배포**: 다운타임 0초
- ✅ **빠른 롤백**: Nginx 설정만 변경
- ✅ **안정성**: 헬스체크 후 전환
- ✅ **자동화**: GitHub Actions로 완전 자동

## 📝 주의사항

1. EC2 서버에 Nginx 설치 필요
2. 포트 8080, 8081 사용 가능 확인
3. Docker 권한 설정 필요
4. 충분한 디스크 공간 확보

## 🔄 배포 흐름도

```
푸시 → GitHub Actions → 빌드 → Health Check → Nginx 전환 → 완료
    ↓
Blue 실행 중 → Green 배포 → 8080 → 8081 전환 → Blue 정리
    ↓
Green 실행 중 → Blue 배포 → 8081 → 8080 전환 → Green 정리
```
