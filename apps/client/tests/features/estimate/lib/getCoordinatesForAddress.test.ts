import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCoordinatesForAddress } from "@src/features";

describe("getCoordinatesForAddress", () => {
  const geocodeFn = vi.fn();
  let origNaver: typeof window.naver;

  beforeEach(() => {
    origNaver = (globalThis as unknown as { naver?: unknown }).naver;
    (globalThis as unknown as { naver: unknown }).naver = {
      maps: {
        Service: {
          Status: { OK: "OK", ERROR: "ERROR" },
          geocode: geocodeFn,
        },
      },
    };
  });

  afterEach(() => {
    (globalThis as unknown as { naver?: unknown }).naver = origNaver;
  });

  it("naver.maps가 없으면 null을 반환한다", async () => {
    (globalThis as unknown as { naver: undefined }).naver = undefined;
    const r = await getCoordinatesForAddress("서울시");
    expect(r).toBeNull();
  });

  it("Status.ERROR면 null을 반환한다", async () => {
    geocodeFn.mockImplementation(
      (_opts: unknown, cb: (s: string, _r: unknown) => void) => {
        cb("ERROR", { v2: { meta: { totalCount: 0 }, addresses: [] } });
      }
    );
    const r = await getCoordinatesForAddress("주소");
    expect(r).toBeNull();
  });

  it("totalCount가 0이면 null을 반환한다", async () => {
    geocodeFn.mockImplementation(
      (_opts: unknown, cb: (s: string, res: unknown) => void) => {
        cb("OK", { v2: { meta: { totalCount: 0 }, addresses: [] } });
      }
    );
    const r = await getCoordinatesForAddress("없는주소");
    expect(r).toBeNull();
  });

  it("정상 응답이면 첫 주소의 lat, lng를 반환한다", async () => {
    geocodeFn.mockImplementation(
      (opts: { query: string }, cb: (s: string, res: unknown) => void) => {
        expect(opts.query).toBe("경기 광명시 양지로 21");
        cb("OK", {
          v2: {
            meta: { totalCount: 1 },
            addresses: [
              {
                x: "126.85",
                y: "37.42",
                roadAddress: "양지로 21",
                jibunAddress: "일직동 123",
              },
            ],
          },
        });
      }
    );
    const r = await getCoordinatesForAddress("경기 광명시 양지로 21");
    expect(r).toEqual({ lat: 37.42, lng: 126.85 });
  });
});
