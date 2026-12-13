import { afterEach, describe, expect, it, vi } from 'vitest';

import { createStore } from './core.js';
import { mergeState } from './utils.js';

describe('mergeState unknown keys', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should still drop unknown keys', () => {
    const result = mergeState({ count: 0 } as any, { extra: 1 });
    expect(result).toEqual({ count: 0 });
  });

  it('should warn about unknown keys outside production', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mergeState({ count: 0 } as any, { count: 1, extra: 1 });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('extra');
  });

  it('should not warn for known keys', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mergeState({ count: 0, name: 'a' } as any, { count: 1 });

    expect(warn).not.toHaveBeenCalled();
  });

  it('should warn once per update through the store', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = createStore({ count: 0 });

    store.setState({ unknown: 1 } as any);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(store.value).toEqual({ count: 0 });
  });
});
