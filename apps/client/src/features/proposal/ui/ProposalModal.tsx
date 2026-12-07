import { useState, useRef, useEffect } from "react";

import { Button } from "@solarteq/design-system";

import { useQuotationData } from "@src/features/quotation";

import type { ProposalCreateParams } from "../model/types";
import { captureProposalLayoutImage } from "../lib/captureProposalLayoutImage";
import { DEFAULT_PROPOSAL_PARAMS, DEFAULT_RATES } from "../model/types";
import { useProposalGeneration } from "../lib/useProposalGeneration";

interface ProposalModalProps {
  open: boolean;
  onClose: () => void;
  prefill: {
    name: string;
    address: string;
    capacity_kw: number;
  };
}

export function ProposalModal({ open, onClose, prefill }: ProposalModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { phase, errorMessage, generate, reset } = useProposalGeneration();
  const { data: quotationData } = useQuotationData();

  // 폼 상태
  const [name, setName] = useState(prefill.name);
  const [address, setAddress] = useState(prefill.address);
  const [capacityKw, setCapacityKw] = useState(prefill.capacity_kw);
  const [powerSupplyRate, setPowerSupplyRate] = useState<number>(
    DEFAULT_PROPOSAL_PARAMS.power_supply_rate
  );
  const [re100Rate, setRe100Rate] = useState<number>(
    DEFAULT_PROPOSAL_PARAMS.re100_rate
  );
  const [carbonOffsetRate, setCarbonOffsetRate] = useState<number>(
    DEFAULT_PROPOSAL_PARAMS.carbon_offset_rate
  );
  const [startPct, setStartPct] = useState(
    DEFAULT_PROPOSAL_PARAMS.efficiency.start_pct
  );
  const [dropPct, setDropPct] = useState(
    DEFAULT_PROPOSAL_PARAMS.efficiency.drop_pct
  );
  const [years, setYears] = useState(DEFAULT_PROPOSAL_PARAMS.efficiency.years);
  const [rates, setRates] = useState<Record<string, Record<string, number>>>(
    () => structuredClone(DEFAULT_RATES)
  );
  const [usageFile, setUsageFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  // 모달이 열릴 때 예상배치도면(지도+폴리곤+패널) 자동 캡처
  useEffect(() => {
    if (!open) return;

    const captureLayoutImage = async () => {
      try {
        const captureResult = await captureProposalLayoutImage(quotationData);
        if (!captureResult) return;
        setImageFile(captureResult.file);
        setImagePreviewUrl(captureResult.previewUrl);
      } catch {
        // 캡처 실패 시 무시 (수동 업로드 가능)
      }
    };

    const timer = setTimeout(captureLayoutImage, 300);
    return () => clearTimeout(timer);
  }, [open, quotationData]);

  // prefill 변경 시 동기화
  useEffect(() => {
    setName(prefill.name);
    setAddress(prefill.address);
    setCapacityKw(prefill.capacity_kw);
  }, [prefill.name, prefill.address, prefill.capacity_kw]);

  // dialog 열기/닫기
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // ESC 키로 닫기
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      handleClose();
    };
    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usageFile) return;

    const params: ProposalCreateParams = {
      name,
      address,
      capacity_kw: capacityKw,
      power_supply_rate: powerSupplyRate,
      re100_rate: re100Rate,
      carbon_offset_rate: carbonOffsetRate,
      rates,
      efficiency: { start_pct: startPct, drop_pct: dropPct, years },
    };

    await generate(params, usageFile, imageFile ?? undefined);
  };

  const handleUsageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file) {
      const ext = file.name.toLowerCase();
      if (
        !ext.endsWith(".xlsx") &&
        !ext.endsWith(".csv") &&
        !ext.endsWith(".xls")
      ) {
        setUsageFile(null);
        return;
      }
    }
    setUsageFile(file);
  };

  const isSubmitting = phase === "submitting" || phase === "polling";

  const inputClass =
    "h-9 w-full rounded-md border border-gray-300 px-3 text-right text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none";
  const labelClass = "text-xs font-medium text-gray-700";

  return (
    <dialog
      ref={dialogRef}
      className="w-full max-w-2xl rounded-xl border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <h2 className="text-lg font-bold text-gray-900">
          상세 설정 (제안서 생성)
        </h2>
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
        {/* 기본 정보 */}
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
                onChange={e => setName(e.target.value)}
                className={inputClass + " text-left"}
                required
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>설비 용량 (kW)</label>
              <input
                type="number"
                value={capacityKw}
                onChange={e =>
                  setCapacityKw(Math.floor(Number(e.target.value)))
                }
                className={inputClass}
                min={1}
                step={1}
                required
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelClass}>주소</label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className={inputClass + " text-left"}
              required
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>사용량 파일 (.xlsx / .csv)</label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleUsageFileChange}
              className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
              required
            />
            {usageFile && (
              <p className="text-xs text-gray-500">
                선택된 파일: {usageFile.name}
              </p>
            )}
            {!usageFile && (
              <p className="text-xs text-amber-600">
                15분/1시간 사용량 원본 또는 월별 납부내역 파일을 업로드할 수
                있습니다. 월별 납부내역은 표준 시간 프로파일로 환산되어 정확도가
                낮을 수 있습니다.
              </p>
            )}
          </div>
        </div>

        {/* 단가 설정 */}
        <div className="rounded-lg border border-dashed border-gray-300 bg-white">
          <div className="border-b border-dashed border-gray-300 px-4 py-2.5">
            <h3 className="text-sm font-semibold text-gray-700">
              단가 설정 (선택)
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-4 p-4">
            <div className="space-y-1">
              <label className={labelClass}>전력공급단가 (원/kWh)</label>
              <input
                type="number"
                value={powerSupplyRate}
                onChange={e => setPowerSupplyRate(Number(e.target.value))}
                className={inputClass}
                min={0.01}
                step="any"
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>RE100 단가 (원/kWh)</label>
              <input
                type="number"
                value={re100Rate}
                onChange={e => setRe100Rate(Number(e.target.value))}
                className={inputClass}
                min={0}
                step="any"
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>탄소 저감 (원/kWh)</label>
              <input
                type="number"
                value={carbonOffsetRate}
                onChange={e => setCarbonOffsetRate(Number(e.target.value))}
                className={inputClass}
                min={0}
                step="any"
              />
            </div>
          </div>
        </div>

        {/* 효율 설정 */}
        <div className="rounded-lg border border-dashed border-gray-300 bg-white">
          <div className="border-b border-dashed border-gray-300 px-4 py-2.5">
            <h3 className="text-sm font-semibold text-gray-700">
              효율 설정 (선택)
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-4 p-4">
            <div className="space-y-1">
              <label className={labelClass}>초기 효율 (%)</label>
              <input
                type="number"
                value={startPct}
                onChange={e => setStartPct(Number(e.target.value))}
                className={inputClass}
                min={0}
                max={100}
                step="any"
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>연간 감소율 (%p)</label>
              <input
                type="number"
                value={dropPct}
                onChange={e => setDropPct(Number(e.target.value))}
                className={inputClass}
                min={0}
                step="any"
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>운영 기간 (년)</label>
              <input
                type="number"
                value={years}
                onChange={e => setYears(Number(e.target.value))}
                className={inputClass}
                min={1}
                max={50}
              />
            </div>
          </div>
        </div>

        {/* 부하/계절별 요금 */}
        <div className="rounded-lg border border-dashed border-gray-300 bg-white">
          <div className="border-b border-dashed border-gray-300 px-4 py-2.5">
            <h3 className="text-sm font-semibold text-gray-700">
              부하/계절별 요금 (선택)
            </h3>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500">
                    구분
                  </th>
                  {["간절기", "하절기", "동절기"].map(season => (
                    <th
                      key={season}
                      className="px-2 py-1.5 text-center text-xs font-medium text-gray-500"
                    >
                      {season}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {["경부하", "중간부하", "최대부하"].map(load => (
                  <tr key={load}>
                    <td className="px-2 py-1.5 text-xs font-medium text-gray-700">
                      {load}
                    </td>
                    {["간절기", "하절기", "동절기"].map(season => (
                      <td key={season} className="px-1 py-1">
                        <input
                          type="number"
                          value={rates[load]?.[season] ?? 0}
                          onChange={e => {
                            const v = Number(e.target.value);
                            setRates(prev => ({
                              ...prev,
                              [load]: { ...prev[load], [season]: v },
                            }));
                          }}
                          className="h-8 w-full rounded-md border border-gray-300 px-2 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                          min={0}
                          step="any"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-right text-[10px] text-gray-400">
              단위: 원/kWh
            </p>
          </div>
        </div>

        {/* 예상배치 도면 이미지 */}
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
                    onChange={e => {
                      const file = e.target.files?.[0] ?? null;
                      if (file) {
                        setImageFile(file);
                        setImagePreviewUrl(URL.createObjectURL(file));
                      }
                    }}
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
                onChange={e => {
                  const file = e.target.files?.[0] ?? null;
                  if (file) {
                    setImageFile(file);
                    setImagePreviewUrl(URL.createObjectURL(file));
                  }
                }}
                className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-gray-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-100"
              />
            </div>
          )}
        </div>

        {/* 진행 상태 */}
        {phase === "submitting" && (
          <div className="rounded-lg bg-blue-50 p-3 text-center text-sm text-blue-700">
            <svg
              className="mx-auto mb-1 h-5 w-5 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            제안서 생성 요청 중...
          </div>
        )}

        {phase === "polling" && (
          <div className="rounded-lg bg-amber-50 p-3 text-center text-sm text-amber-700">
            <svg
              className="mx-auto mb-1 h-5 w-5 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            제안서를 생성하고 있습니다. 잠시만 기다려 주세요...
          </div>
        )}

        {phase === "completed" && (
          <div className="rounded-lg bg-green-50 p-3 text-center text-sm text-green-700">
            제안서 생성이 완료되었습니다. 다운로드가 자동으로 시작됩니다.
          </div>
        )}

        {phase === "failed" && errorMessage && (
          <div className="rounded-lg bg-red-50 p-3 text-center text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {/* 버튼 영역 */}
        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            닫기
          </button>
          <Button
            type="submit"
            disabled={isSubmitting || !usageFile || phase === "completed"}
          >
            {isSubmitting ? "생성 중..." : "제안서 생성"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
