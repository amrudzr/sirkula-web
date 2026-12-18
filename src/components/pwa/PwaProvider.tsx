'use client';

import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Toaster } from 'react-hot-toast';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type PwaPlatform = 'ios' | 'android' | 'desktop';

export type PwaInstallOutcome =
  | 'accepted'
  | 'dismissed'
  | 'ios-guide'
  | 'in-app-browser'
  | 'manual-guide'
  | 'already-installed';

interface PwaContextValue {
  isStandalone: boolean;
  isInstalled: boolean;
  canPromptNatively: boolean;
  platform: PwaPlatform;
  isInAppBrowser: boolean;
  triggerInstall: () => Promise<PwaInstallOutcome>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || Boolean(nav.standalone);
}

function subscribeUserAgent() {
  return () => {};
}

function detectPlatform(): PwaPlatform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = window.navigator.userAgent;
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(ua) || isIPadOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function detectInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /FBAN|FBAV|Instagram|Line\/|MicroMessenger|BytedanceWebview|Musical_ly|TikTok|; wv\)/i.test(
    ua
  );
}

/**
 * Registers the minimal Service Worker and captures `beforeinstallprompt` across routes.
 */
export const PwaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedNow, setInstalledNow] = useState(false);

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );
  const platform = useSyncExternalStore<PwaPlatform>(
    subscribeUserAgent,
    detectPlatform,
    () => 'desktop'
  );
  const isInAppBrowser = useSyncExternalStore(subscribeUserAgent, detectInAppBrowser, () => false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((err) => {
          console.warn('Service worker registration skipped:', err);
        });
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalledNow(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const isInstalled = isStandalone || installedNow;

  const triggerInstall = useCallback(async (): Promise<PwaInstallOutcome> => {
    if (isInstalled) {
      return 'already-installed';
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === 'accepted') {
          setInstalledNow(true);
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        setDeferredPrompt(null);
      }
    }

    if (isInAppBrowser) {
      return 'in-app-browser';
    }

    if (platform === 'ios') {
      return 'ios-guide';
    }

    return 'manual-guide';
  }, [deferredPrompt, isInAppBrowser, isInstalled, platform]);

  return (
    <PwaContext.Provider
      value={{
        isStandalone,
        isInstalled,
        canPromptNatively: Boolean(deferredPrompt),
        platform,
        isInAppBrowser,
        triggerInstall,
      }}
    >
      {children}
      <Toaster />
    </PwaContext.Provider>
  );
};

export function usePwaInstall(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    return {
      isStandalone: false,
      isInstalled: false,
      canPromptNatively: false,
      platform: 'desktop',
      isInAppBrowser: false,
      triggerInstall: async () => 'manual-guide',
    };
  }
  return ctx;
}
