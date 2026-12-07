import type {
  ProposalSubmitResult,
  RpsProposalCreateParams,
} from "../model/types";

interface ApiResponseWrapper<T> {
  readonly status: boolean;
  readonly statusCode: number;
  readonly message: string | null;
  readonly data: T;
}

export async function submitRpsProposal(
  params: RpsProposalCreateParams,
  imageFile?: File,
): Promise<ProposalSubmitResult> {
  const formData = new FormData();
  formData.append("name", params.name);
  formData.append("address", params.address);
  formData.append("capacity_kw", String(params.capacity_kw));
  formData.append("panel_count", String(params.panel_count));
  if (imageFile) {
    formData.append("images", imageFile);
  }
  const response = await fetch("/api/proposals/rps/", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message ?? `RPS 제안서 생성 요청 실패 (${response.status})`,
    );
  }
  const json: ApiResponseWrapper<ProposalSubmitResult> = await response.json();
  if (!json.status || !json.data) {
    throw new Error(json.message ?? "RPS 제안서 생성 요청 실패");
  }
  return json.data;
}
