import { useEffect, useRef, useCallback } from "react";

import type { BroadcastMessage, BroadcastChannelOptions } from "./types";

import { createChannel } from ".";

/**
 * BroadcastChannel을 사용하는 React 훅
 */
export function useBroadcastChannel<T = unknown>(
  name: string,
  type: string,
  callback: (message: BroadcastMessage<T>) => void,
  options?: BroadcastChannelOptions
) {
  const channelRef = useRef<ReturnType<typeof createChannel<T>> | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // callback을 useCallback으로 감싸서 stale closure 방지
  const stableCallback = useCallback(
    (message: BroadcastMessage<T>) => {
      callback(message);
    },
    [callback]
  );

  useEffect(() => {
    // 채널 생성
    channelRef.current = createChannel<T>(name, options);

    // 메시지 구독
    unsubscribeRef.current = channelRef.current.subscribe(type, stableCallback);

    return () => {
      // 정리
      unsubscribeRef.current?.();
      channelRef.current?.close();
    };
  }, [name, type, stableCallback, options]);

  /**
   * 메시지 발행
   */
  const post = useCallback(
    (data?: T) => {
      channelRef.current?.post(type, data);
    },
    [type]
  );

  return { post };
}
