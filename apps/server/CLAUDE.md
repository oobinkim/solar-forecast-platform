# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

Java Spring Boot 백엔드를 Next.js API Routes로 포팅한 독립 백엔드 서버입니다. 태양광 에너지 관련 API(문의 관리, 주소 검색, EFLH 분석, 제안서 생성, 견적 계산)를 제공합니다.

- **연결 프론트엔드**: SolarteqInsightFE (응답 포맷 호환성 필수)
- **연결 Python 서버**: SolarteqForcast (`SOLARTEQ_FORCAST_URL`, 기본 `http://localhost:8001`) — EFLH 분석 및 제안서 생성을 프록시

## 주요 명령어

```bash
npm run dev          # 개발 서버 (http://localhost:8000)
npm run build        # 프로덕션 빌드
npm run lint         # ESLint 검사
npm run test         # Jest 테스트
npm run test:watch   # 테스트 watch 모드

npm run db:generate  # Prisma 클라이언트 생성
npm run db:push      # 스키마를 DB에 적용 (마이그레이션 없이)
npm run db:migrate   # 마이그레이션 생성 및 실행
npm run db:studio    # Prisma Studio GUI
```

## 환경 변수 (`.env.local`)

| 변수 | 설명 |
|------|------|
| `DATABASE_URL` | DB 연결 문자열 (dev: `file:./dev.db`) |
| `SOLARTEQ_FORCAST_URL` | Python 백엔드 URL |
| `JUSO_API_URL` | 행안부 주소 검색 API URL |
| `JUSO_API_KEY` | 행안부 API 키 |

## 아키텍처

### API 응답 포맷

모든 API는 `src/lib/api.ts`의 `ApiHelper`를 통해 일관된 포맷으로 응답해야 합니다:

```ts
// 성공
ApiHelper.success(data, statusCode?)
// 에러
ApiHelper.error(statusCode, message)

// 응답 구조: { status: boolean, statusCode: number, message: string | null, data: T }
```

### 레이어 구조

- **`src/app/api/*/route.ts`** — Next.js Route Handler (컨트롤러 역할)
- **`src/lib/`** — 공통 유틸리티 (api.ts, prisma.ts, validation.ts, errors.ts, swagger.ts)
- **`src/types/`** — 공유 TypeScript 타입 정의

비즈니스 로직이 복잡해질 경우 `src/services/`로 분리 예정.

### 데이터베이스

- **개발**: SQLite (`prisma/dev.db`)
- **운영 전환 시**: `schema.prisma`에서 `provider = "sqlite"` → `"mysql"` 변경 후 `DATABASE_URL` 설정

현재 모델: `SoUserInquiry` (태양광 문의, `so_user_inquiry` 테이블)

### 외부 API 연동

- **행안부 주소 검색** (`/api/address-search`): `JUSO_API_KEY` 필요, `axios`로 직접 호출
- **Python 백엔드 프록시** (`/api/eflh`, `/api/proposals`): `SOLARTEQ_FORCAST_URL`로 요청 전달

### Swagger 문서

API JSDoc 주석으로 Swagger 자동 생성. `http://localhost:8000/docs`에서 확인 가능. 새 엔드포인트 추가 시 `src/lib/swagger.ts`의 스키마 정의도 함께 업데이트.
