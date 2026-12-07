import type {
  WindowInfo,
  WindowMessageType,
  BroadcastChannelOptions,
  WindowMessageData,
} from "./types";

import { createChannel } from ".";

/**
 * 브라우저 창/탭 관리자
 */
export class WindowManager {
  private static instances: Map<string, WindowManager> = new Map();
  private channel: ReturnType<typeof createChannel<WindowMessageData>>;
  private windowId: string;
  private windows: Map<string, WindowInfo> = new Map();
  private listeners: Set<() => void> = new Set();
  private newWindowListeners: Set<(message: WindowMessageData) => void> =
    new Set();
  private heartbeatInterval: number = 0;
  private cleanupInterval: number = 0;
  private initializationPromise: Promise<void> | null = null;

  private readonly HEARTBEAT_INTERVAL = 5000; // 5초
  private readonly WINDOW_TIMEOUT = 10000; // 10초

  static getInstance(
    pageId?: string,
    options?: BroadcastChannelOptions
  ): WindowManager {
    const channelName = pageId
      ? `solar-teq-windows-${pageId}`
      : "solar-teq-windows";

    if (!WindowManager.instances.has(channelName)) {
      WindowManager.instances.set(
        channelName,
        new WindowManager(channelName, options)
      );
    }
    return WindowManager.instances.get(channelName)!;
  }

  constructor(
    channelName: string = "solar-teq-windows",
    options: BroadcastChannelOptions = {}
  ) {
    this.windowId = crypto.randomUUID();
    this.channel = createChannel<WindowMessageData>(channelName, options);

    this.setupEventHandlers();
    this.startHeartbeat();
    this.startCleanup();

    // 자기 자신만 windows Map에 등록 (이전 stale 항목들 제거)
    this.windows.clear();
    this.updateWindowInfo(this.windowId);

    // 초기화 Promise 생성
    this.initializationPromise = new Promise(resolve => {
      // 초기 핑 후 약간의 지연으로 다른 창들의 응답을 기다림
      this.sendMessage("ping");
      setTimeout(() => {
        resolve();
      }, 500); // 500ms 대기
    });
  }

  /**
   * 다른 창이 있는지 확인
   */
  hasOtherWindows(): boolean {
    const now = Date.now();
    let otherWindowCount = 0;

    // 자기 자신을 제외한 유효한 창만 카운트
    for (const [id, info] of this.windows) {
      if (id !== this.windowId && now - info.lastSeen <= this.WINDOW_TIMEOUT) {
        otherWindowCount++;
      }
    }

    console.log("WindowManager.hasOtherWindows:", {
      windowId: this.windowId,
      totalWindows: this.windows.size,
      otherWindowCount,
      windows: Array.from(this.windows.entries()),
    });

    return otherWindowCount > 0;
  }

  /**
   * 초기화가 완료될 때까지 대기
   */
  async waitForInitialization(): Promise<void> {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
  }

  /**
   * 활성 창 개수 반환
   */
  getActiveWindowCount(): number {
    return this.windows.size;
  }

  /**
   * 상태 변경 구독
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * 새 창 열림 구독
   */
  onNewWindow(listener: (message: WindowMessageData) => void): () => void {
    this.newWindowListeners.add(listener);
    return () => this.newWindowListeners.delete(listener);
  }

  /**
   * 정리 (페이지가 닫힘 때만 호출)
   */
  private destroy(): void {
    this.sendMessage("close");
    this.stopHeartbeat();
    this.stopCleanup();
    this.channel.close();
    this.listeners.clear();
    this.newWindowListeners.clear();
    this.windows.clear();
    this.initializationPromise = null;

    // 인스턴스 Map에서 제거
    for (const [key, instance] of WindowManager.instances) {
      if (instance === this) {
        WindowManager.instances.delete(key);
        break;
      }
    }
  }

  private setupEventHandlers(): void {
    // ping 메시지
    this.channel.subscribe("ping", message => {
      if (message.id !== this.windowId) {
        this.sendMessage("pong");
        this.updateWindowInfo(message.id);
      }
    });

    // pong 메시지
    this.channel.subscribe("pong", message => {
      if (message.id !== this.windowId) {
        this.updateWindowInfo(message.id);
      }
    });

    // heartbeat 메시지
    this.channel.subscribe("heartbeat", message => {
      if (message.id !== this.windowId) {
        this.sendMessage("heartbeat-ack");
        this.updateWindowInfo(message.id);
      }
    });

    // heartbeat-ack 메시지
    this.channel.subscribe("heartbeat-ack", message => {
      if (message.id !== this.windowId) {
        this.updateWindowInfo(message.id);
      }
    });

    // close 메시지
    this.channel.subscribe("close", message => {
      if (message.id !== this.windowId) {
        this.windows.delete(message.id);
        this.notifyListeners();
      }
    });

    // 창 닫힘 이벤트
    window.addEventListener("beforeunload", () => {
      this.destroy();
    });
  }

  private sendMessage(type: WindowMessageType): void {
    this.channel.post(type, { type, id: this.windowId });
  }

  private updateWindowInfo(id: string): void {
    const wasNewWindow = !this.windows.has(id);
    const now = Date.now();
    this.windows.set(id, { id, lastSeen: now });

    if (wasNewWindow) {
      // 새 창이 열렸을 때 알림
      if (id !== this.windowId) {
        this.notifyNewWindowListeners({ type: "new-window", id });
      }
      this.notifyListeners();
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = window.setInterval(() => {
      this.sendMessage("heartbeat");
      // 자기 자신의 정보도 업데이트하여 만료 방지
      this.updateWindowInfo(this.windowId);
    }, this.HEARTBEAT_INTERVAL);
  }

  private startCleanup(): void {
    this.cleanupInterval = window.setInterval(() => {
      const now = Date.now();
      let changed = false;

      for (const [id, info] of this.windows) {
        if (now - info.lastSeen > this.WINDOW_TIMEOUT) {
          this.windows.delete(id);
          changed = true;
        }
      }

      if (changed) {
        this.notifyListeners();
      }
    }, this.WINDOW_TIMEOUT);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
  }

  private stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  private notifyNewWindowListeners(message: WindowMessageData): void {
    this.newWindowListeners.forEach(listener => listener(message));
  }
}
