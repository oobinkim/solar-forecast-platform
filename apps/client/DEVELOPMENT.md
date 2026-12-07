# 개발 가이드

이 가이드는 프로젝트 개발 방법과 팀 규칙을 안내합니다.

## 📋 개발 워크플로우

### 1. 브랜치 전략

- `main`: 운영 환경 배포 브랜치
- `develop`: 개발 통합 브랜치
- `feature/*`: 기능 개발 브랜치
- `hotfix/*`: 긴급 수정 브랜치

### 2. 브랜치 생성

```bash
git checkout -b feature/your-feature-name
```

### 3. 개발 및 테스트

```bash
npm install
npm run dev
npm run test
npm run lint
npm run check   # 푸시 전: lint + 타입체크 + 테스트
```

### 4. 커밋 규칙

- feat: 새로운 기능
- fix: 버그 수정
- docs: 문서 수정
- style: 코드 포맷팅
- refactor: 코드 리팩토링
- test: 테스트 관련
- chore: 빌드/도구 수정

### 5. 풀 리퀘스트

- 상세한 설명과 함께 PR 생성
- 코드 리뷰 필수
- 모든 체크리스트 통과 확인

## 📝 코드 스타일

이 프로젝트는 다음 도구들을 사용합니다:

- **ESLint**: 코드 품질 및 스타일 검사
- **Prettier**: 코드 포매팅
- **Husky**: Git 훅 자동화
- **TypeScript**: 타입 안전성

### 주요 규칙

- FSD 아키텍처 준수
- 타입 명시 (any 사용 금지)
- 함수는 20줄 이하로 유지
- JSDoc 문서화 (공개 클래스/메서드)
- 임포트 순서 준수 (ESLint 규칙)

## 🏗️ 아키텍처 가이드

### FSD 계층 구조

```
src/
├── app/          # 애플리케이션 초기화, 라우팅
├── pages/        # 페이지 컴포넌트
├── widgets/      # 독립적인 UI 블록
├── features/     # 비즈니스 기능
├── entities/     # 비즈니스 엔티티
└── shared/       # 공유 리소스
```

### 의존성 규칙

- app → pages → widgets → features → entities → shared
- 하위 계층은 상위 계층을 참조할 수 없습니다
- `@src` 임포트는 2세그먼트로 제한 (`@src/shared` ✅, `@src/shared/lib` ❌)

## 🧪 테스트

```bash
# 테스트 실행
npm run test

# 푸시 전 검사 (lint + 타입체크 + 테스트)
npm run check

# 테스트 UI (필요시)
npx vitest --ui

# 커버리지 (필요시)
npx vitest run --coverage
```

- 모든 새 기능은 테스트를 포함해야 합니다
- 컴포넌트 테스트는 Testing Library를 사용하세요
- 유틸리티 함수 테스트는 정상/엣지 케이스를 모두 포함하세요

## 🚀 배포 프로세스

### 1. 개발 환경

- `develop` 브랜치에 머지 시 자동 배포
- 테스트 서버: [테스트 서버 URL]

### 2. 운영 환경

- `main` 브랜치에 머지 시 자동 배포
- 운영 서버: [운영 서버 URL]
- 배포 전 승인 필수

### 3. 배포 명령어

```bash
# 수동 배포 (필요시)
npm run build
npx vite preview   # 빌드 결과 미리보기 (필요시)
```

## 📞 연락처

- **프로젝트 관리자**: [담당자 이름]
- **기술 리드**: [담당자 이름]
- **DevOps**: [담당자 이름]

## 🔧 내부 도구

- **이슈 관리**: [내부 이슈 관리 도구]
- **코드 리뷰**: [내부 코드 리뷰 도구]
- **모니터링**: [내부 모니터링 도구]
- **배포**: [내부 배포 도구]
