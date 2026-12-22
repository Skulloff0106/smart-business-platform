import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_AUTO_REFRESH_MS = 10 * 60 * 1000;

// Loads page data on mount and refreshes it every 10 minutes while the page is open.
// Automatic refresh is silent: it does not replace existing content with a loading screen.
export function useAsync(fn, deps = [], autoRefreshMs = DEFAULT_AUTO_REFRESH_MS) {
  const [state, setState] = useState({
    status: 'loading',
    data: null,
    error: null,
  });
  const inFlight = useRef(false);
  const lastRunAt = useRef(0);

  const run = useCallback(async ({ silent = false } = {}) => {
    if (inFlight.current) return;

    inFlight.current = true;
    lastRunAt.current = Date.now();

    setState((current) => {
      if (silent && current.data !== null) {
        return { ...current, error: null };
      }
      return { ...current, status: 'loading', error: null };
    });

    try {
      const data = await fn();
      setState({ status: 'success', data, error: null });
    } catch (error) {
      setState((current) => {
        // Keep the last good data visible if a background refresh temporarily fails.
        if (silent && current.data !== null) {
          return {
            ...current,
            status: 'success',
            error: error.message || 'Automatic refresh failed.',
          };
        }

        return {
          status: 'error',
          data: current.data,
          error: error.message || 'Unable to load data.',
        };
      });
    } finally {
      inFlight.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  useEffect(() => {
    if (!autoRefreshMs || autoRefreshMs < 1000) return undefined;

    const refreshIfDue = () => {
      if (document.visibilityState !== 'visible') return;

      const elapsed = Date.now() - lastRunAt.current;
      if (lastRunAt.current === 0 || elapsed >= autoRefreshMs) {
        run({ silent: true });
      }
    };

    const timer = window.setInterval(refreshIfDue, Math.min(autoRefreshMs, 30000));
    window.addEventListener('focus', refreshIfDue);
    document.addEventListener('visibilitychange', refreshIfDue);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshIfDue);
      document.removeEventListener('visibilitychange', refreshIfDue);
    };
  }, [run, autoRefreshMs]);

  return {
    ...state,
    reload: () => run(),
  };
}
