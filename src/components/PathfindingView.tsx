import { useEffect, useMemo, useRef, useState } from "react";
import { CellType, createGrid, type Grid, WEIGHT_COST } from "../algorithms/pathfinding/grid";
import { generateMaze, randomObstacles } from "../algorithms/pathfinding/maze";
import { findPath, PATH_ALGORITHMS, type PathAlgorithm } from "../algorithms/pathfinding/search";
import { usePlayer } from "../hooks/usePlayer";
import { PlayerControls } from "./PlayerControls";

const ROWS = 23;
const COLS = 51;

type Brush = "wall" | "weight" | "erase";
type Drag = { kind: "paint"; brush: Brush } | { kind: "move"; which: "start" | "end" } | null;

export function PathfindingView() {
  const [grid, setGrid] = useState<Grid>(() => createGrid(ROWS, COLS));
  const [algorithm, setAlgorithm] = useState<PathAlgorithm>("astar");
  const [brush, setBrush] = useState<Brush>("wall");
  const [speed, setSpeed] = useState(70);
  const drag = useRef<Drag>(null);

  const result = useMemo(() => findPath(grid, algorithm), [grid, algorithm]);
  const total = result.visited.length + result.path.length;
  // When the animation has finished, edits update the result live instead of restarting it.
  const player = usePlayer(total, speed, { resetKey: result, stickToEnd: true });

  // Rank = the step at which each cell lights up; -1 if never.
  const { visitRank, pathRank } = useMemo(() => {
    const visitRank = new Int32Array(grid.cells.length).fill(-1);
    const pathRank = new Int32Array(grid.cells.length).fill(-1);
    result.visited.forEach((cell, k) => (visitRank[cell] = k));
    result.path.forEach((cell, k) => (pathRank[cell] = result.visited.length + k));
    return { visitRank, pathRank };
  }, [result, grid.cells.length]);

  useEffect(() => {
    const stop = () => (drag.current = null);
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, []);

  const applyAt = (index: number) => {
    const d = drag.current;
    if (!d) return;
    setGrid((g) => {
      if (d.kind === "move") {
        if (g.cells[index] === CellType.Wall || index === g.start || index === g.end) return g;
        return { ...g, [d.which]: index };
      }
      if (index === g.start || index === g.end) return g;
      const value = d.brush === "wall" ? CellType.Wall : d.brush === "weight" ? CellType.Weight : CellType.Empty;
      if (g.cells[index] === value) return g;
      const cells = [...g.cells];
      cells[index] = value;
      return { ...g, cells };
    });
  };

  const onMouseDown = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (index === grid.start) drag.current = { kind: "move", which: "start" };
    else if (index === grid.end) drag.current = { kind: "move", which: "end" };
    else {
      // Clicking a cell that already holds the brush value erases it (toggle).
      const target = brush === "wall" ? CellType.Wall : brush === "weight" ? CellType.Weight : CellType.Empty;
      const effective: Brush = brush !== "erase" && grid.cells[index] === target ? "erase" : brush;
      drag.current = { kind: "paint", brush: effective };
      applyAt(index);
    }
  };

  const info = PATH_ALGORITHMS[algorithm];
  const finished = player.index >= total;
  const showStats = player.index > 0;

  return (
    <section className="view">
      <div className="toolbar">
        <label>
          Algorithm
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as PathAlgorithm)}>
            {Object.entries(PATH_ALGORITHMS).map(([key, a]) => (
              <option key={key} value={key}>{a.name}</option>
            ))}
          </select>
        </label>
        <div className="segmented" role="group" aria-label="Brush">
          {(["wall", "weight", "erase"] as Brush[]).map((b) => (
            <button key={b} className={brush === b ? "active" : ""} onClick={() => setBrush(b)}>
              {b === "wall" ? "Wall" : b === "weight" ? `Weight (×${WEIGHT_COST})` : "Erase"}
            </button>
          ))}
        </div>
        <button onClick={() => setGrid((g) => generateMaze(g))}>Maze</button>
        <button onClick={() => setGrid((g) => randomObstacles({ ...g, cells: g.cells.map(() => CellType.Empty) }, 0.25, 0.1))}>
          Random
        </button>
        <button onClick={() => setGrid((g) => ({ ...g, cells: g.cells.map(() => CellType.Empty) }))}>Clear</button>
      </div>

      <p className="hint">
        {info.description} {!info.weighted && <strong>Ignores weights.</strong>} Drag to draw; drag the green and red cells to
        move start and end.
      </p>

      <div className="grid" style={{ gridTemplateColumns: `repeat(${grid.cols}, 1fr)` }}>
        {grid.cells.map((cell, i) => {
          let cls = "cell";
          if (i === grid.start) cls += " start";
          else if (i === grid.end) cls += " end";
          else if (cell === CellType.Wall) cls += " wall";
          else {
            if (cell === CellType.Weight) cls += " weight";
            if (pathRank[i] >= 0 && pathRank[i] < player.index) cls += " path";
            else if (visitRank[i] >= 0 && visitRank[i] < player.index) cls += " visited";
          }
          return <div key={i} className={cls} onMouseDown={(e) => onMouseDown(i, e)} onMouseEnter={() => applyAt(i)} />;
        })}
      </div>

      <PlayerControls player={player} total={total} speed={speed} onSpeedChange={setSpeed} />

      <dl className="stats">
        <div><dt>Cells explored</dt><dd>{showStats ? Math.min(player.index, result.visited.length) : "–"}</dd></div>
        <div><dt>Path length</dt><dd>{finished ? (result.path.length ? result.path.length - 1 : "no path") : "–"}</dd></div>
        <div><dt>Path cost</dt><dd>{finished && result.path.length ? result.cost : "–"}</dd></div>
        <div><dt>Optimal?</dt><dd>{info.shortest ? (info.weighted ? "Yes (by cost)" : "Yes (by steps)") : "Not guaranteed"}</dd></div>
      </dl>
    </section>
  );
}
