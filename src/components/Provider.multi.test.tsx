import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

/**
 * Several providers of the same factory are supported: every mounted provider
 * owns its store, and an action defined in `initialState` always runs against
 * the instance it belongs to.
 */
function counter() {
  // `actions` is captured by the action method; the same object is returned in
  // the tuple below.
  const factory = createProvider({
    n: 0,
    add(value: number) {
      getStore().setState((state) => {
        state.n += value;
      });
    },
  });
  const [, , getStore] = factory;
  return factory;
}

describe('createProvider with several instances', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should keep each provider instance isolated for its own subtree', () => {
    const [Prov, useFind] = counter();

    function Show({ id }: { id: string }) {
      const store = useFind();
      const n = useStore(store, (s) => s.n);
      return <div data-testid={id}>{n}</div>;
    }

    const { unmount } = render(
      <div>
        <Prov initialState={{ n: 1 }}>
          <Show id="a" />
        </Prov>
        <Prov initialState={{ n: 10 }}>
          <Show id="b" />
        </Prov>
      </div>,
    );

    expect(screen.getByTestId('a').textContent).toBe('1');
    expect(screen.getByTestId('b').textContent).toBe('10');
    unmount();
  });

  it('should keep actions of different instances independent', () => {
    const [Prov, useFind] = counter();

    function Show({ id }: { id: string }) {
      const store = useFind();
      const n = useStore(store, (s) => s.n);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.add(10)}
          type="button"
        >
          {n}
        </button>
      );
    }

    render(
      <div>
        <Prov initialState={{ n: 0 }}>
          <Show id="a" />
        </Prov>
        <Prov initialState={{ n: 100 }}>
          <Show id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('a').click());

    // Only the instance that owns the clicked action changes.
    expect(screen.getByTestId('a').textContent).toBe('10');
    expect(screen.getByTestId('b').textContent).toBe('100');

    act(() => screen.getByTestId('b').click());

    expect(screen.getByTestId('a').textContent).toBe('10');
    expect(screen.getByTestId('b').textContent).toBe('110');
  });

  it('should route actions to the instance mounted later as well', () => {
    const [Prov, useFind] = counter();

    function Show({ id }: { id: string }) {
      const store = useFind();
      const n = useStore(store, (s) => s.n);
      return (
        <button
          data-testid={id}
          onClick={() => store.value.add(10)}
          type="button"
        >
          {n}
        </button>
      );
    }

    // The provider rendered second is the one activated last.
    render(
      <div>
        <Prov initialState={{ n: 0 }}>
          <Show id="a" />
        </Prov>
        <Prov initialState={{ n: 0 }}>
          <Show id="b" />
        </Prov>
      </div>,
    );

    act(() => screen.getByTestId('a').click());

    expect(screen.getByTestId('a').textContent).toBe('10');
    expect(screen.getByTestId('b').textContent).toBe('0');
  });

  it('should turn inert instead of throwing when used after unmount', () => {
    const [Prov, useFind, getStore] = counter();

    function Show() {
      const store = useFind();
      useStore(store, (s) => s.n);
      return null;
    }

    const { unmount } = render(
      <Prov initialState={{ n: 5 }}>
        <Show />
      </Prov>,
    );

    unmount();
    expect(() => getStore().setState({ n: 7 })).not.toThrow();
  });
});
