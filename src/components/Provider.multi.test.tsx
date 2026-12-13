import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

describe('createProvider with several instances', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should keep each provider instance isolated', () => {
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

  it('should target the most recently mounted instance from actions', () => {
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

    // Documented behaviour: actions talk to the latest mounted store.
    expect(screen.getByTestId('b').textContent).toBe('99');
    expect(screen.getByTestId('a').textContent).toBe('1');
  });

  it('should report the latest mounted state through getState', () => {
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
    act(() => actions.setState({ n: 6 }));
    expect(actions.getState()?.n).toBe(6);

    // After unmount the tracked store is gone, so the actions turn inert.
    unmount();
    expect(() => actions.setState({ n: 7 })).not.toThrow();
  });
});
