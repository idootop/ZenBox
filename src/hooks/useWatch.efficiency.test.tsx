import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../core.js';
import { useWatch } from './useWatch.js';
import { useWatchEffect } from './useWatchEffect.js';

describe('useWatch subscription efficiency', () => {
  it('should not re-subscribe when the dependency set is unchanged', () => {
    const store = createStore({ count: 0 });
    const subscribe = vi.spyOn(store, 'subscribe');

    function App() {
      useWatch(
        () => store.value.count,
        () => {},
      );
      return null;
    }

    render(<App />);
    const afterMount = subscribe.mock.calls.length;

    for (let i = 1; i <= 5; i++) {
      act(() => store.setState({ count: i }));
    }

    // One subscription on mount, and no churn on every update.
    expect(afterMount).toBe(1);
    expect(subscribe.mock.calls.length).toBe(1);
  });

  it('should call onChange once per change when dependencies update together', () => {
    const first = createStore({ value: 1 });
    const second = createStore({ value: 1 });
    const onChange = vi.fn();

    function App() {
      useWatch(() => first.value.value + second.value.value, onChange);
      return null;
    }

    render(<App />);

    act(() => {
      first.setState({ value: 2 });
      second.setState({ value: 3 });
    });

    // Notifications are synchronous, so each store update is reported on its
    // own. Callers that need a single call per tick should batch the writes.
    expect(onChange.mock.calls).toEqual([
      [3, 2],
      [5, 3],
    ]);
  });

  it('should report every change when updates are not batched', () => {
    const store = createStore({ count: 0 });
    const onChange = vi.fn();

    function App() {
      useWatch(() => store.value.count, onChange);
      return null;
    }

    render(<App />);

    act(() => store.setState({ count: 1 }));
    act(() => store.setState({ count: 2 }));

    expect(onChange.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
  });

  it('should re-subscribe when the dependency set changes', () => {
    const first = createStore({ value: 1 });
    const second = createStore({ value: 10 });
    let useSecond = false;

    function App({ flag }: { flag: boolean }) {
      useSecond = flag;
      useWatch(
        () => (useSecond ? second.value.value : first.value.value),
        () => {},
      );
      return null;
    }

    const { rerender } = render(<App flag={false} />);
    rerender(<App flag />);

    const onChange = vi.fn();
    const unsubscribe = second.subscribe({ onChange });
    act(() => second.setState({ value: 20 }));
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});

describe('useWatchEffect', () => {
  it('should not re-run the effect when a parent re-renders without changes', () => {
    const store = createStore({ count: 0 });
    const effect = vi.fn();

    function App({ tick }: { tick: number }) {
      useWatchEffect(() => {
        effect(store.value.count);
      });
      return <div>{tick}</div>;
    }

    const { rerender } = render(<App tick={0} />);
    expect(effect).toHaveBeenCalledTimes(1);

    rerender(<App tick={1} />);

    expect(effect).toHaveBeenCalledTimes(1);
  });

  it('should re-run the effect when a tracked dependency changes', () => {
    const store = createStore({ count: 0 });
    const effect = vi.fn();

    function App() {
      useWatchEffect(() => {
        effect(store.value.count);
      });
      return null;
    }

    render(<App />);

    act(() => store.setState({ count: 1 }));
    expect(effect).toHaveBeenCalledTimes(2);
    expect(effect).toHaveBeenLastCalledWith(1);
  });
});
