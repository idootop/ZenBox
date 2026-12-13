import { describe, expect, it } from 'vitest';

import { createStore, ZenBox } from './core.js';

describe('immer plugins', () => {
  it('should support Map drafts after createStore', () => {
    const store = createStore({ map: new Map([['a', 1]]) });

    store.setState((draft) => {
      draft.map.set('b', 2);
    });

    expect([...store.value.map]).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('should support Set drafts after createStore', () => {
    const store = createStore({ set: new Set([1]) });

    store.setState((draft) => {
      draft.set.add(2);
    });

    expect([...store.value.set]).toEqual([1, 2]);
  });

  it('should support Map drafts when ZenBox is constructed directly', () => {
    const store = new ZenBox({ map: new Map([['a', 1]]) });

    store.setState((draft) => {
      draft.map.set('b', 2);
    });

    expect(store.value.map.get('b')).toBe(2);
  });

  it('should enable the plugins only once across many stores', () => {
    // Creating several stores must not throw or reset anything.
    const first = createStore({ map: new Map([['x', 1]]) });
    const second = createStore({ set: new Set(['x']) });

    first.setState((draft) => {
      draft.map.set('y', 2);
    });
    second.setState((draft) => {
      draft.set.add('y');
    });

    expect(first.value.map.size).toBe(2);
    expect(second.value.set.size).toBe(2);
  });
});
