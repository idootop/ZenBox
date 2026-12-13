import {
  createContext,
  type PropsWithChildren,
  useContext,
  useRef,
} from 'react';

import { createStore, type State, type StateSetter, ZenBox } from '../core.js';
import { useCleanup } from '../hooks/useCleanup.js';
import { mergeState } from '../utils.js';

/**
 * Create a component-scoped store with React Context integration.
 *
 * Mount the returned provider **once**: its store is the single, static
 * instance of this factory. `actions` exists so the plain functions defined in
 * `initialState` can read and write that store; inside components use the store
 * returned by `useFindStore()` instead.
 *
 * Rendering several providers of the same factory is not supported: each
 * subtree keeps reading its own store while `actions` only reaches the store
 * mounted last. Call `createProvider()` once per instance if you need several.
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
  // The factory is meant to have a single mounted provider, so `actions`
  // always resolves to it. Rendering a second provider of the same factory
  // would point this at the newer store (unsupported, see above).
  let currentStore: ZenBox<T> | null = null;

  const getStore = () => currentStore!;
  const getState = () => currentStore?.value;
  const setState: StateSetter<T> = (newState, options) => {
    currentStore?.setState(newState, options);
  };

  const StoreContext = createContext<ZenBox<T> | null>(null);

  function StoreProvider(
    props: PropsWithChildren<{
      initialState?: Partial<T>;
    }>,
  ) {
    const refs = useRef({
      unsubscribe: null as (() => void) | null,
      // Created once per mount: `initialState` below only seeds the store, so a
      // later change to the prop must not reset state that already moved on.
      store: createStore(mergeState(initialState, props.initialState)),
    });

    refs.current.unsubscribe?.();
    refs.current.unsubscribe = ZenBox.subscribeRead((store) => {
      if (store === refs.current.store) {
        currentStore = store;
      }
    });

    useCleanup(() => {
      refs.current.unsubscribe?.();
    });

    return (
      <StoreContext.Provider value={refs.current.store}>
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

  return [
    StoreProvider,
    useFindStore,
    { getStore, getState, setState },
  ] as const;
}
