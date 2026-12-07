# WattWise React Template

React 19.2 + Vite + TypeScript 기반의 FSD (Feature-Sliced Design) 아키텍처 프로젝트 템플릿

## 🚀 프로젝트 설정

1. **저장소 복제**

   ```bash
   git clone [내부 저장소 URL]
   cd [프로젝트 이름]
   ```

2. **초기 설정 실행**

   ```bash
   npm install
   npm run dev
   ```

3. **데모 코드 정리 (선택사항)**
   - `src/shared/ui/*-demo/` 디렉토리 삭제
   - `src/pages/` 에서 필요한 페이지만 유지
   - `mock/` 디렉토리에서 실제 API 연동 후 정리

4. **환경 설정**
   - `.env.example` 복사하여 `.env.development` 생성
   - 필요한 환경변수 설정

## 기술 스택

- React 19.2 - UI 라이브러리
- TypeScript - 타입 안전성
- Vite - 빌드 도구
- Tailwind CSS - 스타일링
- React Router - 라우팅
- Zustand - 상태 관리
- TanStack Query - 서버 상태 관리
- ky - HTTP 클라이언트
- MSW - Mock API 서버
- Vitest - 테스팅
- ESLint + Prettier + husky - 코드 품질

## 아키텍처

이 프로젝트는 FSD (Feature-Sliced Design) 아키텍처를 따릅니다.

- app/ - 애플리케이션 초기화, 라우팅, 프로바이더
- pages/ - 페이지 컴포넌트
- widgets/ - 독립적인 UI 블록
- features/ - 비즈니스 기능
- entities/ - 비즈니스 엔티티
- shared/ - 공유 리소스 (UI, 유틸리티, API)

## 시작하기

1. 설치

```
npm install
```

2. 개발 서버 실행

```
npm run dev
```

3. 빌드

```
npm run build
```

## 빌드 최적화

이 프로젝트는 Vite의 수동 청크 분할을 통해 빌드 성능을 최적화합니다.

### 경로 별칭

- @src: src 디렉토리
- @public: public 디렉토리

### 청크 분할 전략

빌드 시 다음과 같이 vendor 라이브러리를 별도 청크로 분리합니다.

- @react-vendor: React 등 React 관련 라이브러리
- @renderer-vendor: React DOM
- @router-vendor: React Router
- @store-vendor: Zustand 상태 관리 라이브러리
- @network-vendor: react-query, ky HTTP 클라이언트
- @test-vendor: Vitest 테스팅 라이브러리
- @mock-vendor: MSW Mock API 서버

이를 통해 캐싱 효율성을 높이고 초기 로딩 시간을 단축합니다.
