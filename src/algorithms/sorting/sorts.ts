/**
 * Each sort works on a copy of the input and records what it does as a list of steps.
 * The UI replays the steps to animate; tests replay them to prove the recording is faithful.
 */
export type SortStep =
  | { kind: "compare"; i: number; j: number }
  | { kind: "swap"; i: number; j: number }
  | { kind: "overwrite"; i: number; value: number }
  | { kind: "sorted"; i: number };

export type SortAlgorithm = "bubble" | "insertion" | "selection" | "merge" | "quick" | "heap";

export const SORT_ALGORITHMS: Record<SortAlgorithm, { name: string; complexity: string; stable: boolean }> = {
  bubble: { name: "Bubble sort", complexity: "O(n²)", stable: true },
  insertion: { name: "Insertion sort", complexity: "O(n²), O(n) when nearly sorted", stable: true },
  selection: { name: "Selection sort", complexity: "O(n²)", stable: false },
  merge: { name: "Merge sort", complexity: "O(n log n)", stable: true },
  quick: { name: "Quicksort (Lomuto, median-of-three)", complexity: "O(n log n) average", stable: false },
  heap: { name: "Heapsort", complexity: "O(n log n)", stable: false },
};

class Recorder {
  readonly steps: SortStep[] = [];
  readonly a: number[];
  constructor(a: number[]) {
    this.a = a;
  }

  less(i: number, j: number): boolean {
    this.steps.push({ kind: "compare", i, j });
    return this.a[i] < this.a[j];
  }
  swap(i: number, j: number): void {
    if (i === j) return;
    this.steps.push({ kind: "swap", i, j });
    [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
  }
  set(i: number, value: number): void {
    this.steps.push({ kind: "overwrite", i, value });
    this.a[i] = value;
  }
  sorted(...indices: number[]): void {
    for (const i of indices) this.steps.push({ kind: "sorted", i });
  }
}

function bubble(r: Recorder) {
  const n = r.a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (r.less(i + 1, i)) {
        r.swap(i, i + 1);
        swapped = true;
      }
    }
    r.sorted(end);
    if (!swapped) {
      // Early exit: everything left is already in order.
      for (let k = end - 1; k >= 0; k--) r.sorted(k);
      return;
    }
  }
  if (n > 0) r.sorted(0);
}

function insertion(r: Recorder) {
  for (let i = 1; i < r.a.length; i++) {
    for (let j = i; j > 0 && r.less(j, j - 1); j--) r.swap(j, j - 1);
  }
  r.a.forEach((_, i) => r.sorted(i));
}

function selection(r: Recorder) {
  const n = r.a.length;
  for (let i = 0; i < n; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) if (r.less(j, min)) min = j;
    r.swap(i, min);
    r.sorted(i);
  }
}

function merge(r: Recorder) {
  const sort = (lo: number, hi: number) => {
    if (hi - lo < 1) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid + 1, hi);
    const left = r.a.slice(lo, mid + 1);
    const right = r.a.slice(mid + 1, hi + 1);
    let i = 0;
    let j = 0;
    let k = lo;
    while (i < left.length && j < right.length) {
      // Compare the original positions so the animation highlights real bars.
      r.steps.push({ kind: "compare", i: lo + i, j: mid + 1 + j });
      // "<=" keeps merge sort stable.
      r.set(k++, left[i] <= right[j] ? left[i++] : right[j++]);
    }
    while (i < left.length) r.set(k++, left[i++]);
    while (j < right.length) r.set(k++, right[j++]);
  };
  sort(0, r.a.length - 1);
  r.a.forEach((_, i) => r.sorted(i));
}

function quick(r: Recorder) {
  const partition = (lo: number, hi: number): number => {
    // Median-of-three pivot avoids O(n²) on already-sorted input.
    const mid = (lo + hi) >> 1;
    if (r.less(mid, lo)) r.swap(mid, lo);
    if (r.less(hi, lo)) r.swap(hi, lo);
    if (r.less(mid, hi)) r.swap(mid, hi); // pivot is now at hi
    let store = lo;
    for (let i = lo; i < hi; i++) {
      if (r.less(i, hi)) r.swap(i, store++);
    }
    r.swap(store, hi);
    return store;
  };
  const sort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) return r.sorted(lo);
    const p = partition(lo, hi);
    r.sorted(p);
    sort(lo, p - 1);
    sort(p + 1, hi);
  };
  sort(0, r.a.length - 1);
}

function heap(r: Recorder) {
  const n = r.a.length;
  const siftDown = (start: number, size: number) => {
    let root = start;
    for (;;) {
      const l = 2 * root + 1;
      if (l >= size) return;
      let largest = root;
      if (r.less(largest, l)) largest = l;
      if (l + 1 < size && r.less(largest, l + 1)) largest = l + 1;
      if (largest === root) return;
      r.swap(root, largest);
      root = largest;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(i, n);
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end);
    r.sorted(end);
    siftDown(0, end);
  }
  if (n > 0) r.sorted(0);
}

const IMPLEMENTATIONS: Record<SortAlgorithm, (r: Recorder) => void> = {
  bubble,
  insertion,
  selection,
  merge,
  quick,
  heap,
};

export function recordSort(input: readonly number[], algorithm: SortAlgorithm): { steps: SortStep[]; result: number[] } {
  const r = new Recorder([...input]);
  IMPLEMENTATIONS[algorithm](r);
  return { steps: r.steps, result: r.a };
}

export interface SortFrame {
  values: number[];
  sorted: Set<number>;
  active: SortStep | null;
  comparisons: number;
  writes: number;
}

/** Rebuild the visual state after the first `count` steps. */
export function replay(input: readonly number[], steps: readonly SortStep[], count: number): SortFrame {
  const values = [...input];
  const sorted = new Set<number>();
  let comparisons = 0;
  let writes = 0;
  const limit = Math.min(count, steps.length);
  for (let s = 0; s < limit; s++) {
    const step = steps[s];
    switch (step.kind) {
      case "compare":
        comparisons++;
        break;
      case "swap":
        [values[step.i], values[step.j]] = [values[step.j], values[step.i]];
        writes += 2;
        break;
      case "overwrite":
        values[step.i] = step.value;
        writes++;
        break;
      case "sorted":
        sorted.add(step.i);
        break;
    }
  }
  return { values, sorted, active: limit > 0 ? steps[limit - 1] : null, comparisons, writes };
}
