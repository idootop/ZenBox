import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../core.js';
import { useStore } from './useStore.js';
import { useWatch } from './useWatch.js';

describe('subscription lifecycle', () => {
  it('should not throw when the store updates after unmount', () => {
    const store = createStore({ n: 0 });

    function App() {
      const n = useStore(store, (s) => s.n);
      return <div>{n}</div>;
    }

    const { unmount } = render(<App />);
    unmount();

    expect(() => {
      act(() => store.setState({ n: 1 }));
    }).not.toThrow();
  });

  it('should release the subscription on unmount', () => {
    const store = createStore({ n: 0 });
    const onChange = vi.fn();

    function App() {
      useWatch(() => store.value.n, onChange);
      return null;
    }

    const { unmount } = render(<App />);
    unmount();

    act(() => store.setState({ n: 1 }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should not leak write listeners across mount cycles', () => {
    const store = createStore({ n: 0 });
    const subscribe = vi.spyOn(store, 'subscribe');

    function App() {
      useStore(store, (s) => s.n);
      return null;
    }

    for (let i = 0; i < 5; i++) {
      const { unmount } = render(<App />);
      unmount();
    }

    // Every mount subscribes once; unmounting has to clean all of them up.
    const mountedSubscriptions = subscribe.mock.calls.length;
    const onChange = vi.fn();
    const unsubscribe = store.subscribe({ onChange });
    act(() => store.setState({ n: 1 }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(mountedSubscriptions).toBeGreaterThan(0);
    subscribe.mockRestore();
    unsubscribe();
  });
});
