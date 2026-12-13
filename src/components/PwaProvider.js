'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const PwaContext = createContext({
  canInstall: false,
  promptInstall: async () => false,
});

export function PwaProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let swRegistration = null;
    let reloading = false;
    const hadController =
      'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);

    function handleControllerChange() {
      // Only reload when an updated SW replaces a previously active SW (not first install)
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    }

    function checkForSwUpdate() {
      if (swRegistration) {
        swRegistration.update().catch(() => {});
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        checkForSwUpdate();
      }
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          swRegistration = registration;

          // Prompt any waiting worker to activate immediately
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }

          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (
                installing.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                installing.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });

          // Check immediately on page load for newer Vercel deployments
          registration.update().catch(() => {});
        })
        .catch((err) => {
          console.warn('Service worker registration skipped:', err?.message || err);
        });

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('focus', checkForSwUpdate);
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', checkForSwUpdate);
      }
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return choice?.outcome === 'accepted';
    } catch {
      setDeferredPrompt(null);
      return false;
    }
  }, [deferredPrompt]);

  return (
    <PwaContext.Provider value={{ canInstall: Boolean(deferredPrompt), promptInstall }}>
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}
