import { useCallback, useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from '../services/apiClient';

type State<T> = { data: T | null; loading: boolean; error: string | null };

/**
 * Small data-fetching hook with cancellation and one automatic retry.
 * Fetchers must accept an AbortSignal and use it in the API call.
 */
export function useApi<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: unknown[], enabled = true) {
  const [state, setState] = useState<State<T>>({ data: null, loading: enabled, error: null });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!enabled) return;
      setState((current) => ({ ...current, loading: true, error: null }));
      try {
        const data = await fetcherRef.current(signal);
        if (!signal.aborted) setState({ data, loading: false, error: null });
      } catch {
        if (signal.aborted) return;
        try {
          const data = await fetcherRef.current(signal);
          if (!signal.aborted) setState({ data, loading: false, error: null });
        } catch (error) {
          if (!signal.aborted) {
            setState((current) => ({ ...current, loading: false, error: apiErrorMessage(error) }));
          }
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, ...deps],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    return load(controller.signal);
  }, [load]);

  return { ...state, refetch, setData: (data: T) => setState((current) => ({ ...current, data })) };
}
