import { useState, useRef, useCallback, useEffect } from "react";

import type {
  ProposalCreateParams,
  ProposalPhase,
  ProposalTaskStatus,
} from "../model/types";
import {
  submitProposal,
  pollProposalStatus,
  downloadProposal,
} from "../api/proposalApi";

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 150; // 최대 5분

interface UseProposalGenerationReturn {
  phase: ProposalPhase;
  taskStatus: ProposalTaskStatus | null;
  errorMessage: string | null;
  generate: (
    params: ProposalCreateParams,
    usageFile: File,
    imageFile?: File,
  ) => Promise<void>;
  reset: () => void;
}

export function useProposalGeneration(): UseProposalGenerationReturn {
  const [phase, setPhase] = useState<ProposalPhase>("idle");
  const [taskStatus, setTaskStatus] = useState<ProposalTaskStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const cleanup = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  // 언마운트 시 타이머 정리
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanup();
    };
  }, [cleanup]);

  const reset = useCallback(() => {
    cleanup();
    setPhase("idle");
    setTaskStatus(null);
    setErrorMessage(null);
  }, [cleanup]);

  const startPolling = useCallback(
    async (taskId: string, attempt = 0) => {
      if (!mountedRef.current) return;
      if (attempt >= MAX_POLLS) {
        setPhase("failed");
        setErrorMessage("제안서 생성 시간이 초과되었습니다.");
        return;
      }

      try {
        const status = await pollProposalStatus(taskId);
        if (!mountedRef.current) return;
        setTaskStatus(status);

        if (status.status === "SUCCESS") {
          setPhase("completed");
          // 자동 다운로드
          if (status.download_url) {
            const filename = status.download_url
              .split("/")
              .filter(Boolean)
              .pop();
            if (filename) {
              const blob = await downloadProposal(filename);
              if (!mountedRef.current) return;
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = filename;
              a.click();
              URL.revokeObjectURL(url);
            }
          }
          return;
        }

        if (status.status === "FAILURE") {
          setPhase("failed");
          setErrorMessage(status.error ?? "제안서 생성에 실패했습니다.");
          return;
        }

        // 아직 진행 중 — 다음 폴링 스케줄
        pollTimerRef.current = setTimeout(
          () => void startPolling(taskId, attempt + 1),
          POLL_INTERVAL_MS,
        );
      } catch (err) {
        if (!mountedRef.current) return;
        setPhase("failed");
        setErrorMessage(
          err instanceof Error ? err.message : "상태 조회 중 오류 발생",
        );
      }
    },
    [],
  );

  const generate = useCallback(
    async (
      params: ProposalCreateParams,
      usageFile: File,
      imageFile?: File,
    ) => {
      cleanup();
      setPhase("submitting");
      setErrorMessage(null);
      setTaskStatus(null);

      try {
        const result = await submitProposal(params, usageFile, imageFile);
        if (!mountedRef.current) return;
        setPhase("polling");
        await startPolling(result.task_id);
      } catch (err) {
        if (!mountedRef.current) return;
        setPhase("failed");
        setErrorMessage(
          err instanceof Error ? err.message : "제안서 생성 요청 실패",
        );
      }
    },
    [cleanup, startPolling],
  );

  return { phase, taskStatus, errorMessage, generate, reset };
}
