import { useEffect } from "react";
import type { Player } from "../hooks/usePlayer";

interface Props {
  player: Player;
  total: number;
  speed: number;
  onSpeedChange: (speed: number) => void;
}

export function PlayerControls({ player, total, speed, onSpeedChange }: Props) {
  // Keyboard shortcuts: space = play/pause, arrows = step, Home/End = jump.
  const { playing, play, pause, stepForward, stepBack, reset, finish } = player;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
      if (e.key === " ") {
        e.preventDefault();
        if (playing) pause();
        else play();
      } else if (e.key === "ArrowRight") stepForward();
      else if (e.key === "ArrowLeft") stepBack();
      else if (e.key === "Home") reset();
      else if (e.key === "End") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, play, pause, stepForward, stepBack, reset, finish]);

  return (
    <div className="player">
      <div className="player-buttons">
        <button onClick={player.reset} title="Reset (Home)" aria-label="Reset">⏮</button>
        <button onClick={player.stepBack} title="Step back (←)" aria-label="Step back">◀</button>
        {player.playing ? (
          <button className="primary" onClick={player.pause} title="Pause (Space)">Pause</button>
        ) : (
          <button className="primary" onClick={player.play} title="Play (Space)">
            {player.done ? "Replay" : "Play"}
          </button>
        )}
        <button onClick={player.stepForward} title="Step forward (→)" aria-label="Step forward">▶</button>
        <button onClick={player.finish} title="Jump to end (End)" aria-label="Jump to end">⏭</button>
      </div>
      <label className="slider">
        <span>Speed</span>
        <input type="range" min={1} max={100} value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))} />
      </label>
      <label className="slider timeline">
        <span>
          Step {player.index} / {total}
        </span>
        <input
          type="range"
          min={0}
          max={total}
          value={player.index}
          onChange={(e) => player.seek(Number(e.target.value))}
          aria-label="Timeline"
        />
      </label>
    </div>
  );
}
