import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createStore } from '../core.js';
import { usePick } from './usePick.js';
import { useStore } from './useStore.js';

describe('usePick reference stability', () => {
  it('should keep the same reference while the picked values do not change', () => {
    const store = createStore({ a: 1, b: 2 });
    const refs: unknown[] = [];
    let renders = 0;

    function App() {
      refs.push(usePick(store, 'a'));
      renders++;
      return null;
    }

    render(<App />);
    const before = renders;
    act(() => store.setState({ b: 3 }));

    expect(renders).toBe(before);
    expect(refs[refs.length - 1]).toBe(refs[0]);
  });

  it('should produce a new reference when a picked value changes', () => {
    const store = createStore({ a: 1, b: 2 });
    const refs: unknown[] = [];

    function App() {
      refs.push(usePick(store, 'a'));
      return null;
    }

    render(<App />);
    act(() => store.setState({ a: 2 }));

    expect(refs[refs.length - 1]).not.toBe(refs[0]);
    expect(refs[refs.length - 1]).toEqual({ a: 2 });
  });

  it('should accept an array of keys', () => {
    const store = createStore({ a: 1, b: 2, c: 3 });
    const refs: unknown[] = [];

    function App() {
      refs.push(usePick(store, 'a', 'c'));
      return null;
    }

    render(<App />);
    expect(refs[0]).toEqual({ a: 1, c: 3 });

    act(() => store.setState({ b: 4 }));
    expect(refs[refs.length - 1]).toBe(refs[0]);
  });

  it('should keep references stable through useStore with a pick option', () => {
    const store = createStore({ a: 1, b: 2 });
    const refs: any[] = [];

    function App() {
      refs.push(useStore(store, { pick: ['a'] }));
      return null;
    }

    render(<App />);
    act(() => store.setState({ b: 5 }));

    expect(refs[refs.length - 1]).toBe(refs[0]);
  });
});

describe('usePick across parent re-renders', () => {
  it('should keep the same reference when a parent re-renders', () => {
    const store = createStore({ a: 1, b: 2 });
    const refs: unknown[] = [];

    function App({ tick }: { tick: number }) {
      refs.push(usePick(store, 'a'));
      return <div>{tick}</div>;
    }

    const { rerender } = render(<App tick={0} />);
    rerender(<App tick={1} />);
    rerender(<App tick={2} />);

    // A stable reference keeps useMemo / React.memo downstream effective.
    expect(refs[1]).toBe(refs[0]);
    expect(refs[2]).toBe(refs[0]);
  });

  it('should still update the picked value on change', () => {
    const store = createStore({ a: 1, b: 2 });
    const refs: any[] = [];

    function App({ tick }: { tick: number }) {
      refs.push(usePick(store, 'a'));
      return <div>{tick}</div>;
    }

    const { rerender } = render(<App tick={0} />);
    act(() => store.setState({ a: 7 }));
    rerender(<App tick={1} />);

    expect(refs[refs.length - 1]).toEqual({ a: 7 });
  });
});
