export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return Math.min(window.innerWidth, window.innerHeight) < 768;
}

export function isPortraitMobileViewport() {
  if (!isMobileViewport()) return false;
  return window.innerHeight > window.innerWidth;
}

export function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export async function requestMobileLandscape() {
  if (!isMobileViewport()) return false;
  try {
    const el = document.documentElement;
    if (!isFullscreenActive()) {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    }
  } catch {
    // Fullscreen may require a direct user gesture on some mobile browsers
  }
  try {
    if (window.screen?.orientation?.lock) {
      await window.screen.orientation.lock('landscape');
    }
  } catch {
    // Orientation lock not supported on all browsers; CSS landscape fallback handles it
  }
  return isFullscreenActive();
}

export async function releaseMobileLandscape() {
  try {
    if (window.screen?.orientation?.lock) {
      await window.screen.orientation.lock('portrait');
    }
  } catch {
    // Ignore if portrait lock requires fullscreen or isn't supported
  }
  try {
    if (isFullscreenActive()) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      }
    }
  } catch {
    // Ignore
  }
  try {
    if (window.screen?.orientation?.unlock) {
      setTimeout(() => {
        try {
          window.screen.orientation.unlock();
        } catch {
          // Ignore
        }
      }, 300);
    }
  } catch {
    // Ignore
  }
}
