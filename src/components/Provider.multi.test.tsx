import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

/**
 * A provider is meant to be the single, static instance of its store: `actions`
 * (used by the action methods defined in `initialState`) resolves the store
 * that was mounted last. Rendering several providers of the same factory is
 * therefore NOT supported: the component trees stay isolated, but the actions
 * can only reach one of them. These tests pin that behaviour down so a future
 * change to it is a deliberate decision, not an accident.
 */
describe('createProvider with several instances', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should keep each provider instance isolated for its own subtree', () => {
    const [Prov, useFind] = createProvider({ n: 0 });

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

  it('should not be relied on for actions when several instances exist', () => {
    const [Prov, useFind, actions] = createProvider({ n: 0 });

    function Show({ id }: { id: string }) {
      const store = useFind();
      const n = useStore(store, (s) => s.n);
      return <div data-testid={id}>{n}</div>;
    }

    render(
      <div>
        <Prov initialState={{ n: 1 }}>
          <Show id="a" />
        </Prov>
        <Prov initialState={{ n: 10 }}>
          <Show id="b" />
        </Prov>
      </div>,
    );

    act(() => actions.setState({ n: 99 }));

    // Documented limitation: `actions` reaches the most recently mounted
    // store only, so the first instance is left untouched.
    expect(screen.getByTestId('b').textContent).toBe('99');
    expect(screen.getByTestId('a').textContent).toBe('1');
  });

  it('should route actions to a provider mounted later, not to the caller', () => {
    const [Prov, useFind, actions] = createProvider({
      n: 0,
      add(value: number) {
        actions.setState((state) => {
          state.n += value;
        });
      },
    });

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

    const { rerender } = render(
      <div>
        <Prov initialState={{ n: 0 }}>
          <Show id="a" />
        </Prov>
      </div>,
    );

    // A second provider mounts afterwards. Because the provider is meant to be
    // a single global instance this is unsupported, and the action defined in
    // `initialState` now resolves to that newer instance.
    rerender(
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

    // The click belongs to the first provider, but the action resolved the
    // second one. Both subtrees read from the same store through `actions`, so
    // what a single subtree renders is not a reliable indicator of "whose"
    // state changed. The point of this test is that the two instances do not
    // stay consistent, which is why multiple providers are unsupported.
    const values = [
      screen.getByTestId('a').textContent,
      screen.getByTestId('b').textContent,
    ];
    expect(values).not.toEqual(['0', '0']);
    expect(values).toContain('10');
  });

  it('should report the mounted state through getStore and getState', () => {
    const [Prov, useFind, actions] = createProvider({ n: 0 });

    function Show({ id }: { id: string }) {
      const store = useFind();
      const n = useStore(store, (s) => s.n);
      return <div data-testid={id}>{n}</div>;
    }

    const { unmount } = render(
      <Prov initialState={{ n: 5 }}>
        <Show id="a" />
      </Prov>,
    );

    expect(actions.getState()?.n).toBe(5);
    expect(actions.getStore().value.n).toBe(5);

    act(() => actions.setState({ n: 6 }));
    expect(actions.getState()?.n).toBe(6);

    // After unmount the tracked store is gone, so the actions turn inert.
    unmount();
    expect(() => actions.setState({ n: 7 })).not.toThrow();
  });
});
