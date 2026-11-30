export interface SharedResource<T> {
  getSnapshot: () => T | undefined;
  subscribe: (listener: () => void) => () => void;
  refresh: (loader: () => Promise<T>) => Promise<T>;
  set: (value: T) => void;
  clear: () => void;
}

export function createSharedResource<T>(key: string, initialValue?: T): SharedResource<T> {
  let value = initialValue;
  let inFlight: Promise<T> | null = null;
  const listeners = new Set<() => void>();

  const notify = () => {
    for (const listener of listeners) listener();
  };

  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh(loader) {
      if (inFlight) return inFlight;

      let request: Promise<T>;
      request = loader()
        .then((nextValue) => {
          value = nextValue;
          notify();
          return nextValue;
        })
        .finally(() => {
          if (inFlight === request) inFlight = null;
        });

      inFlight = request;
      return request;
    },
    set(nextValue) {
      value = nextValue;
      notify();
    },
    clear() {
      value = undefined;
      notify();
    },
  };
}
