import { createRng, randomInt } from "../random";

export type ArrayShape = "random" | "nearlySorted" | "reversed" | "fewUnique";

export const ARRAY_SHAPES: Record<ArrayShape, string> = {
  random: "Random",
  nearlySorted: "Nearly sorted",
  reversed: "Reversed",
  fewUnique: "Few unique values",
};

export function makeArray(size: number, shape: ArrayShape, seed = Date.now()): number[] {
  const rng = createRng(seed);
  const ascending = Array.from({ length: size }, (_, i) => Math.round(((i + 1) / size) * 100));
  switch (shape) {
    case "random":
      return Array.from({ length: size }, () => 5 + randomInt(rng, 96));
    case "reversed":
      return ascending.reverse();
    case "nearlySorted": {
      const a = [...ascending];
      for (let k = 0; k < Math.max(1, Math.floor(size / 15)); k++) {
        const i = randomInt(rng, size);
        const j = Math.min(size - 1, i + 1 + randomInt(rng, 3));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    case "fewUnique":
      return Array.from({ length: size }, () => [20, 45, 70, 95][randomInt(rng, 4)]);
  }
}
