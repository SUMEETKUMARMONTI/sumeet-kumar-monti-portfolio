"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Lab from "./Charts";
import { X, FileText } from "lucide-react";
export function Network({ label }: { label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      mq = matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = false,
      dispose: (() => void) | undefined;
    const compact = matchMedia("(max-width:850px)");
    const low =
      navigator.hardwareConcurrency <= 2 ||
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 2;
    function init() {
      if (compact.matches || low || stopped || mq.matches || dispose) return;
      const gl = el.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        failIfMajorPerformanceCaveat: true,
      });
      if (!gl) return;
      import("./network")
        .then(({ mount }) => {
          if (!stopped && !mq.matches && !compact.matches && !dispose)
            dispose = mount(el, gl);
        })
        .catch(() => {});
    }
    const t = setTimeout(() => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(init);
      else init();
    }, 600);
    function stop() {
      dispose?.();
      dispose = undefined;
      if (!mq.matches) init();
    }
    compact.addEventListener("change", stop);
    mq.addEventListener("change", stop);
    return () => {
      stopped = true;
      compact.removeEventListener("change", stop);
      mq.removeEventListener("change", stop);
      clearTimeout(t);
      dispose?.();
    };
  }, []);
  return <canvas ref={ref} role="img" aria-label={label} />;
}
export function Modal({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [show, set] = useState(false);
  return (
    <>
      <button
        className="btn"
        onClick={() => {
          set(true);
          ref.current?.showModal();
        }}
      >
        <FileText />
        {label}
      </button>
      <dialog ref={ref} aria-label={label} onClose={() => set(false)}>
        <button aria-label="Close" onClick={() => ref.current?.close()}>
          <X />
        </button>
        {show && children}
      </dialog>
    </>
  );
}
export function Filter({
  tags,
  buttons,
  children,
  empty,
}: {
  buttons: string[];
  tags: string[][];
  children: ReactNode;
  empty: string;
}) {
  const [tag, set] = useState("");
  useEffect(() => {
    const f = (e: Event) => set((e as CustomEvent<string>).detail);
    window.addEventListener("skill", f);
    return () => window.removeEventListener("skill", f);
  }, []);
  const hits = tags.map((t) => !tag || t.includes(tag));
  return (
    <>
      <div className="row filters">
        {["", ...buttons, ...(tag && !buttons.includes(tag) ? [tag] : [])].map(
          (t) => (
            <button key={t} aria-pressed={tag === t} onClick={() => set(t)}>
              {t || "All"}
            </button>
          ),
        )}
      </div>
      <div className="projects grid" data-filtered={!!tag}>
        {(Array.isArray(children) ? children : [children]).map((c, i) => (
          <div key={i} hidden={!hits[i]}>
            {c}
          </div>
        ))}
      </div>
      {!hits.some(Boolean) && <p role="status">{empty}</p>}
    </>
  );
}
export function Ring({ items, label }: { items: string[]; label: string }) {
  const [angle, rotate] = useState(0);
  return (
    <div className="ringPanel">
      <p>{label}</p>
      <div className="orbit">
        <div
          className="ring"
          style={{ transform: "rotateX(-53deg) rotateY(" + angle + "deg)" }}
        >
          {items.map((t, i) => (
            <a
              href="#projects"
              key={t}
              style={{
                transform:
                  "rotateY(" +
                  (i * 360) / items.length +
                  "deg) translateZ(var(--radius)) rotateY(" +
                  ((-i * 360) / items.length - angle) +
                  "deg) rotateX(53deg)",
              }}
              onClick={() =>
                window.dispatchEvent(new CustomEvent("skill", { detail: t }))
              }
            >
              {t}
            </a>
          ))}
        </div>
      </div>
      <div className="row">
        <button
          className="btn"
          aria-label="Rotate skills left"
          onClick={() => rotate(angle - 360 / items.length)}
        >
          ←
        </button>
        <button
          className="btn"
          aria-label="Rotate skills right"
          onClick={() => rotate(angle + 360 / items.length)}
        >
          →
        </button>
      </div>
    </div>
  );
}
export function Lesson({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div>
      <h3>{label}</h3>
      {children}
      <Lab />
    </div>
  );
}
