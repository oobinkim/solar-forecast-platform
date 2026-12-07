// 네이버 지도 전역 타입 선언
declare global {
  interface Window {
    naver: {
      maps: {
        Service: {
          geocode: (
            params: { query: string },
            callback: (status: number, response: unknown) => void
          ) => void;
          Status: {
            ERROR: number;
            OK: number;
          };
        };
        LatLng: unknown;
        Marker: unknown;
      };
    };
  }
}

export {};
