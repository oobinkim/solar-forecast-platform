/**
 * @solarteq/design-system Alert.show 스텁
 *
 * PDFButton, useLeasePrice 테스트에서 상단에 다음 vi.mock 추가 후
 * import { Alert } from "@solarteq/design-system" 로 show 호출 횟수·인자 검증:
 *
 * vi.mock("@solarteq/design-system", async (importOriginal) => {
 *   const mod = await importOriginal<typeof import("@solarteq/design-system")>();
 *   return { ...mod, Alert: { show: vi.fn() } };
 * });
 */

import { vi } from "vitest";

/** vi.mock 내 Alert: { show }에 넣을 fn. 테스트별로 vi.fn() 사용 권장. */
export function createAlertShowMock() {
  return vi.fn();
}
