import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

/**
 * `getStore()` is the single entry point for reaching the provider's store from
 * plain functions: it resolves the store of the action currently running, or the
 * last activated store when called outside of one.
 */
function makeFactory() {
  const factory = createProvider({
    score: 0,
    increase(points: number) {
      getStore().setState((state) => {
        state.score += points;
      });
    },
    async increaseLater(points: number) {
      const store = getStore(); // captured before the await
      await new Promise((resolve) => setTimeout(resolve, 1));
      store.setState((state) => {
        state.score += points;
      });
    },
    readLater() {
      return getStore().value.score;
    },
  });
  // Mirrors the documented pattern: `getStore` is referenced above and defined
  // by destructuring the factory result.
  const [, , getStore] = factory;
  return factory;
}

describe('createProvider tuple', () => {
  it('should return the provider, useFindStore and getStore', () => {
    const tuple = createProvider({ n: 0 });
    expect(tuple).toHaveLength(3);
    expect(tuple.every((item) => typeof item === 'function')).toBe(true);
  });

  it('should reach the store of the running action', () => {
    const [Prov, useFind] = makeFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const score = useStore(store, (s) => s.score);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.increase(1)}
          type="button"
        >
          {score}
        </button>
      );
    }

    render(
      <div>
        <Prov initialState={{ score: 0 }}>
          <Counter id="a" />
        </Prov>
        <Prov initialState={{ score: 100 }}>
          <Counter id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('a').click());

    expect(screen.getByTestId('a').textContent).toBe('1');
    expect(screen.getByTestId('b').textContent).toBe('100');
  });

  it('should support awaiting after capturing the store', async () => {
    const [Prov, useFind] = makeFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const score = useStore(store, (s) => s.score);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.increaseLater(2)}
          type="button"
        >
          {score}
        </button>
      );
    }

    render(
      <div>
        <Prov initialState={{ score: 0 }}>
          <Counter id="a" />
        </Prov>
        <Prov initialState={{ score: 50 }}>
          <Counter id="b" />
        </Prov>
      </div>,
    );

    await act(async () => {
      screen.getByTestId('a').click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(screen.getByTestId('a').textContent).toBe('2');
    expect(screen.getByTestId('b').textContent).toBe('50');
  });

  it('should expose the store outside of any action', () => {
    const [, , getStore] = createProvider({ n: 0 });
    expect(getStore).toBeTypeOf('function');
    // The third element is the getter itself, not an object of helpers.
    expect((getStore as any).setState).toBeUndefined();
  });
});
