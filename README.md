# Algorithm Visualizer

An interactive visualizer for **graph search** and **sorting** algorithms, built with React 19, TypeScript and Vite.

**Live demo:** https://AbdullahBdour.github.io/algo-visualizer/

![Pathfinding](docs/pathfinding.png)

## Features

### Pathfinding
- **Dijkstra, A\*, greedy best-first, BFS and DFS** on a 23 × 51 grid
- Draw walls and weighted cells, and drag the start and end points around
- **Maze generation** with a seeded randomized depth-first search
- **Live mode**: after an animation finishes, any edit recomputes the path right away
- Statistics: cells explored, path length, path cost, and whether the algorithm guarantees an optimal path

### Sorting
- **Bubble, insertion, selection, merge, quick (median-of-three) and heap sort**
- Input shapes: random, nearly sorted, reversed, and few unique values, to show best and worst cases
- Counts comparisons and array writes as the animation plays

![Sorting](docs/sorting.png)

### Playback
Play, pause, step forward and back, scrub the timeline, and change the speed.

## How it works

The algorithms are pure TypeScript with no React dependency. Each one runs to the end and records what it did: searches record the order in which cells were expanded and the final path, and sorts record their compare, swap, overwrite and sorted steps. The UI then replays the recording. This keeps the algorithms simple and testable, and it makes stepping backwards and scrubbing straightforward.

- Dijkstra, A\* and greedy best-first share one best-first search. Only the priority formula changes (`g`, `g + h`, `h`).
- The priority queue is a hand-written binary heap with deterministic tie-breaking, so animations and tests can be reproduced.
- Quicksort uses median-of-three pivoting to avoid O(n²) behaviour on sorted input.

## Testing

75 tests check correctness against reference implementations, not just example outputs. Dijkstra and A\* path costs are compared with brute-force Bellman–Ford on random weighted grids. Generated mazes are checked to be perfect (spanning trees). Complexity checks confirm, for example, that A\* expands far fewer cells than Dijkstra on an open grid.

## License

MIT
