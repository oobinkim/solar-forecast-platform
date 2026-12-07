import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { waitForNaverMaps } from "@src/features";

describe("waitForNaverMaps", () => {
  beforeEach(() => {
    (
      window as Window & {
        naverMapsReady?: boolean;
        naverMapsCallbacks?: (() => void)[];
      }
    ).naverMapsReady = false;
    (
      window as Window & { naverMapsCallbacks?: (() => void)[] }
    ).naverMapsCallbacks = [];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("window.naverMapsReady가 true면 즉시 resolve", async () => {
    (window as Window & { naverMapsReady?: boolean }).naverMapsReady = true;
    await expect(waitForNaverMaps()).resolves.toBeUndefined();
  });

  it("window.naverMapsReady가 false면 naverMapsCallbacks에 resolve를 push", async () => {
    (window as Window & { naverMapsReady?: boolean }).naverMapsReady = false;
    const callbacks = (
      window as Window & { naverMapsCallbacks?: (() => void)[] }
    ).naverMapsCallbacks!;
    const p = waitForNaverMaps();
    expect(callbacks).toHaveLength(1);
    callbacks[0]!();
    await expect(p).resolves.toBeUndefined();
  });
});
