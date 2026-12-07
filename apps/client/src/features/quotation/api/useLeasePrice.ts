import { useState, useEffect } from "react";

import { Alert } from "@solarteq/design-system";

import { api, useWindowManager } from "@src/shared";

import { PANEL_CAPACITY_WATT, LEASE_RATE_PER_KWH } from "../model";

import type { LeasePriceResponse } from "../model";

interface LeasePriceApiResponse {
  readonly status: boolean;
  readonly statusCode: number;
  readonly message: string | null;
  readonly data:
    | LeasePriceResponse
    | {
        readonly status: boolean;
        readonly code: number;
        readonly message: string | null;
        readonly data: LeasePriceResponse;
      };
}

function isLeasePriceResponse(
  value: LeasePriceApiResponse["data"] | null | undefined
): value is LeasePriceResponse {
  return Boolean(
    value &&
    typeof value === "object" &&
    "calculations" in value &&
    "yearly_breakdown" in value
  );
}

function unwrapLeasePriceResponse(
  response: LeasePriceApiResponse
): LeasePriceResponse | null {
  if (!response.status || !response.data) {
    return null;
  }

  if (isLeasePriceResponse(response.data)) {
    return response.data;
  }

  if (response.data.status && isLeasePriceResponse(response.data.data)) {
    return response.data.data;
  }

  return null;
}

let hasShownDuplicateAlert = false;

function showDuplicateTabAlert() {
  if (hasShownDuplicateAlert) return;
  hasShownDuplicateAlert = true;

  void Alert.show({
    title: "견적 결과를 찾을 수 없어요",
    message: "다른 창이 열려 있거나 세션이 만료되었습니다.",
    confirmText: "닫기",
    onConfirm: () => {
      window.close();
      setTimeout(() => {
        if (window.closed) return;
        if (history.length > 1) {
          history.back();
          return;
        }
        location.replace("/");
      }, 100);
    },
  });
}

export function useLeasePrice(panelCount: number) {
  const [leaseData, setLeaseData] = useState<LeasePriceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { hasOtherWindows, isInitialized, isLaterWindow } =
    useWindowManager("quotation");

  useEffect(() => {
    if (hasOtherWindows && isInitialized && isLaterWindow) {
      showDuplicateTabAlert();
    }
  }, [hasOtherWindows, isInitialized, isLaterWindow]);

  useEffect(() => {
    const calculateLeasePrice = async () => {
      if (panelCount <= 0 || !isInitialized || hasOtherWindows) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await api
          .post("api/lease-comparison/", {
            json: {
              panel_count: panelCount,
              generation_capacity_kw: (panelCount * PANEL_CAPACITY_WATT) / 1000,
              lease_rate: LEASE_RATE_PER_KWH,
            },
          })
          .json<LeasePriceApiResponse>();

        const leasePriceData = unwrapLeasePriceResponse(response);

        if (!leasePriceData) {
          throw new Error("Invalid lease comparison response");
        }

        setLeaseData(leasePriceData);
      } catch (err: unknown) {
        console.error("Failed to calculate lease comparison:", err);
        setError("리스 비교 계산에 실패했습니다.");
      } finally {
        setIsLoading(false);
      }
    };

    void calculateLeasePrice();
  }, [panelCount, hasOtherWindows, isInitialized]);

  return {
    leaseData,
    isLoading,
    error,
    hasDuplicateTab: hasOtherWindows && isInitialized,
  };
}
