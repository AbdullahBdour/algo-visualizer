import { describe, expect, it } from "vitest";
import { CellType, createGrid, type Grid, neighbors, toIndex, WEIGHT_COST } from "./grid";
import { generateMaze, randomObstacles } from "./maze";
import { findPath, PATH_ALGORITHMS, type PathAlgorithm } from "./search";

const all = Object.keys(PATH_ALGORITHMS) as PathAlgorithm[];

/** Reference shortest-path cost via Bellman-Ford style relaxation (slow but obviously correct). */
function referenceCost(grid: Grid, weighted: boolean): number {
  const dist = new Array(grid.cells.length).fill(Infinity);
  dist[grid.start] = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < grid.cells.length; i++) {
      if (dist[i] === Infinity) continue;
      for (const nb of neighbors(grid, i)) {
        const w = weighted && grid.cells[nb] === CellType.Weight ? WEIGHT_COST : 1;
        if (dist[i] + w < dist[nb]) {
          dist[nb] = dist[i] + w;
          changed = true;
        }
      }
    }
  }
  return dist[grid.end];
}

function isValidPath(grid: Grid, path: number[]): boolean {
  if (path[0] !== grid.start || path.at(-1) !== grid.end) return false;
  return path.every((cell, k) => k === 0 || neighbors(grid, path[k - 1]).includes(cell));
}

describe.each(all)("%s", (algorithm) => {
  it("finds a valid path on random grids, or none when unreachable", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const grid = randomObstacles(createGrid(15, 25), 0.3, 0.15, seed);
      const result = findPath(grid, algorithm);
      const reachable = referenceCost(grid, false) !== Infinity;
      if (!reachable) {
        expect(result.path).toEqual([]);
        continue;
      }
      expect(isValidPath(grid, result.path)).toBe(true);
      expect(result.visited[0]).toBe(grid.start);
      expect(new Set(result.visited).size).toBe(result.visited.length); // no cell expanded twice
    }
  });

  it("returns the trivial path when start equals end", () => {
    const grid = { ...createGrid(5, 5), start: 12, end: 12 };
    expect(findPath(grid, algorithm).path).toEqual([12]);
  });
});

describe("optimality", () => {
  it("Dijkstra and A* find the minimum weighted cost", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const grid = randomObstacles(createGrid(15, 25), 0.25, 0.25, seed);
      const best = referenceCost(grid, true);
      if (best === Infinity) continue;
      expect(findPath(grid, "dijkstra").cost).toBe(best);
      expect(findPath(grid, "astar").cost).toBe(best);
    }
  });

  it("BFS finds the minimum number of steps", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const grid = randomObstacles(createGrid(15, 25), 0.3, 0, seed);
      const best = referenceCost(grid, false);
      if (best === Infinity) continue;
      expect(findPath(grid, "bfs").path.length - 1).toBe(best);
    }
  });

  it("A* expands fewer cells than Dijkstra on an open grid", () => {
    const grid = createGrid(25, 51);
    expect(findPath(grid, "astar").visited.length).toBeLessThan(findPath(grid, "dijkstra").visited.length / 3);
  });

  it("Dijkstra routes around an expensive weight wall when a cheap detour exists", () => {
    const grid = createGrid(7, 9);
    grid.start = toIndex(grid, 1, 0);
    grid.end = toIndex(grid, 1, 8);
    for (let r = 1; r < 6; r++) grid.cells[toIndex(grid, r, 4)] = CellType.Weight;
    const result = findPath(grid, "dijkstra");
    expect(result.path.some((i) => grid.cells[i] === CellType.Weight)).toBe(false);
    // Straight through costs 7 + 5 = 12; the detour over row 0 costs 1 + 8 + 1 = 10.
    expect(result.cost).toBe(10);
  });
});

describe("maze generation", () => {
  it("produces a perfect maze where start and end are connected", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const maze = generateMaze(createGrid(21, 41), seed);
      expect(maze.cells[maze.start]).toBe(CellType.Empty);
      expect(maze.cells[maze.end]).toBe(CellType.Empty);
      expect(findPath(maze, "bfs").path.length).toBeGreaterThan(0);

      // A perfect maze is a spanning tree: open cells = open edges + 1.
      let open = 0;
      let edges = 0;
      maze.cells.forEach((c, i) => {
        if (c === CellType.Wall) return;
        open++;
        edges += neighbors(maze, i).length;
      });
      expect(edges / 2).toBe(open - 1);
    }
  });

  it("is deterministic for a given seed", () => {
    expect(generateMaze(createGrid(21, 41), 7).cells).toEqual(generateMaze(createGrid(21, 41), 7).cells);
  });
});
