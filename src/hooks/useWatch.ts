import { deepEqual, shallowEqual } from '@del-wang/equals';
import { useCallback, useRef } from 'react';

import { ZenBox } from '../core.js';
import { NULL, type ResolveZenBox, resolveValue } from '../utils.js';
import { useCleanup } from './useCleanup.js';

interface WatchOptions {
  deep?: boolean;
  once?: boolean;
  immediate?: boolean;
}

const sameDeps = (prev: ZenBox<any>[] | null, next: Set<ZenBox<any>>) =>
  !!prev && prev.length === next.size && prev.every((dep) => next.has(dep));

/**
 * Watch a value and call a callback when it changes.
 *
 * @link https://zenbox.del.wang/en/docs/hooks/useWatch
 *
 * @example
 *
 * ```tsx
 * const counterStore = createStore({ count: 0 });
 *
 * function App() {
 *   useWatch(counterStore, (state) => {
 *     console.log(state.count); // 0, 1, 2, ...
 *   });
 *   return <div>count: {counterStore.value.count}</div>;
 * }
 * ```
 */
export function useWatch<T>(
  _watch: T | (() => T),
  onChange: (
    current: ResolveZenBox<T>,
    prev: ResolveZenBox<T>,
  ) => void | VoidFunction,
  options?: WatchOptions,
): ResolveZenBox<T> {
  const watch = (
    typeof _watch === 'function' ? _watch : () => _watch
  ) as () => ResolveZenBox<T>;

  const refs = useRef({
    initialized: false,
    triggered: false,
    prev: NULL as any,
    deps: null as ZenBox<any>[] | null,
    subscribedWatch: undefined as undefined | (() => any),
    cleanupDeps: null as null | VoidFunction,
    cleanupWatchEffect: null as null | VoidFunction,
    watch,
    onChange,
    ...options,
  });

  refs.current = { ...refs.current, watch, onChange, ...options };

  // The onChange return value is user input: only a function is a cleanup.
  const runCleanup = () => {
    const cleanup = refs.current?.cleanupWatchEffect;
    refs.current.cleanupWatchEffect = null;
    if (typeof cleanup === 'function') cleanup();
  };

  const check = useCallback(() => {
    const { initialized, watch, deep, once, immediate } = refs.current;

    if (once && refs.current.triggered) {
      return;
    }

    const [deps, current] = ZenBox.track(() => resolveValue(watch()));

    // Re-subscribe when the set of dependencies changed. If the watch function
    // itself changed, the previous value belongs to another source (a store or
    // a selector switched), so it must not be compared or reported as a change.
    const watchChanged =
      refs.current.subscribedWatch !== undefined &&
      refs.current.subscribedWatch !== watch;
    if (watchChanged || !sameDeps(refs.current.deps, deps)) {
      refs.current.cleanupDeps?.();
      const unsubscribes: VoidFunction[] = [];
      for (const dep of deps) {
        unsubscribes.push(dep.subscribe({ onChange: () => check() }));
      }
      refs.current.deps = [...deps];
      refs.current.subscribedWatch = watch;
      refs.current.cleanupDeps = () => {
        for (const unsubscribe of unsubscribes) unsubscribe();
      };
    }
    if (watchChanged) {
      // A switched source starts from its own value: reset instead of diffing.
      refs.current.prev = current;
      refs.current.initialized = true;
      return;
    }

    const equal = deep ? deepEqual : shallowEqual;
    const prev = refs.current.prev === NULL ? current : refs.current.prev;
    if (
      (!initialized && immediate) ||
      (initialized && !equal(prev, current)) // onChange
    ) {
      refs.current.triggered = true;
      runCleanup();
      const cleanup = refs.current.onChange(current, prev);
      if (typeof cleanup === 'function')
        refs.current.cleanupWatchEffect = cleanup;
      if (once) {
        refs.current.cleanupDeps?.();
        refs.current.cleanupDeps = null;
        runCleanup();
      }
    }
    refs.current.prev = current;
    refs.current.initialized = true;
  }, []);

  check();

  useCleanup(() => {
    refs.current.cleanupDeps?.();
    runCleanup();
    refs.current = null as any;
  });

  return refs.current.prev;
}
