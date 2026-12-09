export const CellType = {
  Empty: 0,
  Wall: 1,
  Weight: 2,
} as const;
export type CellType = (typeof CellType)[keyof typeof CellType];

/** Cost of entering a weighted cell. Unweighted algorithms (BFS, DFS) ignore it. */
export const WEIGHT_COST = 5;

export interface Grid {
  rows: number;
  cols: number;
  /** One entry per cell, row-major: index = row * cols + col. */
  cells: CellType[];
  start: number;
  end: number;
}

export function createGrid(rows: number, cols: number): Grid {
  const mid = Math.floor(rows / 2);
  return {
    rows,
    cols,
    cells: new Array<CellType>(rows * cols).fill(CellType.Empty),
    start: mid * cols + Math.floor(cols / 5),
    end: mid * cols + cols - 1 - Math.floor(cols / 5),
  };
}

export const toIndex = (grid: Grid, row: number, col: number) => row * grid.cols + col;
export const toRowCol = (grid: Grid, index: number) => ({
  row: Math.floor(index / grid.cols),
  col: index % grid.cols,
});

export function cost(grid: Grid, index: number): number {
  return grid.cells[index] === CellType.Weight ? WEIGHT_COST : 1;
}

/** 4-directional neighbours that are inside the grid and not walls. Order: up, right, down, left. */
export function neighbors(grid: Grid, index: number): number[] {
  const { row, col } = toRowCol(grid, index);
  const result: number[] = [];
  const candidates: [number, number][] = [
    [row - 1, col],
    [row, col + 1],
    [row + 1, col],
    [row, col - 1],
  ];
  for (const [r, c] of candidates) {
    if (r < 0 || c < 0 || r >= grid.rows || c >= grid.cols) continue;
    const i = toIndex(grid, r, c);
    if (grid.cells[i] !== CellType.Wall) result.push(i);
  }
  return result;
}

export function manhattan(grid: Grid, a: number, b: number): number {
  const p = toRowCol(grid, a);
  const q = toRowCol(grid, b);
  return Math.abs(p.row - q.row) + Math.abs(p.col - q.col);
}
