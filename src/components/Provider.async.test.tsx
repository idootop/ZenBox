import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

/**
 * `getStore()` returns the store of the current action. Capturing it at the
 * start of an `async` action keeps the right instance across an `await`, since
 * the per-call binding is restored as soon as the synchronous part returns.
 */
function counterFactory() {
  // Declared first so the action methods can reference it; assigned from the
  // factory result right below, exactly like the documented pattern.
  let getStore: () => any;

  const factory = createProvider({
    score: 0,
    async increaseLater(points: number) {
      const store = getStore(); // captured before the await
      await new Promise((resolve) => setTimeout(resolve, 1));
      store.setState((state: { score: number }) => {
        state.score += points;
      });
    },
    increase(points: number) {
      getStore().setState((state: { score: number }) => {
        state.score += points;
      });
    },
    async readLater() {
      const store = getStore();
      await Promise.resolve();
      return store.value.score;
    },
  });

  getStore = factory[2];
  return factory;
}

describe('getStore across await', () => {
  it('should keep the captured instance across an await', async () => {
    const [Prov, useFind] = counterFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const score = useStore(store, (s) => s.score);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.increaseLater(1)}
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

    await act(async () => {
      screen.getByTestId('a').click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(screen.getByTestId('a').textContent).toBe('1');
    expect(screen.getByTestId('b').textContent).toBe('100');
  });

  it('should target the calling instance for synchronous actions', () => {
    const [Prov, useFind] = counterFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const score = useStore(store, (s) => s.score);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.increase(5)}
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

    act(() => screen.getByTestId('a').click());
    expect(screen.getByTestId('a').textContent).toBe('5');
    expect(screen.getByTestId('b').textContent).toBe('50');

    act(() => screen.getByTestId('b').click());
    expect(screen.getByTestId('a').textContent).toBe('5');
    expect(screen.getByTestId('b').textContent).toBe('55');
  });

  it('should read the captured state after an await', async () => {
    const [Prov, useFind] = counterFactory();
    let seen: number | undefined;

    function Counter() {
      const store = useFind();
      useStore(store, (s) => s.score);
      return (
        <button
          data-testid="a"
          onClick={async () => {
            seen = await store.value.readLater();
          }}
          type="button"
        >
          read
        </button>
      );
    }

    render(
      <Prov initialState={{ score: 42 }}>
        <Counter />
      </Prov>,
    );

    await act(async () => {
      screen.getByTestId('a').click();
      await Promise.resolve();
    });

    expect(seen).toBe(42);
  });
});
