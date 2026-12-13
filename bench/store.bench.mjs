/**
 * Store micro-benchmarks.
 *
 * `tinybench` is the benchmark engine shipped with Vitest, so the numbers match
 * what `vitest bench` would report while running as a plain Node script.
 *
 * Run with `pnpm bench` (builds first, so this measures the published output).
 */
import { Bench } from 'tinybench';

import { createStore, ZenBox } from '../dist/index.js';

const bench = new Bench({ warmupTime: 100, time: 500 });

const store = createStore({ count: 0, name: 'del', nested: { a: 1, b: 2 } });
const subscribed = createStore({ count: 0 });
const fanout = createStore({ count: 0 });
const many = createStore({ count: 0 });

// One subscriber acting like a component watching a single key.
subscribed.subscribe({ select: (s) => s.count, onChange: () => {} });
for (let i = 0; i < 100; i++) {
  fanout.subscribe({ select: (s) => s.count, onChange: () => {} });
}

bench.add('read (store.value)', () => {
  store.value;
});

bench.add('setState object (merge)', () => {
  store.setState({ count: store.value.count + 1 });
});

bench.add('setState function (draft)', () => {
  store.setState((s) => {
    s.count++;
  });
});

bench.add('setState silent (no notify)', () => {
  store.setState({ count: store.value.count + 1 }, { silent: true });
});

bench.add('setState with 1 selector subscriber', () => {
  subscribed.setState({ count: subscribed.value.count + 1 });
});

bench.add('setState with 100 selector subscribers', () => {
  fanout.setState({ count: fanout.value.count + 1 });
});

bench.add('track + subscribe (dependency collection)', () => {
  const [deps] = ZenBox.track(() => many.value.count);
  const unsubscribes = [];
  for (const dep of deps)
    unsubscribes.push(dep.subscribe({ onChange: () => {} }));
  for (const unsubscribe of unsubscribes) unsubscribe();
});

bench.add('subscribe + unsubscribe', () => {
  const unsubscribe = many.subscribe({ onChange: () => {} });
  unsubscribe();
});

await bench.run();

console.table(
  bench.tasks.map(({ name, result }) => ({
    name,
    'ops/sec': Math.round(result.throughput.mean),
    'mean (ns)': +(result.latency.mean * 1e6).toFixed(1),
    'p75 (ns)': +(result.latency.p75 * 1e6).toFixed(1),
  })),
);
