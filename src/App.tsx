import { useState } from "react";
import { PathfindingView } from "./components/PathfindingView";
import { SortingView } from "./components/SortingView";

type Tab = "pathfinding" | "sorting";

export default function App() {
  const [tab, setTab] = useState<Tab>("pathfinding");
  return (
    <div className="app">
      <header>
        <h1>Algorithm Visualizer</h1>
        <nav className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === "pathfinding"} className={tab === "pathfinding" ? "active" : ""} onClick={() => setTab("pathfinding")}>
            Pathfinding
          </button>
          <button role="tab" aria-selected={tab === "sorting"} className={tab === "sorting" ? "active" : ""} onClick={() => setTab("sorting")}>
            Sorting
          </button>
        </nav>
      </header>
      <main>{tab === "pathfinding" ? <PathfindingView /> : <SortingView />}</main>
      <footer>
        Space: play/pause · ←/→: step · Home/End: jump ·{" "}
        <a href="https://github.com/AbdullahBdour/algo-visualizer">Source on GitHub</a>
      </footer>
    </div>
  );
}
