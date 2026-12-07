# SolarteqForcast Nest (Next.js Backend)

Java Spring Boot 백엔드를 Next.js API Routes로 완전히 포팅한 독립적인 백엔드 프로젝트입니다.

## 프로젝트 정보

- **위치**: `D:\SolarteqForcastNest`
- **기술 스택**: Next.js 16, TypeScript 5, Prisma 5, SQLite
- **포트**: 8000 (기본)

## 빠른 시작

### 1. 의존성 설치

```bash
npm install
```

### 2. 데이터베이스 설정

```bash
# Prisma 클라이언트 생성
npm run db:generate

# 데이터베이스 스키마 적용
npm run db:push
```

### 3. 환경 변수 설정

```bash
cp .env.example .env.local
# .env.local 파일에 필요한 환경 변수 설정
```

### 4. 개발 서버 실행

```bash
npm run dev
```

서버가 http://localhost:8000 에서 실행됩니다.

## API 엔드포인트

### Health Check

- **GET** `/api/health`
- 서버 상태와 데이터베이스 연결 확인

### 문의 관리 (Inquiries)

- **GET** `/api/inquiries` - 최근 문의 목록 (최대 10건)
- **POST** `/api/inquiries` - 새 문의 생성
- **GET** `/api/inquiries/{id}` - 특정 문의 상세 조회
- **PUT** `/api/inquiries/{id}` - 특정 문의 수정
- **DELETE** `/api/inquiries/{id}` - 특정 문의 삭제
- **POST** `/api/inquiries/proposals` - 제안서 생성 테스트 (multipart/form-data)

### 주소 검색 (Address)

- **GET** `/api/address-search/` - 주소 검색 (행안부 API 연동)
  - query: `keyword` (필수, 최소 2자)
  - query: `page` (기본값: 1)
  - query: `size` (기본값: 10, 최대: 50)

### EFLH 분석 (EFLH Analysis)

- **POST** `/api/eflh/analyze` - EFLH 분석 (SolarteqForcast 프록시)
  - body: `latitude`, `longitude`, `capacity`, `angle`, `azimuth` (필수)

### 파일 관리 (File)

- **GET** `/api/file/template/proposal` - PDF 템플릿 다운로드

### 제안서 관리 (Proposals)

- **GET** `/api/proposals/tasks/{taskId}` - 제안서 생성 상태 조회
- **GET** `/api/proposals/download/{proposalId}` - 제안서 다운로드

### 견적 계산 (Estimates)

- **POST** `/api/estimates/solar` - 태양광 견적 계산
- **POST** `/api/estimates/rps` - RPS 견적 계산
- **POST** `/api/estimates/lease` - 리스 비교 분석
- **POST** `/api/estimates/layout` - 레이아웃 견적 계산

## API 사용 예시

### Health Check

```bash
curl http://localhost:8000/api/health
```

### 문의 생성

```bash
curl -X POST http://localhost:8000/api/inquiries \
  -H "Content-Type: application/json" \
  -d '{
    "so_inquiry_type": "SELF_CONSUMPTION",
    "so_user_name": "홍길동",
    "so_user_email": "hong@example.com",
    "so_user_phone": "010-1234-5678",
    "so_user_zip_code": "12345",
    "so_user_address1": "서울시 강남구",
    "so_user_address2": "테헤란로 123",
    "so_inquiry_content": "태양광 발전 설치 문의입니다."
  }'
```

### 주소 검색

```bash
curl "http://localhost:8000/api/address-search/?keyword=서울시 강남구&size=5"
```

### 태양광 견적 계산

```bash
curl -X POST http://localhost:8000/api/estimates/solar \
  -H "Content-Type: application/json" \
  -d '{
    "address": "서울특별시 강남구 테헤란로 123",
    "roofArea": 100,
    "monthlyBill": 150000,
    "householdType": "general",
    "installationType": "rooftop"
  }'
```

## Swagger API 문서

모든 API의 상세 문서는 Swagger UI에서 확인할 수 있습니다:

**📋 Swagger API 문서**: http://localhost:8000/docs

Swagger UI에서는 다음을 할 수 있습니다:

- 모든 API 엔드포인트 목록 확인
- Try it out 기능으로 직접 API 테스트
- 요청/응답 형식 및 예시 확인
- 데이터 모델 스키마 조회

## 프로젝트 구조

```
D:\SolarteqForcastNest/
├── src/
│   ├── app/
│   │   ├── api/          # API 엔드포인트
│   │   │   ├── health/
│   │   │   ├── inquiries/
│   │   │   ├── address-search/
│   │   │   ├── eflh/
│   │   │   ├── file/
│   │   │   ├── proposals/
│   │   │   └── estimates/
│   │   ├── docs/         # Swagger UI 페이지
│   │   ├── layout.tsx    # 루트 레이아웃
│   │   └── globals.css   # 전역 스타일
│   ├── lib/              # 공통 유틸리티
│   │   ├── api.ts        # API 응답 헬퍼
│   │   ├── prisma.ts     # Prisma 클라이언트
│   │   ├── validation.ts # 입력 검증
│   │   ├── errors.ts     # 에러 처리
│   │   ├── api-error.ts  # API 에러 핸들러
│   │   └── swagger.ts    # Swagger 설정
│   ├── services/         # 비즈니스 로직 (향후 확장)
│   └── types/            # TypeScript 타입
│       ├── common.ts     # 공통 타입
│       └── inquiry.ts    # 문의 관련 타입
├── prisma/
│   ├── schema.prisma     # 데이터베이스 스키마
│   └── dev.db           # SQLite 데이터베이스
├── templates/           # 파일 템플릿 (향후 추가)
├── tests/               # 테스트 파일 (향후 추가)
└── docs/               # 문서 (향후 추가)
```

## 데이터베이스

### 개발 환경

- SQLite 사용 (`dev.db`)
- 별도의 설치 불필요

### 운영 환경으로 전환 시

1. `prisma/schema.prisma`에서 provider를 `mysql`로 변경
2. `DATABASE_URL` 환경 변수 설정
3. `npm run db:push`로 스키마 적용

## 외부 API 연동

### 필요한 외부 API

1. **SolarteqForcat Python 백엔드**: EFLH 분석, 제안서 생성
   - 기본 URL: `http://localhost:8001`
   - 환경 변수: `SOLARTEQ_FORCAST_URL`

2. **행안부 주소 검색 API**: 주소 검색
   - API 키 필요: `JUSO_API_KEY`
   - 신청: https://www.juso.go.kr/addrlink/devAddrLinkRequest.do

## 스크립트 명령어

- `npm run dev` - 개발 서버 실행
- `npm run build` - 프로덕션 빌드
- `npm run start` - 프로덕션 서버 실행
- `npm run lint` - 코드 린트
- `npm run test` - 테스트 실행
- `npm run db:studio` - Prisma Studio 실행
- `npm run db:generate` - Prisma 클라이언트 생성
- `npm run db:push` - 스키마 적용

## 포팅 현황

### ✅ 완료된 기능 (100%)

- Health check API
- 문의 관리 CRUD (목록, 상세, 생성, 수정, 삭제)
- 주소 검색 API (행안부 연동)
- EFLH 분석 API (SolarteqForcast 프록시)
- 파일 관리 (PDF 템플릿 다운로드)
- 제안서 생성 및 관리 (상태 조회, 다운로드)
- 모든 견적 계산 API (Solar, RPS, Lease, Layout)
- Swagger API 문서

## 특징

- ✅ 타입 안전한 API (TypeScript)
- ✅ SolarteqInsightFE 호환 응답 형식
- ✅ 입력 검증 및 에러 처리
- ✅ RESTful API 설계
- ✅ 데이터베이스 마이그레이션 지원
- ✅ ESLint 및 Prettier 설정
- ✅ Swagger API 문서 자동화
- ✅ 완전한 Java Spring Boot API 포팅

## 향후 개발 계획

- [ ] JWT 인증/인가 구현
- [ ] 단위/통합 테스트 추가
- [ ] Docker 컨테이너화
- [ ] CI/CD 파이프라인 구축
- [ ] 로깅 시스템 강화
- [ ] 캐싱 전략 도입

## 라이선스

Private
