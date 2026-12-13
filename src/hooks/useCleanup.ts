import { useEffect, useRef } from 'react';

import { isDev } from '../utils.js';

/**
 * Whether the StrictMode-aware path is needed.
 *
 * Evaluated lazily: some ESM runtimes have no `process` global, and reading
 * `process.env` at module scope would break importing the library there.
 * Bundlers fold `process.env.NODE_ENV` into a literal, so a production build
 * can still drop the development handling.
 */
const strictModeAware = () => isDev();

/**
 * Setup a cleanup function that will be called the component unmounts.
 *
 * Also works in **React Strict Mode** to ensure the cleanup function is called only once.
 */
export function useCleanup(cleanup: () => void) {
  const refs = useRef({ render: 0, mount: 0, strictMode: false });
  // Both hooks always run: the branch is inside the effect callbacks, not
  // around the hooks themselves, so the hook order never changes.
  if (strictModeAware() && refs.current.mount < 1) {
    refs.current.render++;
    if (refs.current.render > 1) refs.current.strictMode = true;
  }
  useEffect(() => {
    if (!strictModeAware()) return cleanup; // react strict mode only in development
    refs.current.mount++;
    return () => {
      if (refs.current.strictMode && refs.current.mount !== 2) {
        return; // in react strict mode, we need to cleanup after the second mount
      }
      cleanup();
    };
  }, []);
}
