import { describe, expect, it, vi } from 'vitest';

import { createStore, ZenBox } from './core.js';

describe('ZenBox notification isolation', () => {
  it('should notify every subscriber even when one throws', () => {
    const store = createStore({ a: 1, b: 1 });
    const second = vi.fn();
    const third = vi.fn();

    store.subscribe({
      select: (state) => state.a,
      onChange: () => {
        throw new Error('subscriber failed');
      },
    });
    store.subscribe({ onChange: second });
    store.subscribe({ onChange: third });

    // The failure is reported to the caller after everyone was notified.
    expect(() => store.setState({ a: 2, b: 2 })).toThrow('subscriber failed');

    expect(store.value).toEqual({ a: 2, b: 2 });
    expect(second).toHaveBeenCalledTimes(1);
    expect(third).toHaveBeenCalledTimes(1);
  });

  it('should keep working after a subscriber throws', () => {
    const store = createStore({ count: 0 });
    const onChange = vi.fn();
    const seen: number[] = [];

    store.subscribe({
      select: (state) => state.count,
      onChange: (current) => {
        seen.push(current);
        throw new Error('first');
      },
    });
    store.subscribe({ onChange });

    expect(() => store.setState({ count: 1 })).toThrow('first');
    expect(() => store.setState({ count: 2 })).toThrow('first');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(seen).toEqual([1, 2]);
  });

  it('should notify every read listener even when one throws', () => {
    const store = createStore({ count: 1 });
    const other = vi.fn();
    const unsubscribeFailing = ZenBox.subscribeRead(() => {
      throw new Error('read listener failed');
    });
    const unsubscribeOther = ZenBox.subscribeRead(other);

    expect(() => store.value).toThrow('read listener failed');
    expect(other).toHaveBeenCalledWith(store);

    unsubscribeFailing();
    unsubscribeOther();
  });

  it('should keep tracking a dependency when another read listener throws', () => {
    const store = createStore({ count: 1 });
    const unsubscribeFailing = ZenBox.subscribeRead(() => {
      throw new Error('read listener failed');
    });
    const tracked = vi.fn();
    const unsubscribeTracked = ZenBox.subscribeRead(tracked);

    expect(() => ZenBox.track(() => store.value.count)).toThrow(
      'read listener failed',
    );
    // The dependency was still recorded before the error surfaced.
    expect(tracked).toHaveBeenCalledWith(store);

    unsubscribeFailing();
    const [deps] = ZenBox.track(() => store.value.count);
    expect(deps.has(store)).toBe(true);

    unsubscribeTracked();
  });
});
