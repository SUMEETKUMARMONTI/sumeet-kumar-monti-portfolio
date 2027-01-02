import { useEffect, useState } from "react";
export function Visual() {
  const [selection, change] = useState(false),
    [index, step] = useState(0),
    [playing, play] = useState(false);
  const a = [45, 80, 25, 67, 93, 38, 52, 74, 30],
    frames = [{ values: [...a], pair: [-1, -1] }];
  function capture(i: number, j: number) {
    frames.push({ values: [...a], pair: [i, j] });
  }
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (
      let j = selection ? i + 1 : 1;
      j < (selection ? a.length : a.length - i);
      j++
    ) {
      capture(selection ? min : j - 1, j);
      if (selection) {
        if (a[j] < a[min]) min = j;
      } else if (a[j] < a[j - 1]) {
        [a[j], a[j - 1]] = [a[j - 1], a[j]];
        capture(j - 1, j);
      }
    }
    if (selection) {
      [a[i], a[min]] = [a[min], a[i]];
      capture(i, min);
    }
  }
  useEffect(() => {
    if (!playing) return;
    if (index >= frames.length - 1) {
      play(false);
      return;
    }
    const t = setTimeout(() => step(index + 1), 300);
    return () => clearTimeout(t);
  }, [playing, index]);
  const f = frames[index];
  return (
    <div className="panel">
      <select
        onChange={(e) => {
          change(e.target.value === "Selection");
          step(0);
          play(false);
        }}
      >
        <option>Bubble</option>
        <option>Selection</option>
      </select>
      <div className="flex items-end gap-2 h-64">
        {f.values.map((v, i) => (
          <div
            className="flex-1 text-center  rounded-t"
            style={{
              height: v + "%",
              background: f.pair.includes(i) ? "var(--primary)" : "var(--soft)",
              color: f.pair.includes(i) ? "var(--on-primary)" : "var(--text)",
            }}
            key={i}
          >
            {v}
          </div>
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={frames.length - 1}
        value={index}
        onChange={(e) => step(+e.target.value)}
      />
      <div className="row">
        <button
          onClick={() => {
            if (index === frames.length - 1) step(0);
            play(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          disabled={index === frames.length - 1}
          onClick={() => step(index + 1)}
        >
          Step
        </button>
        {index + 1} / {frames.length}
      </div>
      <p>
        {selection
          ? "Selection sort moves the smallest remaining item to the front."
          : "Bubble sort swaps adjacent out-of-order items."}{" "}
        Both have quadratic worst-case running time.
      </p>
    </div>
  );
}
