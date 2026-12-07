import { useState, useEffect } from "react";

import type { QuotationData } from "../model";

import { loadQuotationData } from ".";

/**
 * localStorage에서 견적 데이터를 로드하는 훅
 * 컴포넌트 마운트 시 자동으로 데이터 로드
 */
export function useQuotationData() {
  const [data, setData] = useState<QuotationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const loadedData = loadQuotationData();
      setData(loadedData);
      setError(null);
    } catch (err) {
      console.error("Failed to load quotation data:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { data, isLoading, error };
}
