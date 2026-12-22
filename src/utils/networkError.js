export function isOfflineOrNetworkError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }

  const message = String(err?.message || err || '').toLowerCase();
  return (
    err?.name === 'TypeError' ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network request failed') ||
    message.includes('load failed') ||
    message.includes('offline')
  );
}

export function formatOnlineError(err, action = 'complete this action') {
  if (isOfflineOrNetworkError(err)) {
    return new Error(
      `You appear to be offline. Cannot ${action} while connected to the online Supabase backend. Reconnect to the internet and try again; changes are not queued or synced automatically.`
    );
  }
  return err instanceof Error ? err : new Error(String(err));
}
