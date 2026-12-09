import { describe, expect, it } from "vitest";
import { createRng } from "../random";
import { ARRAY_SHAPES, type ArrayShape, makeArray } from "./arrays";
import { recordSort, replay, SORT_ALGORITHMS, type SortAlgorithm } from "./sorts";

const algorithms = Object.keys(SORT_ALGORITHMS) as SortAlgorithm[];
const shapes = Object.keys(ARRAY_SHAPES) as ArrayShape[];
const ascending = (a: number[]) => [...a].sort((x, y) => x - y);

describe.each(algorithms)("%s", (algorithm) => {
  it.each([[[]], [[7]], [[2, 1]], [[3, 3, 3]], [[5, -1, 4, 0, 4]]])("sorts edge case %j", (input) => {
    expect(recordSort(input, algorithm).result).toEqual(ascending(input));
  });

  it.each(shapes)("sorts %s arrays and the recorded steps replay to the same result", (shape) => {
    for (let seed = 1; seed <= 20; seed++) {
      const input = makeArray(40, shape, seed);
      const { steps, result } = recordSort(input, algorithm);
      expect(result).toEqual(ascending(input));
      const frame = replay(input, steps, steps.length);
      expect(frame.values).toEqual(result);
      // Every position is marked sorted by the end of the animation.
      expect(frame.sorted.size).toBe(input.length);
    }
  });
});

describe("complexity sanity checks", () => {
  const comparisons = (a: number[], alg: SortAlgorithm) =>
    recordSort(a, alg).steps.filter((s) => s.kind === "compare").length;

  it("insertion sort is linear on sorted input", () => {
    const sorted = Array.from({ length: 200 }, (_, i) => i);
    expect(comparisons(sorted, "insertion")).toBe(199);
  });

  it("bubble sort exits early on sorted input", () => {
    const sorted = Array.from({ length: 200 }, (_, i) => i);
    expect(comparisons(sorted, "bubble")).toBe(199);
  });

  it("median-of-three quicksort stays well below n² on sorted input", () => {
    const n = 500;
    const sorted = Array.from({ length: n }, (_, i) => i);
    expect(comparisons(sorted, "quick")).toBeLessThan(n * Math.log2(n) * 3);
  });

  it("O(n log n) sorts beat O(n²) sorts on random input", () => {
    const rng = createRng(42);
    const input = Array.from({ length: 300 }, () => Math.floor(rng() * 1000));
    for (const fast of ["merge", "heap", "quick"] as const) {
      expect(comparisons(input, fast)).toBeLessThan(comparisons(input, "selection") / 4);
    }
  });
});

describe("replay", () => {
  it("counts comparisons and writes up to a given step", () => {
    const input = [3, 1, 2];
    const { steps } = recordSort(input, "bubble");
    const partial = replay(input, steps, 2); // compare, swap
    expect(partial.values).toEqual([1, 3, 2]);
    expect(partial.comparisons).toBe(1);
    expect(partial.writes).toBe(2);
    expect(partial.active).toEqual({ kind: "swap", i: 0, j: 1 });
  });
});
