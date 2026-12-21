import { useState } from "react";
import d from "../data/portfolio.json";
export default function Lab() {
  const [i, set] = useState(1),
    { threshold, tp, fp, fn } = d.sample[i];
  return (
    <>
      <p className="mint">{d.ui.data}</p>
      <div className="bars" aria-live="polite">
        {[tp / (tp + fp), tp / (tp + fn), (2 * tp) / (2 * tp + fp + fn)].map(
          (v, j) => (
            <div key={j}>
              <strong>{Math.round(v * 100)}%</strong>
              <div className="column" style={{ height: v * 120 }} />
              <span>{d.ui.metrics[j]}</span>
            </div>
          ),
        )}
      </div>
      <label>
        {d.ui.threshold} {threshold}
        <input
          type="range"
          min="0"
          max={d.sample.length - 1}
          value={i}
          aria-valuetext={String(threshold)}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <p>
        {tp} correct · {fp} false alarms · {fn} missed
      </p>
      <details>
        <summary>{d.training.exercise}</summary>
        {d.training.answer}
      </details>
    </>
  );
}
