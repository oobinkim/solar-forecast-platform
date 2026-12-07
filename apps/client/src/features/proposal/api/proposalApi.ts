import { api } from "@src/shared";

import type {
  ProposalCreateParams,
  ProposalSubmitResult,
  ProposalTaskStatus,
} from "../model/types";

interface ApiResponseWrapper<T> {
  readonly status: boolean;
  readonly statusCode: number;
  readonly message: string | null;
  readonly data: T;
}

/**
 * 제안서 생성 요청 (multipart/form-data).
 * Java 백엔드가 Python으로 프록시: POST /api/proposals/
 *
 * ky의 beforeRequest 훅이 new Request()를 생성할 때 FormData body가
 * 손상되므로, multipart 업로드는 native fetch를 직접 사용한다.
 */
export async function submitProposal(
  params: ProposalCreateParams,
  usageFile: File,
  imageFile?: File,
): Promise<ProposalSubmitResult> {
  const formData = new FormData();
  formData.append("name", params.name);
  formData.append("address", params.address);
  formData.append("capacity_kw", String(params.capacity_kw));

  if (params.power_supply_rate != null) {
    formData.append("power_supply_rate", String(params.power_supply_rate));
  }
  if (params.re100_rate != null) {
    formData.append("re100_rate", String(params.re100_rate));
  }
  if (params.carbon_offset_rate != null) {
    formData.append("carbon_offset_rate", String(params.carbon_offset_rate));
  }
  if (params.rates) {
    formData.append("rates", JSON.stringify(params.rates));
  }
  if (params.efficiency) {
    formData.append("efficiency", JSON.stringify(params.efficiency));
  }

  formData.append("usage_file", usageFile);
  if (imageFile) {
    formData.append("images", imageFile);
  }

  // trailing slash 포함하여 ky 훅의 new Request() 생성 방지
  const res = await fetch("/api/proposals/", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.message ?? `제안서 생성 요청 실패 (${res.status})`,
    );
  }

  const json: ApiResponseWrapper<ProposalSubmitResult> = await res.json();
  if (!json.status || !json.data) {
    throw new Error(json.message ?? "제안서 생성 요청 실패");
  }
  return json.data;
}

/**
 * 작업 상태 폴링: GET /api/proposals/tasks/{task_id}/
 */
export async function pollProposalStatus(
  taskId: string,
): Promise<ProposalTaskStatus> {
  const response = await api
    .get(`api/proposals/tasks/${taskId}`)
    .json<ApiResponseWrapper<ProposalTaskStatus>>();

  if (!response.data) {
    throw new Error(response.message ?? "작업 상태 조회 실패");
  }
  return response.data;
}

/**
 * 제안서 PPTX 다운로드: GET /api/proposals/download/{filename}/
 */
export async function downloadProposal(filename: string): Promise<Blob> {
  return api.get(`api/proposals/download/${filename}`).blob();
}
