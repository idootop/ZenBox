import { type State, ZenBox } from './core.js';

// `process` exists in Node and in most bundler setups, but not in every ESM
// runtime, so it is treated as optional instead of pulling in @types/node.
declare const process:
  | { env?: { NODE_ENV?: string | undefined } | undefined }
  | undefined;

export { deepEqual, shallowEqual } from '@del-wang/equals';

/**
 * Whether development-only diagnostics should run.
 *
 * Read lazily and defensively: some ESM runtimes have no `process` global at
 * all, and reading `process.env` at module scope would break importing the
 * library there. Bundlers still fold `process.env.NODE_ENV` into a literal, so
 * production builds drop the branch entirely.
 */
export function isDev() {
  try {
    return (
      typeof process === 'undefined' || process.env?.NODE_ENV !== 'production'
    );
  } catch {
    return true;
  }
}

export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type ResolveZenBox<T> =
  T extends ZenBox<infer U>
    ? U
    : T extends readonly [infer A, ...infer Rest]
      ? readonly [ResolveZenBox<A>, ...ResolveZenBox<Rest>]
      : T extends readonly (infer U)[]
        ? readonly ResolveZenBox<U>[]
        : T extends [infer A, ...infer Rest]
          ? [ResolveZenBox<A>, ...ResolveZenBox<Rest>]
          : T extends (infer U)[]
            ? ResolveZenBox<U>[]
            : T;

export const NULL = Symbol('NULL');

export const identity = <T>(state: T) => state;

export function mergeState<T extends State>(
  initialState: T,
  partialState: Partial<T> = {},
) {
  const result = { ...initialState };
  for (const key in partialState) {
    if (Object.hasOwn(initialState, key)) {
      result[key] = partialState[key] as any;
    } else if (isDev()) {
      // Unknown keys are dropped on purpose: surface them so that a typo or a
      // missing field does not silently look like a lost update.
      console.warn(
        `mergeState: "${key}" is not part of the state and was ignored`,
      );
    }
  }
  return result;
}

export function resolveValue<T>(value: T): T {
  if (value instanceof ZenBox) {
    return value.value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value.map((item) => {
      if (item instanceof ZenBox) {
        return item.value;
      }
      return item;
    }) as T;
  }
  return value;
}
