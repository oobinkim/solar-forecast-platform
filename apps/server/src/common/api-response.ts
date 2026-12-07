export interface ApiResponse<T> {
  status: boolean;
  statusCode: number;
  message: string | null;
  data: T;
}

export function success<T>(data: T, statusCode = 200): ApiResponse<T> {
  return {
    status: true,
    statusCode,
    message: null,
    data,
  };
}

export function failure(
  statusCode: number,
  message: string
): ApiResponse<null> {
  return {
    status: false,
    statusCode,
    message,
    data: null,
  };
}
