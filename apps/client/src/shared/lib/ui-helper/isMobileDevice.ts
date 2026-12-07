const userAgent =
  typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";

export const isMobile =
  /iphone|ipad|ipod|android|blackberry|windows phone|opera mini|mobile/.test(
    userAgent
  );
