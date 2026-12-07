import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";

import { getMsUntilNextMidnight } from "./getMsUntilNextMidnight";

async function fetchTemplatePdf(): Promise<ArrayBuffer | null> {
  const res = await fetch("/api/file/template");
  if (!res.ok) return null;

  const buf = await res.arrayBuffer();
  if (!buf || buf.byteLength === 0) return null;

  return buf;
}

/**
 * 템플릿 PDF를 가져오는 Query Hook
 *
 * 당일(로컬 타임존 자정 기준) 캐싱 적용:
 * - queryKey에 날짜를 포함하여 자정 이후 자동 갱신
 * - staleTime을 다음 자정까지 남은 ms로 설정
 * - data === null: 템플릿 없음 또는 실패
 * - 실패 시에도 base PDF 다운로드는 정상 진행
 */
export function useTemplatePdfQuery() {
  const todayKey = dayjs().format("YYYY-MM-DD");
  const staleTime = getMsUntilNextMidnight();

  return useQuery({
    queryKey: ["pdf-template", todayKey],
    queryFn: fetchTemplatePdf,
    staleTime,
    gcTime: staleTime,
    retry: false,
  });
}
