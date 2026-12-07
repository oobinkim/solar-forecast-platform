# 배포 방식 비교 및 가이드

## 1. SCP (Secure Copy Protocol)

### 특징
- SSH를 통해 파일을 안전하게 전송
- 단순 파일 복사에 최적화
- 증분 전송 지원 안 함 (항상 전체 파일 전송)

### 사용법
```yaml
- name: Copy files to EC2
  uses: appleboy/scp-action@v0.1.7
  with:
    host: ${{ secrets.HOST }}
    username: ubuntu
    key: ${{ secrets.SSH_KEY }}
    source: "./dist/*"
    target: "/var/www/html"
```

### 장점
- 설정이 간단함
- SSH만 있으면 됨
- 소규모 프로젝트에 적합

### 단점
- 대용량 파일 전송 시 느림
- 증분 배포 불가

---

## 2. RSYNC (Remote Sync)

### 특징
- 변경된 파일만 전송 (증분 백업)
- 압축 전송 지원
- 대용량 파일에 효율적

### 사용법
```yaml
- name: Deploy with Rsync
  uses: burnett01/rsync-deployments@5.2.3
  with:
    switches: -avzr --delete
    path: dist/
    remote_path: /var/www/html/
    remote_host: ${{ secrets.HOST }}
    remote_user: ubuntu
    remote_key: ${{ secrets.SSH_KEY }}
```

### 장점
- 빠른 전송 속도 (증분 업데이트)
- 대역폭 절약
- 신뢰성 높음

### 단점
- 설정이 약간 복잡
- 양방향 동기화 시 주의 필요

---

## 3. S3 (Amazon Simple Storage Service)

### 특징
- AWS의 객체 스토리지 서비스
- 정적 파일 호스팅에 최적화
- CDN(CloudFront) 연동 용이

### 사용법
```yaml
- name: Deploy to S3
  uses: jakejarvis/s3-sync-action@master
  with:
    args: --acl public-read --follow-symlinks --delete
  env:
    AWS_S3_BUCKET: ${{ secrets.S3_BUCKET }}
    AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY }}
    AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_KEY }}
    AWS_REGION: us-east-1
    SOURCE_DIR: ./dist
```

### 장점
- 확장성 뛰어남
- 높은 내구성
- CDN 연동으로 빠른 전송 속도
- 저렴한 비용

### 단점
- AWS에 의존적
- 동적 콘텐츠 처리 불가

---

## 4. Docker Registry (Docker Hub / ECR)

### 특징
- 컨테이너 이미지 기반 배포
- 버전 관리 용이
- 롤백이 빠름

### 사용법
```yaml
- name: Build and push Docker image
  uses: docker/build-push-action@v3
  with:
    context: .
    push: true
    tags: user/repo:latest
    
- name: Deploy to server
  uses: appleboy/ssh-action@v1.0.3
  with:
    script: |
      docker-compose pull
      docker-compose up -d
```

### 장점
- 환경 일관성 보장
- 빠른 롤백
- Blue-Green 배포 용이
- 확장성 좋음

### 단점
- Docker 학습 필요
- 이미지 크기 관리 필요

---

## 5. Git Pull 방식

### 특징
- Git 저장소에서 직접 코드 가져오기
- 버전 관리 시스템 활용
- 간단한 구조

### 사용법
```yaml
- name: Deploy via Git
  uses: appleboy/ssh-action@v1.0.3
  with:
    script: |
      cd /var/www/html
      git pull origin main
      npm install
      npm run build
```

### 장점
- 설정 매우 간단
- Git 히스토리 활용 가능
- 롤백 용이

### 단점
- 빌드 과정이 서버에서 발생
- 의존성 관리 복잡
- 보안 이슈 (SSH key 필요)

---

## 6. AWS CodeDeploy

### 특징
- AWS의 전용 배포 서비스
- 블루/그린, 카나리 배포 지원
- 자동화된 롤백

### 사용법
```yaml
- name: Deploy to EC2 with CodeDeploy
  uses: aws-actions/aws-codedeploy-action@v1
  with:
    application-name: my-app
    deployment-group: production
    deployment-config: CodeDeployDefault.AllAtOnce
    s3-bucket: my-deployment-bucket
    s3-key: my-app.zip
```

### 장점
- 고가용성 보장
- 자동화된 롤백
- 다양한 배포 전략
- 모니터링 기능

### 단점
- AWS에 종속적
- 설정 복잡
- 비용 발생

---

## 7. Ansible/Terraform (IaC)

### 특징
- Infrastructure as Code
- 선언적 배포
- 상태 관리

### 사용법
```yaml
- name: Run Ansible playbook
  uses: dawidd6/action-ansible-playbook@v2
  with:
    playbook: deploy.yml
    directory: ./ansible
    key: ${{ secrets.SSH_KEY }}
    inventory: |
      [servers]
      server1 ansible_host=192.168.1.1
```

### 장점
- 인프라 코드화
- 재현성 높음
- 대규모 관리 용이

### 단점
- 학습 곡선 가파름
- 오버헤드 큼
- 소규모엔 과함

---

## 추천 선택 가이드

### 프로젝트 규모별 추천

| 규모 | 추천 방식 | 이유 |
|------|-----------|------|
| 소규모 (개인/팀) | SCP, Git Pull | 설정 간단, 빠른 시작 |
| 중규모 (스타트업) | RSYNC, Docker | 효율성, 확장성 |
| 대규모 (기업) | Docker, CodeDeploy | 안정성, 자동화 |

### 목적별 추천

| 목적 | 추천 방식 | 특징 |
|------|-----------|------|
| 정적 사이트 | S3 + CloudFront | 빠름, 저렴 |
| API 서버 | Docker | 환경 일관성 |
| 마이크로서비스 | Kubernetes | 오케스트레이션 |
| 레거시 시스템 | RSYNC | 점진적 전환 |

---

## 현재 프로젝트에 적합한 방식

### Frontend (React)
- **추천**: S3 + CloudFront 또는 Docker
- **이유**: 정적 파일이므로 S3가 가장 효율적, Blue-Green 필요시 Docker

### Backend (Flask)
- **추천**: Docker Registry
- **이유**: 컨테이너화로 환경 일관성, Blue-Green 배포 용이

### 현재 설정 개선안
```yaml
# 1. Docker 이미지 빌드 및 푸시
- name: Build & Push Docker
  uses: docker/build-push-action@v3
  with:
    context: ./frontend
    push: true
    tags: ${{ secrets.REGISTRY }}/frontend:${{ github.sha }}

# 2. 서버에서 배포
- name: Deploy
  uses: appleboy/ssh-action@v1.0.3
  with:
    script: |
      docker-compose -f docker-compose.frontend.${NEXT}.yml pull
      docker-compose -f docker-compose.frontend.${NEXT}.yml up -d
```

이 방식이 현재 Blue-Green 배포와 가장 잘 맞습니다.
