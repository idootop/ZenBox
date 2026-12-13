# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-13

### 💥 Breaking Changes

- **`createProvider` now returns `[Provider, useFindStore, getStore]`** - The third item `storeActions` was removed. `getStore()` returns the store itself, so `storeActions.getState()` becomes `getStore().value`, `storeActions.setState(next)` becomes `getStore().setState(next)` and `storeActions.getStore()` becomes `getStore()`. See the [migration guide](https://zenbox.del.wang/en/docs/migrating-to-v3).
- **Immer replaced by Mutative** - Draft-style updates now run on [Mutative](https://mutative.js.org/) instead of Immer, and `immer` is no longer a dependency. Code relying on Immer-only features (patches, `enableMapSet()`, custom plugins) must install `immer` directly. `Map` and `Set` drafts work without an opt-in.

### 🐛 Bug Fixes

**Providers**

- **Multiple providers of one factory** - Actions used to resolve the provider that was activated last, so a second instance would hijack the actions of the first. Each action call is now bound to its own store, and nested calls restore the caller.
- **`async` actions keep their instance** - Capture `getStore()` before the first `await` and it stays bound to the instance that started the action.
- **`getStore()` before mount** - Now throws a descriptive error instead of returning `null`, which used to fail later with `setState is not a function`.
- **Store activation timing** - The active store is recorded on commit instead of during render, so a render React discards (concurrent rendering, StrictMode) cannot point it at a store that never mounted.

**Store and subscriptions**

- **Listener isolation** - A throwing write (or read) listener no longer prevents the other listeners from running; the first error is rethrown after everyone was notified.
- **Runtime without `process`** - `NODE_ENV` is read lazily behind a `typeof process` guard, so importing the library no longer throws `ReferenceError: process is not defined` in ESM runtimes without a `process` global.

**Hooks**

- **`useWatch` cleanups** - Only a function returned by `onChange` is treated as a cleanup. A truthy non-function return used to crash on unmount.
- **Switching watch sources** - When the watch function changes (a store or selector is switched), the hook re-subscribes and resets its baseline instead of diffing against the previous source.
- **`useCleanup` hook order** - The environment check no longer changes the number of hooks between development and production, so the hook order is stable at runtime.
- **`usePick` reference stability** - The picked object keeps the same reference while the picked values are equal, so downstream `useMemo`/`React.memo` stay effective.
- **`useStore` with a `pick` option** - Builds the picked object in one pass instead of spreading it per key.

### ⚡ Performance

- **Draft updates are ~25% faster** - `setState((draft) => ...)` runs on Mutative instead of Immer: 327ns -> 266ns per update (`pnpm bench`, measured on the published build), and up to 2x faster than Immer on pure state updates.
- `useWatch` re-subscribes only when its dependency set changes, instead of on every update.
- `useWatchEffect` no longer re-runs on a plain re-render.
- `useComputed` uses a single `useReducer`.
- `useStore` with a `pick` option is O(n) instead of O(n²).

### ✨ Added

- Store benchmarks: `pnpm bench` (tinybench).
- Tests for listener isolation, subscription efficiency, pick stability, provider instances, `async` actions and runtimes without a `process` global (149 cases total).

### 🗂️ Docs

- New v3 migration guide in English and Chinese ([EN](https://zenbox.del.wang/en/docs/migrating-to-v3) / [中文](https://zenbox.del.wang/cn/docs/migrating-to-v3)).
- Clarified when to use `getStore()` versus `useFindStore()`, and how to keep the instance across an `await`.

### ⚠️ Notes

- **Bundle size** - ZenBox itself (including `@del-wang/equals`) is about 3.7KB gzipped. The draft engine adds about 15.8KB, so an app that calls `setState(updater)` ships roughly 19.5KB in total.
- `mergeState` still drops unknown keys, but outside of production it now logs a `console.warn` so that typos do not look like a lost update.
- `useWatch` returns the value from the previous render. Treat it as the last witnessed value, not a live read; use the store or `useStore` when you need the current state.

## [2.2.0] - 2025-12-28

- fix: improve useStore inference for non-strict TypeScript

## [2.1.0] - 2025-10-11

### 🐛 Bug Fixes

- **Core stability improvements** - Fixed listener iteration to avoid modifying the set while iterating, preventing potential runtime errors
- **Type system enhancements** - Updated State type to Plain Object for better TypeScript compatibility and type inference
- **Hook reliability** - Improved `useCleanup` hook implementation with better cleanup handling and updated test coverage


## [2.0.0] - 2025-10-06

### ✨ Features

- **Brand new website** - Comprehensive documentation optimization for easier onboarding
- **Optimized build configuration** - Migrated from tsup to tsdown for better bundle optimization and reduced package size
- **Updated dependencies** - Latest versions for better performance and security

### 🔄 Breaking Changes

- **Removed deprecated `useStoreValue`** - Please migrate to `useStore` (deprecated since v1.1.0)

## [1.1.0] - 2025-08-26

### ✨ Features

- **`useBox`** - Introduces a Vue-like `ref` API for easy local store creation
- **`useProvide` / `useInject`** - Implements Vue's `provide` / `inject` pattern for dependency injection, allowing parent components to provide values to descendants without prop drilling

### 🔄 Breaking Changes

- **`useStoreValue` → `useStore`** - Renamed for consistency

## [1.0.0] - 2025-07-14

### 🎉 Initial Release

We're thrilled to announce the first stable release of ZenBox!

This marks a major milestone in bringing Vue-like reactivity to React with Zustand's simplicity.

### ✨ Features

#### Core API

- **`createStore(initialState)`** - Create reactive stores with full TypeScript inference
- **`createProvider(initialState)`** - Context provider for local store scoping
- **`useStoreValue(store, options?)`** - Subscribe to store values with optional selectors

#### Vue-like Reactivity

- **`useComputed(computeFn)`** - Reactive computed values with automatic dependency tracking
- **`useWatch(source, callback, options?)`** - Watch for changes with cleanup support
- **`useWatchEffect(effectFn, options?)`** - Effect that automatically tracks reactive dependencies

#### State Management

- **Direct mutations with Immer** - Write `state.count++` instead of spread operators
- **Selective subscriptions** - Only re-render components that use changed data
- **Cross-store computations** - Computed values can depend on multiple stores
- **TypeScript auto-inference** - Zero configuration type safety

### 📦 Package

- **ES modules** - Modern module format with tree-shaking support
- **CommonJS** - Backward compatibility for older build systems
- **TypeScript declarations** - Full type definitions included
- **React 18+ support** - Built for modern React with concurrent features

### 🎯 Compatibility

- **React** - 18.0.0 or higher
- **TypeScript** - 4.5.0 or higher (optional)
- **Node.js** - 16.0.0 or higher
