# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 모노레포 구조

pnpm workspace + Turborepo 기반 모노레포. 세 개의 앱과 세 개의 공유 패키지로 구성됩니다.

```
apps/
  client/   # React 19 + Vite + FSD 아키텍처 (@solar/client)
  server/   # Next.js API Routes 백엔드 (@solar/server, port 8000)
  engine/   # Nest가 runner.py로 직접 호출하는 순수 Python 엔진 (@solar/engine)
packages/
  config/   # 공통 tsconfig / eslint / prettier 설정
  types/    # client ↔ server 공용 타입
  shared/   # 공용 유틸, 상수
```

**의존 원칙**: `apps`는 다른 앱을 의존하지 않음. `packages`는 앱이 참조하는 재사용 단위.

## 주요 명령어

### 루트 (Turborepo)

```bash
pnpm dev                          # 전체 개발 서버
pnpm build                        # 전체 빌드
pnpm lint                         # 전체 lint
pnpm test                         # 전체 테스트
pnpm format                       # Prettier 포맷 (전체)

# 특정 앱만
pnpm --filter @solar/client dev
pnpm --filter @solar/server dev
pnpm --dir apps/engine test
pnpm --dir apps/engine lint
```

### apps/client (React)

```bash
cd apps/client
pnpm dev          # 개발 서버
pnpm build        # tsc + vite build
pnpm lint         # import 검사 + eslint + prettier --check
pnpm fix          # eslint --fix + prettier --write
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest watch
pnpm test:run     # vitest run (단발 실행)
pnpm check        # lint + typecheck + test (PR 전)
```

### apps/server (Next.js)

```bash
cd apps/server
npm run dev           # 개발 서버 (port 8000)
npm run build         # 프로덕션 빌드
npm run test          # Jest
npm run db:generate   # Prisma 클라이언트 생성
npm run db:push       # 스키마 DB 적용
npm run db:migrate    # 마이그레이션
npm run db:studio     # Prisma Studio GUI
```

### apps/engine (Pure Python)

```bash
cd apps/engine
source .venv/bin/activate
python runner.py
pytest -c pytest.engine.ini tests -v
flake8 runner.py apps/solar/engine apps/solar/constants.py apps/solar/services.py apps/solar/estimate_services.py apps/solar/layout_estimator.py apps/solar/lease_comparison_service.py tests --max-line-length=120
mypy --config-file mypy.engine.ini runner.py apps/solar/engine apps/solar/constants.py apps/solar/services.py apps/solar/estimate_services.py apps/solar/layout_estimator.py apps/solar/lease_comparison_service.py tests
```

## apps/client 아키텍처 (FSD)

FSD (Feature-Sliced Design) 엄격 준수. 레이어 의존은 **아래 방향만** 허용:

```
app → pages → widgets → features → entities → shared
```

| 레이어     | 역할                                    | 의존 허용                                   |
| ---------- | --------------------------------------- | ------------------------------------------- |
| `app`      | 라우터, 레이아웃, 프로바이더            | `pages`, `shared`, 필요 시 `entities`       |
| `pages`    | 경로별 페이지 컴포넌트                  | `widgets`, `features`, `entities`, `shared` |
| `widgets`  | 복합 UI 블록 (지도, 견적 요약 등)       | `features`, `entities`, `shared`            |
| `features` | 사용자 시나리오 (폼, 맵 그리기, PDF 등) | `entities`, `shared`                        |
| `entities` | 비즈니스 엔티티 (auth, estimate 등)     | `shared`만                                  |
| `shared`   | 공통 API, i18n, UI 프리미티브           | 외부 패키지, `@public`, `@mocks`만          |

**세그먼트**: `api`, `model`, `ui`, `lib` (레이어별로 필요한 것만)

### Import 규칙

- `@src` 절대 경로는 **2세그먼트까지** (`@src/entities` O, `@src/entities/auth` X)
- import 순서: React → 외부 → `@src/**` → 상대. 그룹 간 빈 줄
- Named export 우선. default export는 **페이지 컴포넌트에만**

### 네이밍

- `PascalCase`: 컴포넌트, 클래스
- `camelCase`: 변수, 함수, 메서드
- `kebab-case`: 디렉토리
- `UPPER_SNAKE`: env, 상수

### 코드 스타일

- 코드 영어, 문서 한국어. 변수·함수·반환 타입 명시, `any` 지양
- 함수: 한 목적, 20줄 이하, early return
- 서버 상태 → TanStack Query, 클라이언트 상태 → Zustand
- 경로 별칭: `@src` (src 디렉토리), `@public` (public 디렉토리)

## apps/server 아키텍처 (Next.js API)

Django 백엔드를 Next.js API Routes로 포팅한 독립 백엔드. Python 엔진과 프론트엔드 사이 중간 서버 역할.

**레이어**: `src/app/api/*/route.ts` (컨트롤러) → `src/lib/` (공통 유틸) → `src/types/`

**응답 포맷** — 모든 API는 `src/lib/api.ts`의 `ApiHelper` 사용:

```ts
ApiHelper.success(data, statusCode?)  // { status, statusCode, message, data }
ApiHelper.error(statusCode, message)
```

**외부 연동**:

- 행안부 주소 검색 (`JUSO_API_KEY`)
- Python 엔진 직접 호출 (`apps/engine/runner.py`)

**DB**: 개발 SQLite, 운영 시 MySQL 전환 (`schema.prisma` provider 변경)

## apps/engine 아키텍처

계층: `runner.py → services/core → engine → fetchers (NASA POWER API)`

핵심 모듈:

- `apps/solar/engine/` — EFLH 분석 엔진
- `apps/solar/*.py` — 발전량 추정, 가배치, 리스 비교
- `apps/proposal/core/` — PPT 제안서 생성 코어

## 커밋 규칙

`feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
