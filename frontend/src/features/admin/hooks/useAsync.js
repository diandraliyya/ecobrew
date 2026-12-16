import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsync(fn, deps = []) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });

  const fnRef = useRef(fn);
  const counter = useRef(0);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const run = useCallback(() => {
    const id = ++counter.current;

    setState((s) => ({
      ...s,
      loading: true,
      error: null,
    }));

    Promise.resolve()
      .then(() => fnRef.current())
      .then((res) => {
        if (id === counter.current) {
          setState({
            data: res,
            loading: false,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (id === counter.current) {
          setState((s) => ({
            ...s,
            loading: false,
            error,
          }));
        }
      });
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) run();
    });

    return () => {
      cancelled = true;
      counter.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: run };
}

export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return v;
}
