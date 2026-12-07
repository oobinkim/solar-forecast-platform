import { useEffect, useRef, useState } from "react";

import { Button } from "@solarteq/design-system";

import { useQuotationData } from "@src/features/quotation";

import { captureProposalLayoutImage } from "../lib/captureProposalLayoutImage";
import { useRpsProposalGeneration } from "../lib/useRpsProposalGeneration";
import type { RpsProposalCreateParams } from "../model/types";

interface RpsProposalModalProps {
  open: boolean;
  onClose: () => void;
  prefill: RpsProposalCreateParams;
}

export function RpsProposalModal({
  open,
  onClose,
  prefill,
}: RpsProposalModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { phase, errorMessage, generate, reset } = useRpsProposalGeneration();
  const { data: quotationData } = useQuotationData();
  const [name, setName] = useState(prefill.name);
  const [address, setAddress] = useState(prefill.address);
  const [capacityKw, setCapacityKw] = useState(prefill.capacity_kw);
  const [panelCount, setPanelCount] = useState(prefill.panel_count);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const captureLayoutImage = async () => {
      try {
        const captureResult = await captureProposalLayoutImage(quotationData);
        if (!captureResult) {
          return;
        }
        setImageFile(captureResult.file);
        setImagePreviewUrl(captureResult.previewUrl);
      } catch {
        return;
      }
    };
    const timer = setTimeout(captureLayoutImage, 300);
    return () => clearTimeout(timer);
  }, [open, quotationData]);

  useEffect(() => {
    setName(prefill.name);
    setAddress(prefill.address);
    setCapacityKw(prefill.capacity_kw);
    setPanelCount(prefill.panel_count);
  }, [prefill.address, prefill.capacity_kw, prefill.name, prefill.panel_count]);

  useEffect(() => {
    const dialogElement = dialogRef.current;
    if (!dialogElement) {
      return;
    }
    if (open && !dialogElement.open) {
      dialogElement.showModal();
      return;
    }
    if (!open && dialogElement.open) {
      dialogElement.close();
    }
  }, [open]);

  useEffect(() => {
    const dialogElement = dialogRef.current;
    if (!dialogElement) {
      return;
    }
    const handleCancel = (event: Event) => {
      event.preventDefault();
      handleClose();
    };
    dialogElement.addEventListener("cancel", handleCancel);
    return () => dialogElement.removeEventListener("cancel", handleCancel);
  });

  function handleClose(): void {
    reset();
    onClose();
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const params: RpsProposalCreateParams = {
      name,
      address,
      capacity_kw: capacityKw,
      panel_count: panelCount,
    };
    await generate(params, imageFile ?? undefined);
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  }

  const isSubmitting = phase === "submitting" || phase === "polling";
  const inputClass =
    "h-9 w-full rounded-md border border-gray-300 px-3 text-right text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none";
  const labelClass = "text-xs font-medium text-gray-700";

  return (
    <dialog
      ref={dialogRef}
      className="w-full max-w-xl rounded-xl border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <h2 className="text-lg font-bold text-gray-900">RPS 제안서 생성</h2>
        <button
          type="button"
          onClick={handleClose}
          className="rounded-full p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
              필수
            </span>
            <span className="text-sm font-medium text-gray-700">기본 정보</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className={labelClass}>고객명</label>
              <input
                type="text"
                value={name}
                onChange={event => setName(event.target.value)}
                className={inputClass + " text-left"}
                required
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>패널 수량</label>
              <input
                type="number"
                value={panelCount}
                onChange={event => setPanelCount(Number(event.target.value))}
                className={inputClass}
                min={0}
                step={1}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className={labelClass}>설비 용량 (kW)</label>
              <input
                type="number"
                value={capacityKw}
                onChange={event => setCapacityKw(Number(event.target.value))}
                className={inputClass}
                min={0.01}
                step="any"
                required
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>주소</label>
              <input
                type="text"
                value={address}
                onChange={event => setAddress(event.target.value)}
                className={inputClass + " text-left"}
                required
              />
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <label className={labelClass}>예상 배치 도면 이미지</label>
          {imagePreviewUrl ? (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <img
                  src={imagePreviewUrl}
                  alt="예상 배치 도면"
                  className="h-40 w-full bg-gray-50 object-contain"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-green-600">
                  배치 도면이 자동으로 캡처되었습니다
                </span>
                <label className="cursor-pointer text-xs font-medium text-blue-600 hover:text-blue-800">
                  직접 교체
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-gray-400">
                배치 도면을 자동 캡처하지 못했습니다. 직접 업로드해 주세요.
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-gray-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-100"
              />
            </div>
          )}
        </div>
        {phase === "submitting" && (
          <div className="rounded-lg bg-blue-50 p-3 text-center text-sm text-blue-700">
            RPS 제안서 생성 요청 중...
          </div>
        )}
        {phase === "polling" && (
          <div className="rounded-lg bg-amber-50 p-3 text-center text-sm text-amber-700">
            RPS 제안서를 생성하고 있습니다. 잠시만 기다려 주세요...
          </div>
        )}
        {phase === "completed" && (
          <div className="rounded-lg bg-green-50 p-3 text-center text-sm text-green-700">
            RPS 제안서 생성이 완료되었습니다. 다운로드가 자동으로 시작됩니다.
          </div>
        )}
        {phase === "failed" && errorMessage && (
          <div className="rounded-lg bg-red-50 p-3 text-center text-sm text-red-700">
            {errorMessage}
          </div>
        )}
        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            닫기
          </button>
          <Button type="submit" disabled={isSubmitting || phase === "completed"}>
            {isSubmitting ? "생성 중..." : "RPS 제안서 생성"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
