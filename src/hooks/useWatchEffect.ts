import { useEffect, useRef } from 'react';

import { ZenBox } from '../core.js';
import { useCleanup } from './useCleanup.js';

/**
 * Watch a value and call a callback when it changes.
 *
 * @link https://zenbox.del.wang/en/docs/hooks/useWatchEffect
 *
 * @example
 *
 * ```tsx
 * const counterStore = createStore({ count: 0 });
 *
 * function App() {
 *   useWatchEffect(() => {
 *     console.log(counterStore.value.count); // 0, 1, 2, ...
 *   });
 *   return <div>count: {counterStore.value.count}</div>;
 * }
 * ```
 */
export function useWatchEffect(watch: () => void | VoidFunction): void {
  const refs = useRef({
    watch,
    deps: null as ZenBox<any>[] | null,
    cleanupDeps: null as null | VoidFunction,
    cleanupEffect: null as null | void | VoidFunction,
  });

  refs.current = { ...refs.current, watch };

  const run = () => {
    const { deps } = refs.current;
    // Collect dependencies and run the effect in the same pass.
    const [next, cleanup] = ZenBox.track(() => refs.current.watch());

    // A render or a notification from an unrelated store must not repeat the
    // effect, so keep the current subscriptions and drop the extra run.
    const unchanged =
      !!deps && deps.length === next.size && deps.every((d) => next.has(d));
    if (unchanged) {
      cleanup?.();
      return;
    }

    refs.current.cleanupEffect?.();
    refs.current.cleanupDeps?.();
    refs.current.cleanupEffect = cleanup;
    refs.current.deps = [...next];
    const unsubscribes: VoidFunction[] = [];
    for (const dep of next) {
      unsubscribes.push(dep.subscribe({ onChange: run }));
    }
    refs.current.cleanupDeps = () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  };

  // Deferred to an effect so that plain re-renders never re-run it.
  useEffect(() => {
    run();
  }, []);

  useCleanup(() => {
    refs.current.cleanupDeps?.();
    refs.current.cleanupEffect?.();
    refs.current = null as any;
  });
}
