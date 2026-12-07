> 포트폴리오 공개용 사본입니다. 태양광 셀프견적 서비스를 PM으로 기획부터 출시, 운영까지 이끌며 만든 코드입니다. 회사에서 더 이상 쓰지 않는 서비스라, 허락을 받고 공개합니다.
> API 키와 사업자 정보는 지웠습니다. 주소 검색(행안부)과 지도(네이버) 키는 각자 발급해 환경 변수로 넣어야 동작합니다.
> 프로젝트 소개: https://oobin.duo-km.duckdns.org

# Solar Forecast Platform

pnpm workspace + Turborepo 기반 모노레포입니다.

---

## 이 레포의 목적

단일 레포지토리 안에서 **React 프론트엔드**, **NestJS 백엔드**, **Python 예측 엔진**을 함께 관리합니다.  
공통 타입과 유틸리티는 `packages/` 에 두고, 각 앱이 workspace 의존성으로 참조합니다.

---

## 디렉토리 구조

```
root/
  apps/
    client/     # React 프론트엔드
    server/     # NestJS 백엔드
    engine/     # Nest가 runner.py로 직접 호출하는 Python 엔진
  packages/
    config/     # 공통 tsconfig / eslint / prettier 설정
    types/      # client ↔ server 공용 타입
    shared/     # 공용 유틸, 상수
  package.json
  pnpm-workspace.yaml
  turbo.json
```

### apps vs packages — 왜 나누는가

| 구분                         | apps                  | packages                |
| ---------------------------- | --------------------- | ----------------------- |
| 성격                         | 배포 가능한 실행 단위 | 재사용 가능한 코드 단위 |
| 다른 패키지를 의존 가능      | O                     | O (단, 순환 의존 금지)  |
| 다른 앱/패키지가 이것을 의존 | X                     | O                       |
| turbo 실행 대상              | O                     | O (build 위주)          |

앱이 공통 코드를 직접 갖게 되면 두 앱 간 코드 복사가 생깁니다.  
공통 코드를 `packages/` 로 분리하면 타입과 로직의 단일 출처(Single Source of Truth)가 확보됩니다.

---

## 기존 소스 복붙 방법

### apps/client (React)

1. 기존 React 프로젝트 파일 전체를 `apps/client/` 에 복붙
2. `apps/client/package.json` > `name` 을 `@solar/client` 로 변경
3. `scripts` 에 `dev`, `build`, `lint`, `test` 가 있는지 확인
4. 아래 **복붙 후 점검 항목** 참고

### apps/server (NestJS)

1. 기존 NestJS 프로젝트 파일 전체를 `apps/server/` 에 복붙
2. `apps/server/package.json` > `name` 을 `@solar/server` 로 변경
3. `scripts` 에 `dev`, `build`, `lint`, `test` 가 있는지 확인
4. 아래 **복붙 후 점검 항목** 참고

### apps/engine (Python)

1. 기존 Python 프로젝트 파일 전체를 `apps/engine/` 에 복붙
2. `apps/engine/package.json` 을 새로 생성 (turbo 인식용, 아래 참고)
3. Python 의존성은 `requirements.txt` 또는 `pyproject.toml` 로 계속 관리

**apps/engine/package.json 최소 예시:**

```json
{
  "name": "@solar/engine",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "test": "pytest -c pytest.engine.ini tests -v",
    "lint": "flake8 runner.py apps tests --max-line-length=120"
  }
}
```

> Python 은 pnpm workspace 패키지가 아닙니다.  
> `package.json` 은 turbo 가 태스크를 인식하기 위한 **껍데기**입니다.  
> Python 의존성 설치는 `pip install -r requirements.txt` 로 별도 수행하세요.

---

## 복붙 후 점검 항목

### 공통

- [ ] `pnpm install` 이 루트에서 오류 없이 완료되는가
- [ ] `turbo build` 가 전체 패키지에서 오류 없이 완료되는가

### TypeScript 앱 (client, server)

- [ ] `package.json` > `name` 이 `@solar/` 스코프로 설정되었는가
- [ ] `tsconfig.json` 의 `paths` alias 가 존재한다면 `baseUrl` 이 해당 앱 폴더 기준인가
  - 예: `"@/*": ["./src/*"]` → `baseUrl: "."` 이어야 함
  - **루트 기준으로 잘못 설정하면 빌드가 깨집니다**
- [ ] `tsconfig.json` 에 `"composite": true` 가 있는가 (turbo 증분 빌드 활용 시)
- [ ] eslint / prettier 설정 파일이 루트 `packages/config` 와 **중복** 정의되어 충돌하지 않는가
  - 앱 자체의 설정을 유지하되, 나중에 `@solar/config` 를 extends 하는 방향으로 통합하면 됨
- [ ] `@solar/types` 나 `@solar/shared` 를 쓴다면 `dependencies` 에 `"workspace:*"` 로 추가했는가

### Python (engine)

- [ ] `apps/engine/package.json` 이 생성되었는가
- [ ] `.venv/` 폴더가 `.gitignore` 에 포함되어 있는가 (루트 `.gitignore` 에 이미 포함됨)
- [ ] `pnpm --dir apps/engine test` 실행 시 runner 기반 테스트가 통과하는가

---

## Electron 데스크탑 앱 추가 방법 (apps/desktop)

나중에 Electron 앱을 추가할 때는 다음 절차를 따르세요:

1. `apps/desktop/` 폴더 생성
2. `apps/desktop/package.json` 에 `"name": "@solar/desktop"` 설정
3. `pnpm-workspace.yaml` 은 이미 `apps/*` 를 포함하므로 **별도 수정 불필요**
4. `turbo.json` 의 기존 태스크(`build`, `dev` 등)가 자동으로 `@solar/desktop` 에 적용됨
5. Electron 특화 태스크(예: `package`, `dist`)가 필요하면 `turbo.json` 에 추가:
   ```json
   "package": {
     "dependsOn": ["^build"],
     "outputs": ["release/**"]
   }
   ```
6. `apps/desktop/package.json` > `scripts` 에 `"package": "electron-builder"` 추가

---

## 주요 명령어

```bash
# 전체 개발 서버 실행
pnpm dev

# 전체 빌드
pnpm build

# 특정 앱만 실행
pnpm --filter @solar/client dev
pnpm --filter @solar/server dev
pnpm --dir apps/engine test
pnpm --dir apps/engine lint

# 특정 패키지만 빌드
pnpm --filter @solar/types build

# 코드 포맷
pnpm format
```

---

## 마이그레이션 원칙

> **"처음부터 다 통합하려 하지 말고, 먼저 각 앱이 독립 실행되는지 확인한 뒤 공통화하라"**

1. **1단계**: 각 앱을 `apps/` 에 복붙하고 `pnpm --filter <name> dev` 로 단독 실행 확인
2. **2단계**: `packages/types` 에 공용 타입을 추출하고 양쪽 앱에서 import
3. **3단계**: `packages/shared` 에 공용 유틸을 추출
4. **4단계**: eslint / prettier / tsconfig 설정을 `packages/config` 로 통합
5. **5단계**: `turbo build` 로 전체 빌드 파이프라인 검증

각 단계 사이에 git commit 하여 롤백 지점을 확보하세요.
