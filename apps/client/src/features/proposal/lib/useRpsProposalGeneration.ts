import { useCallback, useEffect, useRef, useState } from "react";

import {
  downloadProposal,
  pollProposalStatus,
} from "../api/proposalApi";
import { submitRpsProposal } from "../api/rpsProposalApi";
import type {
  ProposalPhase,
  ProposalTaskStatus,
  RpsProposalCreateParams,
} from "../model/types";

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 150;

interface UseRpsProposalGenerationReturn {
  phase: ProposalPhase;
  taskStatus: ProposalTaskStatus | null;
  errorMessage: string | null;
  generate: (
    params: RpsProposalCreateParams,
    imageFile?: File,
  ) => Promise<void>;
  reset: () => void;
}

export function useRpsProposalGeneration(): UseRpsProposalGenerationReturn {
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
      if (!mountedRef.current) {
        return;
      }
      if (attempt >= MAX_POLLS) {
        setPhase("failed");
        setErrorMessage("RPS 제안서 생성 시간이 초과되었습니다.");
        return;
      }
      try {
        const status = await pollProposalStatus(taskId);
        if (!mountedRef.current) {
          return;
        }
        setTaskStatus(status);
        if (status.status === "SUCCESS") {
          setPhase("completed");
          const filename = status.download_url
            ?.split("/")
            .filter(Boolean)
            .pop();
          if (!filename) {
            return;
          }
          const blob = await downloadProposal(filename);
          if (!mountedRef.current) {
            return;
          }
          const url = URL.createObjectURL(blob);
          const anchorElement = document.createElement("a");
          anchorElement.href = url;
          anchorElement.download = filename;
          anchorElement.click();
          URL.revokeObjectURL(url);
          return;
        }
        if (status.status === "FAILURE") {
          setPhase("failed");
          setErrorMessage(status.error ?? "RPS 제안서 생성에 실패했습니다.");
          return;
        }
        pollTimerRef.current = setTimeout(
          () => void startPolling(taskId, attempt + 1),
          POLL_INTERVAL_MS,
        );
      } catch (error) {
        if (!mountedRef.current) {
          return;
        }
        setPhase("failed");
        setErrorMessage(
          error instanceof Error ? error.message : "상태 조회 중 오류 발생",
        );
      }
    },
    [],
  );

  const generate = useCallback(
    async (params: RpsProposalCreateParams, imageFile?: File) => {
      cleanup();
      setPhase("submitting");
      setTaskStatus(null);
      setErrorMessage(null);
      try {
        const result = await submitRpsProposal(params, imageFile);
        if (!mountedRef.current) {
          return;
        }
        setPhase("polling");
        await startPolling(result.task_id);
      } catch (error) {
        if (!mountedRef.current) {
          return;
        }
        setPhase("failed");
        setErrorMessage(
          error instanceof Error ? error.message : "RPS 제안서 생성 요청 실패",
        );
      }
    },
    [cleanup, startPolling],
  );

  return { phase, taskStatus, errorMessage, generate, reset };
}
