import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { isConfigured } from '../services/supabase';

/**
 * Registers the service worker and shows clear, honest banners:
 *
 *  1. "Application cached — ready for offline use" — first successful precache
 *  2. "OFFLINE" banner — reflects current connectivity & active storage mode
 *  3. "Back online" toast — explicitly states whether local records sync
 *  4. "New version available" — manual prompt so an active session is never
 *     force-reloaded unexpectedly
 */
export default function PWAUpdatePrompt() {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [reconnectedNotice, setReconnectedNotice] = useState(false);
  const wasOfflineRef = useRef(false);
  const updateTimerRef = useRef(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;
      if (updateTimerRef.current) clearInterval(updateTimerRef.current);
      // Check for a new build every hour while the app stays open.
      updateTimerRef.current = setInterval(
        () => {
          if (navigator.onLine) registration.update();
        },
        60 * 60 * 1000
      );
    },
    onRegisterError(error) {
      console.error('[pwa] service worker registration failed', error);
    },
  });

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      if (wasOfflineRef.current) {
        setReconnectedNotice(true);
        wasOfflineRef.current = false;
      }
    };
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setOnline(false);
      setReconnectedNotice(false);
    };

    if (!navigator.onLine) {
      wasOfflineRef.current = true;
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (updateTimerRef.current) clearInterval(updateTimerRef.current);
    };
  }, []);

  // Auto-dismiss transient info toasts
  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 6000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  useEffect(() => {
    if (!reconnectedNotice) return;
    const t = setTimeout(() => setReconnectedNotice(false), 9000);
    return () => clearTimeout(t);
  }, [reconnectedNotice]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4">
      {!online && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex max-w-xl items-center gap-2 rounded-lg border border-security-pending/40 bg-navy-800/95 px-4 py-2 font-mono text-xs text-security-pending shadow-lg backdrop-blur"
        >
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-security-pending" />
          <span>
            {isConfigured
              ? 'OFFLINE — Supabase actions require connectivity (not queued or synced offline)'
              : 'OFFLINE MODE — Stored on this device only (not synced to other devices)'}
          </span>
        </div>
      )}

      {online && reconnectedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex max-w-xl items-center gap-3 rounded-lg border border-blue-500/40 bg-navy-800/95 px-4 py-2 text-xs text-blue-200 shadow-lg backdrop-blur"
        >
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-blue-400" />
          <span>
            {isConfigured
              ? 'Back online — Supabase connectivity restored. Any failed offline actions were not queued.'
              : 'Back online — Local Offline Mode records remain on this device and do not sync automatically.'}
          </span>
          <button
            type="button"
            onClick={() => setReconnectedNotice(false)}
            className="text-slate-400 hover:text-white font-bold"
            aria-label="Dismiss reconnect notice"
          >
            ✕
          </button>
        </div>
      )}

      {offlineReady && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-security-active/40 bg-navy-800/95 px-4 py-2 font-mono text-xs text-security-active shadow-lg backdrop-blur"
        >
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-security-active" />
          <span>Application cached — ready for offline use</span>
        </div>
      )}

      {needRefresh && (
        <div
          role="alert"
          className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lg border border-navy-600 bg-navy-800/95 px-4 py-3 text-sm text-slate-100 shadow-lg backdrop-blur"
        >
          <span className="text-xs sm:text-sm">
            A new version of Break Glass is available. Reload only when you are not in the middle of an active session.
          </span>
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="rounded-md bg-emergency px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emergency-hover"
          >
            Reload now
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="rounded-md border border-navy-600 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-navy-700"
          >
            Later
          </button>
        </div>
      )}
    </div>
  );
}
