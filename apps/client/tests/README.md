# 중앙 집중식 테스트 구조

이 프로젝트는 중앙 집중식 `tests/` 디렉토리를 사용하여 모든 테스트를 한국어로 작성하고 관리합니다.

## 구조

```
tests/
├── shared/
│   ├── lib/
│   │   ├── ui-helper/          # UI 헬퍼 함수 테스트
│   │   └── msw/                 # MSW 핸들러 테스트
│   └── ui/
│       ├── i18n-demo/          # i18n 데모 컴포넌트 테스트
│       └── msw-demo/           # MSW 데모 컴포넌트 테스트
```

## 테스트 환경 설정

- **Vitest**: 테스트 러너
- **jsdom**: 브라우저 환경 시뮬레이션
- **React Testing Library**: 컴포넌트 테스트
- **MSW**: API 모킹
- **i18n**: 테스트 전용 i18n 인스턴스 사용

## 특별한 고려사항

### i18n 테스트

테스트 환경에서는 `i18next.createInstance()`를 사용하여 별도의 i18n 인스턴스를 생성합니다. 이는 HTTP 백엔드 없이 인라인 리소스를 사용하여 번역을 제공합니다.

### LanguageSwitcher 테스트

현재 LanguageSwitcher 컴포넌트는 Router 컨텍스트와 깊게 결합되어 있어 테스트 환경에서 문제를 일으킵니다. I18nDemo 테스트는 i18n 기능에 집중하도록 설계되었으며, LanguageSwitcher의 언어 전환 기능은 별도의 테스트가 필요합니다.

**참고**: I18nDemo 컴포넌트에서 LanguageSwitcher는 현재 주석 처리되어 있습니다. 이는 테스트 호환성을 위한 임시 조치이며, 실제 앱에서는 언어 전환 기능이 표시되지 않습니다.

**기술 부채**:

- LanguageSwitcher 컴포넌트 테스트 (언어 전환, 네비게이션, URL 처리)가 현재 누락되어 있습니다
- I18nDemo 컴포넌트에서 LanguageSwitcher 복원 필요
- 향후 Router 컨텍스트를 적절히 모킹하거나 별도 테스트 환경을 구성하여 해결해야 합니다

## 실행 방법

```bash
npm run test          # watch 모드
npm run test:run      # 단일 실행
npm run check         # lint + 타입체크 + 테스트 (CI·푸시 전 검사)
npx vitest --ui       # UI 모드 (필요시)
npx vitest run --coverage  # 커버리지 (필요시)
```

## 테스트 작성 가이드

1. 모든 테스트 설명과 assertion은 한국어로 작성
2. `@src/shared`에서 테스트 유틸리티 import
3. 컴포넌트 테스트는 해당 컴포넌트의 핵심 기능에 집중
4. 복잡한 의존성이 있는 컴포넌트는 별도 테스트 고려
