import { createRng, randomInt } from "../random";
import { CellType, type Grid, toIndex, toRowCol } from "./grid";

/**
 * Perfect maze using the randomized depth-first ("recursive backtracker") algorithm.
 * Passages live on odd coordinates; everything else starts as wall.
 * Start and end are moved to the nearest passage cell so they are always connected.
 */
export function generateMaze(grid: Grid, seed = Date.now()): Grid {
  const rng = createRng(seed);
  const cells = new Array<CellType>(grid.cells.length).fill(CellType.Wall);
  const isPassage = (r: number, c: number) =>
    r > 0 && c > 0 && r < grid.rows - 1 && c < grid.cols - 1 && r % 2 === 1 && c % 2 === 1;

  const stack: [number, number][] = [[1, 1]];
  cells[toIndex(grid, 1, 1)] = CellType.Empty;
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const options = (
      [
        [r - 2, c],
        [r, c + 2],
        [r + 2, c],
        [r, c - 2],
      ] as [number, number][]
    ).filter(([nr, nc]) => isPassage(nr, nc) && cells[toIndex(grid, nr, nc)] === CellType.Wall);

    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [nr, nc] = options[randomInt(rng, options.length)];
    cells[toIndex(grid, (r + nr) / 2, (c + nc) / 2)] = CellType.Empty; // knock down the wall between
    cells[toIndex(grid, nr, nc)] = CellType.Empty;
    stack.push([nr, nc]);
  }

  // Largest odd coordinate that is still inside the border.
  const maxOdd = (size: number) => ((size - 2) % 2 === 1 ? size - 2 : size - 3);
  const toOdd = (v: number, size: number) => Math.min(Math.max(v % 2 === 1 ? v : v - 1, 1), maxOdd(size));
  const snap = (index: number) => {
    const { row, col } = toRowCol(grid, index);
    return toIndex(grid, toOdd(row, grid.rows), toOdd(col, grid.cols));
  };

  let start = snap(grid.start);
  let end = snap(grid.end);
  if (start === end) end = snap(grid.cells.length - 1);
  if (start === end) start = toIndex(grid, 1, 1);
  return { ...grid, cells, start, end };
}

/** Scatter random walls (and optionally weights) over an otherwise empty grid. */
export function randomObstacles(grid: Grid, density = 0.28, weightDensity = 0, seed = Date.now()): Grid {
  const rng = createRng(seed);
  const cells = grid.cells.map((_, i) => {
    if (i === grid.start || i === grid.end) return CellType.Empty;
    const roll = rng();
    if (roll < density) return CellType.Wall;
    if (roll < density + weightDensity) return CellType.Weight;
    return CellType.Empty;
  });
  return { ...grid, cells };
}
