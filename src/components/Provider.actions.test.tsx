import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

/**
 * `actions` must reach the store that owns the action being called, not whichever
 * provider was activated last. The original implementation refreshed a single
 * "current store" pointer whenever a store was read, which resolves the wrong
 * instance as soon as another provider mounts or an action is deferred.
 */
function counterFactory() {
  const factory = createProvider({
    count: 0,
    increase(points: number) {
      getStore().setState((state) => {
        state.count += points;
      });
    },
    read() {
      return getStore().value?.count;
    },
  });
  const [, , getStore] = factory;
  return factory;
}

describe('actions with multiple instances', () => {
  it('should update the instance that owns the called action', () => {
    const [Prov, useFind] = counterFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const value = useStore(store, (s) => s.count);
      return (
        <button data-testid={id} onClick={() => store.value.increase(1)}>
          {value}
        </button>
      );
    }

    render(
      <div>
        <Prov initialState={{ count: 0 }}>
          <Counter id="a" />
        </Prov>
        <Prov initialState={{ count: 100 }}>
          <Counter id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('a').click());
    act(() => screen.getByTestId('a').click());
    act(() => screen.getByTestId('b').click());

    expect(screen.getByTestId('a').textContent).toBe('2');
    expect(screen.getByTestId('b').textContent).toBe('101');
  });

  it('should target the right instance even when the other one mounted last', () => {
    const [Prov, useFind] = counterFactory();

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const value = useStore(store, (s) => s.count);
      return (
        <button data-testid={id} onClick={() => store.value.increase(1)}>
          {value}
        </button>
      );
    }

    // A fresh tree where B is the last provider in document order.
    render(
      <div>
        <Prov initialState={{ count: 0 }}>
          <Counter id="a" />
        </Prov>
        <Prov initialState={{ count: 100 }}>
          <Counter id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('b').click());

    expect(screen.getByTestId('a').textContent).toBe('0');
    expect(screen.getByTestId('b').textContent).toBe('101');
  });

  it('should keep the caller after calling another instance action inside it', () => {
    let otherStore: any = null;

    const factory = createProvider({
      count: 0,
      increase(points: number) {
        getStore().setState((state) => {
          state.count += points;
        });
      },
      callOther(store: any) {
        store.value.increase(1); // nested call into another instance
        getStore().setState((state) => {
          state.count += 1000; // must land back on the original instance
        });
      },
    });
    const [Prov, useFind, getStore] = factory;

    function Counter({ id }: { id: string }) {
      const store = useFind();
      const value = useStore(store, (s) => s.count);
      return (
        <button
          data-testid={id}
          onClick={() => {
            if (id === 'a') store.value.callOther(otherStore);
            else store.value.increase(1);
          }}
        >
          {value}
        </button>
      );
    }

    function Grab({ id }: { id: string }) {
      otherStore = useFind();
      return <Counter id={id} />;
    }

    render(
      <div>
        <Prov initialState={{ count: 0 }}>
          <Counter id="a" />
        </Prov>
        <Prov initialState={{ count: 100 }}>
          <Grab id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('a').click());

    expect(screen.getByTestId('a').textContent).toBe('1000');
    expect(screen.getByTestId('b').textContent).toBe('101');
  });
});

describe('actions ownership', () => {
  it('should not throw when getStore runs after unmount', () => {
    const [Prov, useFind, getStore] = createProvider({
      count: 0,
      increase() {
        getStore().setState((state) => {
          state.count++;
        });
      },
    });

    function Counter() {
      const store = useFind();
      const value = useStore(store, (s) => s.count);
      return (
        <button data-testid="a" onClick={() => store.value.increase()}>
          {value}
        </button>
      );
    }

    const { unmount } = render(
      <Prov initialState={{ count: 0 }}>
        <Counter />
      </Prov>,
    );

    act(() => screen.getByTestId('a').click());
    expect(screen.getByTestId('a').textContent).toBe('1');

    unmount();
    expect(() => getStore().setState({ count: 5 })).not.toThrow();
  });

  it('should keep state functions callable and lossy-free', () => {
    const spy = vi.fn();
    const [Prov, useFind] = createProvider({ count: 0, ping: spy });

    function Counter() {
      const store = useFind();
      useStore(store, (s) => s.count);
      store.value.ping();
      return null;
    }

    render(
      <Prov initialState={{ count: 0 }}>
        <Counter />
      </Prov>,
    );

    expect(spy).toHaveBeenCalled();
  });
});
