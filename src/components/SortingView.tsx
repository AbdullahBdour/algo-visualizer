import { useMemo, useState } from "react";
import { ARRAY_SHAPES, type ArrayShape, makeArray } from "../algorithms/sorting/arrays";
import { recordSort, replay, SORT_ALGORITHMS, type SortAlgorithm } from "../algorithms/sorting/sorts";
import { usePlayer } from "../hooks/usePlayer";
import { PlayerControls } from "./PlayerControls";

export function SortingView() {
  const [algorithm, setAlgorithm] = useState<SortAlgorithm>("quick");
  const [shape, setShape] = useState<ArrayShape>("random");
  const [size, setSize] = useState(48);
  const [seed, setSeed] = useState(() => Date.now());
  const [speed, setSpeed] = useState(60);

  const input = useMemo(() => makeArray(size, shape, seed), [size, shape, seed]);
  const { steps } = useMemo(() => recordSort(input, algorithm), [input, algorithm]);
  const player = usePlayer(steps.length, speed, { resetKey: steps });
  // Replaying from scratch is O(steps) and fast enough for arrays of this size; it also makes stepping backwards trivial.
  const frame = useMemo(() => replay(input, steps, player.index), [input, steps, player.index]);

  const highlight = (i: number): string => {
    const a = frame.active;
    if (frame.sorted.has(i)) return "bar sorted";
    if (!a || player.index === 0) return "bar";
    if (a.kind === "swap" && (a.i === i || a.j === i)) return "bar swap";
    if (a.kind === "overwrite" && a.i === i) return "bar swap";
    if (a.kind === "compare" && (a.i === i || a.j === i)) return "bar compare";
    return "bar";
  };

  const info = SORT_ALGORITHMS[algorithm];

  return (
    <section className="view">
      <div className="toolbar">
        <label>
          Algorithm
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as SortAlgorithm)}>
            {Object.entries(SORT_ALGORITHMS).map(([key, a]) => (
              <option key={key} value={key}>{a.name}</option>
            ))}
          </select>
        </label>
        <label>
          Input
          <select value={shape} onChange={(e) => setShape(e.target.value as ArrayShape)}>
            {Object.entries(ARRAY_SHAPES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        <label className="slider">
          <span>Size: {size}</span>
          <input type="range" min={8} max={120} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <button onClick={() => setSeed(Date.now())}>New array</button>
      </div>

      <p className="hint">
        {info.complexity} · {info.stable ? "stable" : "not stable"}.{" "}
        <span className="legend compare">compare</span> <span className="legend swap">write</span>{" "}
        <span className="legend sorted">in final position</span>
      </p>

      <div className="bars" aria-label="Array being sorted">
        {frame.values.map((v, i) => (
          <div key={i} className={highlight(i)} style={{ height: `${v}%` }} title={String(v)} />
        ))}
      </div>

      <PlayerControls player={player} total={steps.length} speed={speed} onSpeedChange={setSpeed} />

      <dl className="stats">
        <div><dt>Comparisons</dt><dd>{frame.comparisons}</dd></div>
        <div><dt>Array writes</dt><dd>{frame.writes}</dd></div>
        <div><dt>Total steps</dt><dd>{steps.length}</dd></div>
      </dl>
    </section>
  );
}
