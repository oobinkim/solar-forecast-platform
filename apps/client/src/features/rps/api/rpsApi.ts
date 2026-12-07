import { api } from "@src/shared";

import type {
  RpsEstimateInput,
  RpsEstimateResult,
  RpsSyncInput,
  RpsSyncResult,
} from "../model";

interface ApiResponseWrapper<T> {
  readonly status: boolean;
  readonly statusCode: number;
  readonly message: string | null;
  readonly data: T;
}

/** RPS 견적 산출 (서버 계산) */
export async function calculateRpsApi(
  input: RpsEstimateInput,
): Promise<RpsEstimateResult> {
  const response = await api
    .post("api/rps/calculate", {
      json: input,
    })
    .json<ApiResponseWrapper<RpsEstimateResult>>();

  if (!response.status || !response.data) {
    throw new Error(response.message ?? "RPS 견적 산출 실패");
  }

  return response.data;
}

/** RPS 견적 확정 및 연동 (estimate-sync) */
export async function syncRpsEstimateApi(
  input: RpsSyncInput,
): Promise<RpsSyncResult> {
  const response = await api
    .post("api/rps/estimate-sync", {
      json: input,
    })
    .json<ApiResponseWrapper<RpsSyncResult>>();

  if (!response.status || !response.data) {
    throw new Error(response.message ?? "RPS 연동 실패");
  }

  return response.data;
}
