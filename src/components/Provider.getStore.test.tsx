import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStore } from '../hooks/useStore.js';
import { createProvider } from './Provider.js';

describe('getStore before mount', () => {
  it('should explain that no provider is mounted yet', () => {
    const [, , getStore] = createProvider({ n: 0 });

    expect(() => getStore()).toThrow(/no provider/i);
  });

  it('should resolve once a provider is mounted', () => {
    const [Prov, useFind, getStore] = createProvider({ n: 3 });

    function Child() {
      const store = useFind();
      useStore(store, (s) => s.n);
      return null;
    }

    render(
      <Prov initialState={{ n: 3 }}>
        <Child />
      </Prov>,
    );

    expect(getStore().value.n).toBe(3);
  });
});
