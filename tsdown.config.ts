import { config } from '@del-wang/config/tsdown';
import { defineConfig } from 'tsdown';

export default defineConfig({
  ...config,
  entry: [
    './src/**/*.ts',
    './src/**/*.tsx',
    '!./src/**/*.test.ts',
    '!./src/**/*.test.tsx',
  ],
  // React libraries are isomorphic: consumers bundle them for the browser or
  // run them in Node. `neutral` (instead of `browser`) avoids the warning
  // that tsdown silently drops `platform: 'browser'` for the CJS build, which
  // always targets Node.js.
  platform: 'neutral',
  // es2020 is understood by every evergreen browser and by Node >= 14, and
  // still covers what a React library needs (optional chaining and nullish
  // coalescing in this code today). Sources are type-checked as ES2022, so the
  // bundler transpiles, rather than fails on, newer syntax.
  target: 'es2020',
  deps: {
    // Never inline third-party code: `react`, `react/jsx-runtime`, ... stay
    // bare imports so consumers resolve them from their own tree, which
    // guarantees a single React copy. `dependencies` and `peerDependencies`
    // are externalized by default as well; this makes it explicit.
    neverBundle: true,
  },
  // `typescript@7.0.x` only ships the CLI-based `tsgo` declaration backend. It
  // is used automatically; the deprecation notice it prints cannot be silenced
  // from the config and goes away once TypeScript 7.1 is stable.
});
