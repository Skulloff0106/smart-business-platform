import { useCallback, useEffect, useState } from 'react';

// Runs an async function on mount (and when deps change) and exposes loading / error / data.
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const run = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const data = await fn();
      setState({ status: 'success', data, error: null });
    } catch (err) {
      setState({ status: 'error', data: null, error: err.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { ...state, reload: run };
}
