# Next to Nest Migration Plan

## Goal

`apps/server`를 `Next.js App Router API` 서버에서 `NestJS` 서버로 전환한다.

## Checklist

- [x] 현재 `apps/server` 구조와 엔드포인트 범위 확인
- [x] Nest 마이그레이션 구조 설계
- [x] `apps/server` 패키지 설정을 Nest 기준으로 전환
- [x] Nest 부트스트랩 및 공통 인프라 구성
- [x] 공통 응답 포맷과 예외 처리 이관
- [x] Prisma 연동 이관
- [x] `health` API 이관
- [x] `inquiries` API 이관
- [x] `address-search` API 이관
- [x] `eflh` API 이관
- [x] `estimates` API 이관
- [x] `lease-comparison` API 이관
- [x] `proposals` API 이관
- [x] `file` API 이관
- [x] `migration` API 이관
- [x] Swagger 문서 이관
- [x] 기존 Next 전용 파일 정리
- [x] 타입체크 및 실행 검증

## Notes

- 현재 서버는 `Next.js` 기반이며 API 엔드포인트는 총 25개다.
- Swagger UI 페이지는 Next 렌더링 페이지로 구현되어 있어 Nest Swagger로 대체한다.
- Python 연동, 파일 업로드, Prisma DB 접근은 Nest 서비스로 분리한다.
- `npm run typecheck`, `npm run build`는 통과했다.
- `npm run start`는 Nest 부트스트랩과 라우트 등록까지 확인됐지만, 현재 샌드박스에서 포트 리슨(`127.0.0.1:8000`)이 금지되어 최종 바인딩 단계는 확인하지 못했다.
