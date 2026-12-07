/**
 * Initialize MSW for development environment
 */
export async function initMSW(): Promise<void> {
  if (typeof window === "undefined") {
    // Node.js environment (testing) - only import when actually needed
    return;
  }

  // Browser environment (development)
  const { worker } = await import("./browser");

  await worker.start({
    onUnhandledRequest(request, print) {
      const url = new URL(request.url);
      const ignoredHosts = [
        "oapi.map.naver.com",
        "nrbe.map.naver.net",
        "static.naver.net",
        "nelo.navercorp.com",
        "maps.apigw.ntruss.com",
      ];
      const isNaverRequest = ignoredHosts.some(host =>
        url.hostname.includes(host)
      );
      const isLocalAsset =
        url.pathname.startsWith("/src/") ||
        url.pathname.startsWith("/locales/") ||
        url.pathname.startsWith("/node_modules/");
      if (isNaverRequest || isLocalAsset) {
        return;
      }
      print.warning();
    },
    serviceWorker: {
      url: "/mockServiceWorker.js",
    },
  });

  console.debug("🔶 MSW enabled for development");
}
