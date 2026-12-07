import { useState, useEffect, useCallback, useMemo } from "react";

import { WindowManager } from ".";

/**
 * 윈도우 관리 상태를 사용하는 React 훅
 */
export function useWindowManager(pageId?: string) {
  const manager = useMemo(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return WindowManager.getInstance(pageId);
  }, [pageId]);

  const [isInitialized, setIsInitialized] = useState(false);
  const [hasOtherWindows, setHasOtherWindows] = useState(false);
  const [activeWindowCount, setActiveWindowCount] = useState(1);
  const [isLaterWindow, setIsLaterWindow] = useState(false);

  // 새 창 알림 콜백
  const onNewWindow = useCallback(
    (callback: () => void) => {
      if (!manager) {
        return () => {};
      }

      return manager.onNewWindow(() => {
        callback();
      });
    },
    [manager]
  );

  useEffect(() => {
    if (!manager) {
      return;
    }

    // 초기화 대기
    const initialize = async () => {
      await manager.waitForInitialization();

      // 초기화 완료 시점에 다른 창이 있으면 이 창이 나중에 열린 것
      const hadOtherWindows = manager.hasOtherWindows();
      setIsLaterWindow(hadOtherWindows);
      setIsInitialized(true);

      // 초기화 후 상태 업데이트
      setHasOtherWindows(hadOtherWindows);
      setActiveWindowCount(manager.getActiveWindowCount());
    };

    void initialize();

    // 상태 변경 구독만 담당
    const unsubscribe = manager.subscribe(() => {
      setHasOtherWindows(manager.hasOtherWindows());
      setActiveWindowCount(manager.getActiveWindowCount());
    });

    return () => {
      unsubscribe();
    };
  }, [manager]);

  return {
    hasOtherWindows,
    activeWindowCount,
    isInitialized,
    isLaterWindow,
    onNewWindow,
  };
}
