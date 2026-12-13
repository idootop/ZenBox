import {
  createContext,
  type PropsWithChildren,
  useContext,
  useRef,
} from 'react';

import { createStore, type State, type ZenBox } from '../core.js';
import { mergeState } from '../utils.js';

/**
 * Create isolated, component-scoped stores with React Context integration.
 *
 * Every mounted provider owns its own store. `actions` exists so the plain
 * functions defined in `initialState` can read and write that store: each action
 * call is bound to the store it belongs to before it runs, so several instances
 * never affect each other. Inside an `async` action, capture `getStore()`
 * before the first `await` to keep that binding. Inside components, use the
 * store returned by `useFindStore()`.
 *
 * @link https://zenbox.del.wang/en/docs/core/createProvider
 *
 * @example
 *
 * ```tsx
 * const [SessionProvider, useFindSessionStore, actions] = createProvider({
 *  sessionId: null,
 *  isAuthenticated: false,
 *  logout: () => {
 *    actions.setState({ sessionId: null, isAuthenticated: false });
 *  },
 * });
 *
 * function UserProfile() {
 *   const store = useFindSessionStore(); // First, find the store
 *
 *   const { sessionId, isAuthenticated } = useStore(store); // Then, use the store
 *
 *   if (!isAuthenticated) {
 *     return <div>Please log in</div>;
 *   }
 *
 *   return <h1>Welcome, {sessionId}!</h1>;
 * }
 *
 * function App() {
 *   return (
 *     <SessionProvider initialState={{ sessionId: "abc123" }}>
 *       <UserProfile />
 *     </SessionProvider>
 *   );
 * }
 * ```
 */
export function createProvider<T extends State>(initialState: T) {
  // The store the currently running action belongs to. Actions are plain
  // functions defined in `initialState`, so they cannot receive the store as an
  // argument; instead every action call points this at its own store for the
  // duration of the call (`bindStoreToMethods`). Nested calls restore the
  // previous value, so calling into another instance does not steal the caller.
  let active: ZenBox<T> | null = null;

  /**
   * The store of the action currently running, or the last activated one when
   * called outside of an action.
   *
   * Capture the result before an `await`: once the synchronous part of an
   * action returns, the pointer is restored and a later call resolves to
   * whatever store was activated last.
   */
  const getStore = () => active!;

  const StoreContext = createContext<ZenBox<T> | null>(null);

  /**
   * Point `getStore()` at `store` while the functions it defines run. The
   * pointer is restored afterwards, so nested calls keep the outer caller.
   */
  const bindStoreToMethods = (store: ZenBox<T>) => {
    const state = store.value as Record<string, any>;
    for (const key in state) {
      const fn = state[key];
      if (typeof fn !== 'function') continue;
      state[key] = function boundMethod(this: unknown, ...args: unknown[]) {
        const previous = active;
        active = store;
        try {
          return fn.apply(store, args);
        } finally {
          active = previous;
        }
      };
    }
    return store;
  };

  function StoreProvider(
    props: PropsWithChildren<{
      initialState?: Partial<T>;
    }>,
  ) {
    const refs = useRef<ZenBox<T> | null>(null);
    if (!refs.current) {
      // Created once per mount: `initialState` below only seeds the store, so a
      // later change to the prop must not reset state that already moved on.
      refs.current = bindStoreToMethods(
        createStore(mergeState(initialState, props.initialState)),
      );
    }
    // Outside of an action `getStore()` falls back to the last activated store.
    active = refs.current;

    return (
      <StoreContext.Provider value={refs.current}>
        {props.children}
      </StoreContext.Provider>
    );
  }

  function useFindStore() {
    const storeContext = useContext(StoreContext);
    if (!storeContext) {
      throw new Error(`useFindStore must be used within StoreProvider`);
    }
    return storeContext;
  }

  return [StoreProvider, useFindStore, getStore] as const;
}
