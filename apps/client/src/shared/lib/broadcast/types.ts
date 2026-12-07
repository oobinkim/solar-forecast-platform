/**
 * BroadcastChannel을 통해 전송되는 메시지의 기본 타입
 */
export interface BroadcastMessage<T = unknown> {
  /** 메시지 타입 */
  type: string;
  /** 고유 창 ID */
  id: string;
  /** 메시지 데이터 */
  data?: T;
  /** 타임스탬프 */
  timestamp: number;
}

/**
 * 창 관리를 위한 메시지 타입
 */
export type WindowMessageType =
  | "ping"
  | "pong"
  | "heartbeat"
  | "heartbeat-ack"
  | "close"
  | "new-window";

/**
 * 창 정보 인터페이스
 */
export interface WindowInfo {
  /** 창 ID */
  id: string;
  /** 마지막 활동 시간 */
  lastSeen: number;
}

/**
 * 윈도우 메시지 데이터
 */
export interface WindowMessageData {
  /** 메시지 타입 */
  type: WindowMessageType;
  /** 창 ID */
  id: string;
}

/**
 * BroadcastChannel 설정 옵션
 */
export interface BroadcastChannelOptions {
  /** localStorage fallback 사용 여부 */
  useFallback?: boolean;
  /** heartbeat 간격 (ms) */
  heartbeatInterval?: number;
  /** 창 타임아웃 (ms) */
  windowTimeout?: number;
}
