declare global {
  interface Window {
    naverMapsReady: boolean;
    naverMapsCallbacks: (() => void)[];
  }
}

function waitForNaverMaps(): Promise<void> {
  return new Promise(resolve => {
    if (window.naverMapsReady) {
      resolve();
      return;
    }
    window.naverMapsCallbacks.push(resolve);
  });
}

export { waitForNaverMaps };
