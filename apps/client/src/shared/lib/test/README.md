# Vitest 테스트 설정

이 프로젝트에서는 Vitest를 사용하여 단위 테스트와 통합 테스트를 구현합니다.

## 📁 구조

```
src/shared/lib/test/
├── server.ts       # MSW 테스트 서버 설정
├── setup.ts        # Vitest 전역 설정
├── utils.tsx       # 테스트 유틸리티 함수
├── index.ts        # 모듈 exports
└── README.md       # 이 파일
```

## 🚀 사용법

### 1. 테스트 실행

```bash
# 모든 테스트 실행 (watch 모드)
npm run test

# 모든 테스트 한 번 실행
npm run test:run

# Lint + 타입체크 + 테스트 (CI·푸시 전)
npm run check

# UI 모드 (필요시)
npx vitest --ui

# 커버리지 (필요시)
npx vitest run --coverage
```

### 2. 컴포넌트 테스트 작성

```typescript
import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "@src/shared";

import { MyComponent } from "./MyComponent";

describe("MyComponent", () => {
  it("should render correctly", () => {
    render(<MyComponent />);

    expect(screen.getByText("Hello World")).toBeInTheDocument();
  });

  it("should handle user interaction", async () => {
    const user = userEvent.setup();
    render(<MyComponent />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByText("Clicked!")).toBeInTheDocument();
  });
});
```

### 3. API 테스트 작성

MSW가 자동으로 설정되어 실제 API 호출을 모킹합니다:

```typescript
import { describe, it, expect } from "vitest";

describe("API Tests", () => {
  it("should fetch user data", async () => {
    const response = await fetch("/api/user");
    const user = await response.json();

    expect(response.status).toBe(200);
    expect(user.name).toBe("John Doe");
  });
});
```

### 4. 커스텀 렌더 함수 사용

테스트에서 필요한 Provider들이 자동으로 설정됩니다:

```typescript
import { render, screen } from "@src/shared";

// 자동으로 다음 Provider들이 포함됩니다:
// - QueryClientProvider
// - I18nextProvider
// - MemoryRouter

render(<MyComponent />);
```

## 🔧 설정 옵션

### Vitest 설정 (`vitest.config.ts`)

- **Environment**: jsdom (브라우저 환경 시뮬레이션)
- **Globals**: true (describe, it, expect 전역 사용 가능)
- **Setup Files**: 테스트 전 MSW 서버 시작
- **Timeout**: 10초 (비동기 테스트용)

### MSW 설정

테스트 환경에서 MSW 서버가 자동으로:

- 테스트 시작 전 서버 시작
- 각 테스트 후 핸들러 리셋
- 테스트 종료 후 서버 종료

### 커버리지 설정

다음 파일들은 커버리지에서 제외됩니다:

- `node_modules/`
- `src/shared/lib/test/`
- `**/*.d.ts`
- `**/*.config.*`
- `**/coverage/**`

## 📝 테스트 작성 가이드

### 1. 파일 명명 규칙

- 컴포넌트: `ComponentName.test.tsx`
- 유틸리티: `utilityName.test.ts`
- API: `apiName.test.ts`

### 2. 테스트 구조

```typescript
describe("ComponentName", () => {
  describe("기능 그룹", () => {
    it("should 구체적인 동작", () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

### 3. 비동기 테스트

```typescript
it("should handle async operation", async () => {
  render(<AsyncComponent />);

  await user.click(screen.getByRole("button"));

  await waitFor(() => {
    expect(screen.getByText("Success")).toBeInTheDocument();
  });
});
```

## 🧪 예시 테스트

프로젝트에 포함된 예시 테스트들:

- `src/shared/lib/ui-helper/ui-helper.test.ts` - 유틸리티 함수 테스트
- `src/shared/lib/msw/handlers.test.ts` - MSW API 핸들러 테스트
- `src/shared/ui/i18n-demo/I18nDemo.test.tsx` - 컴포넌트 테스트
- `src/shared/ui/msw-demo/MswDemo.test.tsx` - MSW 통합 테스트

## 📚 참고 자료

- [Vitest 공식 문서](https://vitest.dev/)
- [Testing Library 가이드](https://testing-library.com/docs/react-testing-library/intro/)
- [MSW 테스트 가이드](https://mswjs.io/docs/getting-started/integrate/node)
