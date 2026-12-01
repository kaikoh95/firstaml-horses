import { useCallback, useEffect, useRef, useState } from 'react';

export type Resource<T> = {
  data: T | null;
  loading: boolean;
  slow: boolean;
  error: string;
  reload: () => void;
};

export function useResource<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const loader = useRef(load);
  loader.current = load;
  const generation = useRef(0),
    controller = useRef<AbortController | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key: string | null;
    data: T | null;
    error: string;
    loading: boolean;
    slow: boolean;
  }>({ key, data: null, error: '', loading: key !== null, slow: false });
  useEffect(() => {
    const token = ++generation.current,
      abort = new AbortController();
    controller.current = abort;
    if (key === null) {
      setState({ key, data: null, error: '', loading: false, slow: false });
      return () => abort.abort();
    }
    setState((previous) => ({
      key,
      data: previous.key === key ? previous.data : null,
      error: '',
      loading: true,
      slow: false,
    }));
    const timer = setTimeout(() => {
      if (generation.current === token) setState((previous) => ({ ...previous, slow: true }));
    }, 2000);
    loader
      .current(abort.signal)
      .then((data) => {
        if (generation.current === token && !abort.signal.aborted)
          setState({ key, data, error: '', loading: false, slow: false });
      })
      .catch((error) => {
        if (generation.current === token && !abort.signal.aborted)
          setState((previous) => ({
            ...previous,
            error: error instanceof Error ? error.message : 'Could not load this record.',
            loading: false,
            slow: false,
          }));
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [key, attempt]);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const replace = useCallback((data: T, nextKey?: string) => {
    generation.current++;
    controller.current?.abort();
    setState((previous) => ({
      ...previous,
      key: nextKey ?? previous.key,
      data,
      error: '',
      loading: false,
      slow: false,
    }));
  }, []);
  // Never expose the previous animal for a new key during the effect's first frame.
  return {
    ...state,
    ...(state.key !== key ? { data: null, error: '', loading: key !== null, slow: false } : {}),
    reload,
    replace,
  };
}
