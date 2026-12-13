import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../core.js';
import { useWatch } from './useWatch.js';

describe('useWatch robustness', () => {
  it('should not crash when onChange returns a non-function value', () => {
    const store = createStore({ count: 0 });

    function App() {
      useWatch(
        () => store.value.count,
        // Accidental returns such as `array.push(...)` are common.
        ((current: number) => [current].push(current)) as any,
      );
      return <div>{store.value.count}</div>;
    }

    const { unmount } = render(<App />);
    expect(() => {
      act(() => store.setState({ count: 1 }));
    }).not.toThrow();
    expect(() => unmount()).not.toThrow();
  });

  it('should call the previous cleanup before the next onChange', () => {
    const store = createStore({ count: 0 });
    const cleanup = vi.fn();
    const order: string[] = [];

    function App() {
      useWatch(
        () => store.value.count,
        () => {
          order.push('onChange');
          return () => {
            order.push('cleanup');
            cleanup();
          };
        },
        { immediate: true },
      );
      return null;
    }

    const { unmount } = render(<App />);
    act(() => store.setState({ count: 1 }));
    unmount();

    expect(order).toEqual(['onChange', 'cleanup', 'onChange', 'cleanup']);
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('should track a new dependency after the watch function changes', () => {
    const first = createStore({ value: 1 });
    const second = createStore({ value: 10 });
    const seen: number[] = [];

    function App({ useSecond }: { useSecond: boolean }) {
      useWatch(
        () => (useSecond ? second.value.value : first.value.value),
        (current: number) => {
          seen.push(current);
        },
      );
      return null;
    }

    const { rerender } = render(<App useSecond={false} />);
    rerender(<App useSecond />);

    act(() => second.setState({ value: 11 }));
    expect(seen).toEqual([11]);

    act(() => first.setState({ value: 2 }));
    // The previous store is no longer a dependency.
    expect(seen).toEqual([11]);
  });
});

describe('dynamic store switching', () => {
  it('should follow the new store and stop following the old one', () => {
    const first = createStore({ n: 1 });
    const second = createStore({ n: 2 });
    const seen: number[] = [];

    function App({ store }: { store: typeof first }) {
      useWatch(
        () => store.value.n,
        (current: number) => {
          seen.push(current);
        },
      );
      return null;
    }

    const { rerender } = render(<App store={first} />);
    rerender(<App store={second} />);

    act(() => second.setState({ n: 20 }));
    expect(seen).toEqual([20]);

    act(() => first.setState({ n: 10 }));
    expect(seen).toEqual([20]);
  });
});
