import { cost, type Grid, manhattan, neighbors } from "./grid";
import { PriorityQueue } from "./priorityQueue";

export type PathAlgorithm = "bfs" | "dfs" | "dijkstra" | "astar" | "greedy";

export const PATH_ALGORITHMS: Record<
  PathAlgorithm,
  { name: string; weighted: boolean; shortest: boolean; description: string }
> = {
  dijkstra: {
    name: "Dijkstra",
    weighted: true,
    shortest: true,
    description: "Expands the cheapest frontier node first. Guarantees the lowest-cost path.",
  },
  astar: {
    name: "A* search",
    weighted: true,
    shortest: true,
    description:
      "Dijkstra plus a Manhattan-distance heuristic that steers toward the goal. Still optimal because the heuristic never overestimates.",
  },
  greedy: {
    name: "Greedy best-first",
    weighted: true,
    shortest: false,
    description: "Uses only the heuristic. Often very fast, but can return a longer path.",
  },
  bfs: {
    name: "Breadth-first search",
    weighted: false,
    shortest: true,
    description: "Explores in rings around the start. Shortest by number of steps; ignores weights.",
  },
  dfs: {
    name: "Depth-first search",
    weighted: false,
    shortest: false,
    description: "Follows one branch as far as possible before backtracking. Paths are usually far from shortest.",
  },
};

export interface SearchResult {
  /** Cells in the order they were finalised/expanded. Used to animate the search. */
  visited: number[];
  /** Start → end, inclusive. Empty if the end is unreachable. */
  path: number[];
  /** Total cost of entering every cell on the path after the start. */
  cost: number;
}

function buildPath(prev: Int32Array, start: number, end: number): number[] {
  if (start !== end && prev[end] === -1) return [];
  const path: number[] = [];
  for (let at = end; at !== -1; at = prev[at]) {
    path.push(at);
    if (at === start) break;
  }
  return path.reverse();
}

function pathCost(grid: Grid, path: number[]): number {
  return path.slice(1).reduce((sum, i) => sum + cost(grid, i), 0);
}

function finish(grid: Grid, visited: number[], prev: Int32Array): SearchResult {
  const path = buildPath(prev, grid.start, grid.end);
  return { visited, path, cost: pathCost(grid, path) };
}

function bfs(grid: Grid): SearchResult {
  const n = grid.cells.length;
  const prev = new Int32Array(n).fill(-1);
  const seen = new Uint8Array(n);
  const visited: number[] = [];
  const queue = [grid.start];
  seen[grid.start] = 1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    visited.push(cur);
    if (cur === grid.end) break;
    for (const nb of neighbors(grid, cur)) {
      if (seen[nb]) continue;
      seen[nb] = 1;
      prev[nb] = cur;
      queue.push(nb);
    }
  }
  return finish(grid, visited, prev);
}

function dfs(grid: Grid): SearchResult {
  const n = grid.cells.length;
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const visited: number[] = [];
  const stack = [grid.start];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (done[cur]) continue;
    done[cur] = 1;
    visited.push(cur);
    if (cur === grid.end) break;
    // Push in reverse so the first neighbour (up) is explored first.
    const nbs = neighbors(grid, cur);
    for (let k = nbs.length - 1; k >= 0; k--) {
      const nb = nbs[k];
      if (!done[nb]) {
        prev[nb] = cur;
        stack.push(nb);
      }
    }
  }
  return finish(grid, visited, prev);
}

/**
 * Shared best-first search. Priority = g * gWeight + h * hWeight.
 * Dijkstra: (1, 0). A*: (1, 1). Greedy: (0, 1).
 */
function bestFirst(grid: Grid, gWeight: number, hWeight: number): SearchResult {
  const n = grid.cells.length;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const visited: number[] = [];
  const pq = new PriorityQueue<number>();
  const h = (i: number) => manhattan(grid, i, grid.end);

  dist[grid.start] = 0;
  pq.push(grid.start, hWeight * h(grid.start), h(grid.start));
  while (pq.size > 0) {
    const cur = pq.pop()!;
    if (closed[cur]) continue; // stale queue entry
    closed[cur] = 1;
    visited.push(cur);
    if (cur === grid.end) break;
    for (const nb of neighbors(grid, cur)) {
      if (closed[nb]) continue;
      const g = dist[cur] + cost(grid, nb);
      if (g < dist[nb]) {
        dist[nb] = g;
        prev[nb] = cur;
        pq.push(nb, gWeight * g + hWeight * h(nb), h(nb));
      }
    }
  }
  return finish(grid, visited, prev);
}

export function findPath(grid: Grid, algorithm: PathAlgorithm): SearchResult {
  switch (algorithm) {
    case "bfs":
      return bfs(grid);
    case "dfs":
      return dfs(grid);
    case "dijkstra":
      return bestFirst(grid, 1, 0);
    case "astar":
      return bestFirst(grid, 1, 1);
    case "greedy":
      return bestFirst(grid, 0, 1);
  }
}
