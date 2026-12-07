interface RESPONSE<T> {
  readonly status: number; // http status
  readonly message?: string | null; // 성공 시 없을 수 있음
  readonly data: T;
}

export type { RESPONSE };
