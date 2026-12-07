import type { BroadcastMessage, BroadcastChannelOptions } from "./types";

/**
 * 타입 안전한 BroadcastChannel 래퍼
 */
export class TypedBroadcastChannel<T = unknown> {
  private channel: BroadcastChannel | null = null;
  private fallbackChannel: StorageChannel<T> | null = null;
  private listeners: Map<string, Set<(message: BroadcastMessage<T>) => void>> =
    new Map();

  constructor(name: string, options: BroadcastChannelOptions = {}) {
    // BroadcastChannel 지원 확인
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(name);
      this.channel.onmessage = this.handleMessage.bind(this);
    } else if (options.useFallback) {
      // localStorage fallback
      this.fallbackChannel = new StorageChannel<T>(name);
      this.fallbackChannel.setOnMessage(this.handleMessage.bind(this));
    } else {
      throw new Error("BroadcastChannel is not supported");
    }
  }

  /**
   * 메시지 발행
   */
  post(type: string, data?: T): void {
    const message: BroadcastMessage<T> = {
      type,
      id: crypto.randomUUID(),
      data,
      timestamp: Date.now(),
    };

    if (this.channel) {
      this.channel.postMessage(message);
    } else if (this.fallbackChannel) {
      this.fallbackChannel.postMessage(message);
    } else {
      console.warn("No broadcast channel available");
    }
  }

  /**
   * 메시지 구독
   */
  subscribe(
    type: string,
    listener: (message: BroadcastMessage<T>) => void
  ): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }

    this.listeners.get(type)!.add(listener);

    // 구독 해제 함수 반환
    return () => {
      this.listeners.get(type)?.delete(listener);
    };
  }

  /**
   * 채널 닫기
   */
  close(): void {
    if (this.channel) {
      this.channel.close();
    }
    if (this.fallbackChannel) {
      this.fallbackChannel.close();
    }
    this.listeners.clear();
  }

  private handleMessage(event: MessageEvent<BroadcastMessage<T>>): void {
    const { type } = event.data;
    const typeListeners = this.listeners.get(type);

    if (typeListeners) {
      typeListeners.forEach(listener => listener(event.data));
    }
  }
}

/**
 * localStorage 기반 fallback 채널
 */
class StorageChannel<T> {
  private storageKey: string;
  private onmessageHandler: (event: MessageEvent<BroadcastMessage<T>>) => void =
    () => {};

  constructor(name: string) {
    this.storageKey = `broadcast_${name}`;

    // storage 이벤트 리스너
    window.addEventListener("storage", e => {
      if (e.key === this.storageKey && e.newValue) {
        try {
          const message = JSON.parse(e.newValue) as BroadcastMessage<T>;
          this.onmessageHandler({ data: message } as MessageEvent<
            BroadcastMessage<T>
          >);
        } catch {
          // 무시
        }
      }
    });
  }

  setOnMessage(
    handler: (event: MessageEvent<BroadcastMessage<T>>) => void
  ): void {
    this.onmessageHandler = handler;
  }

  postMessage(message: BroadcastMessage<T>): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(message));
      // 같은 탭에서도 동작하도록 이벤트 트리거
      setTimeout(() => {
        localStorage.removeItem(this.storageKey);
      }, 0);
    } catch {
      // localStorage 사용 불가 시 무시
    }
  }

  close(): void {
    // 정리할 리소스 없음
  }
}

/**
 * 타입 안전 채널 생성 팩토리 함수
 */
export function createChannel<T>(
  name: string,
  options?: BroadcastChannelOptions
): TypedBroadcastChannel<T> {
  return new TypedBroadcastChannel<T>(name, options);
}
