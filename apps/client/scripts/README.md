# Scripts

이 디렉토리는 개발용 스크립트들을 포함하고 있습니다.

## 📁 디렉토리 목적

- **개발 전용**: 이 스크립트들은 애플리케이션 코드가 아닌 개발 도구입니다
- **빌드 제외**: 프로덕션 빌드에 포함되지 않습니다
- **자동화**: 개발 워크플로우 자동화를 위한 유틸리티입니다

## 📋 사용 가능한 스크립트

### check-imports.js

FSD 아키텍처를 준수하도록 @src 임포트를 2세그먼트로 제한하는 스크립트입니다.

**실행 방법:** `npm run lint`에 포함되어 실행됩니다. 개별 실행이 필요하면 `node scripts/check-imports.js src`를 사용하세요.

**규칙:**

- ✅ 허용: `@src/shared` (2세그먼트 - 레이어 레벨만)
- ❌ 차단: `@src/shared/lib` (3+세그먼트 - 깊은 결합)

**목적:**
FSD 레이어 간의 깊은 결합을 방지하여 아키텍처를 유지합니다.

## 🚀 사용법

- `npm run lint`: check-imports + ESLint + Prettier 검사
- `npm run check`: lint + 타입체크(tsc) + 테스트 (CI·pre-push와 동일)

## 🔧 CI/CD 통합

`npm run check`가 lint(check-imports 포함), tsc --noEmit, test:run을 한 번에 실행합니다.

```bash
# CI 파이프라인 예시
npm run check && npm run build
```
