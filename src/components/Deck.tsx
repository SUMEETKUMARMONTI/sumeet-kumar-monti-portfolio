"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Moon, Sun } from "lucide-react";
export function Deck({
  children,
  names,
  ids,
  brand,
}: {
  children: ReactNode;
  names: string[];
  ids: string[];
  brand: string;
}) {
  const [index, select] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = root.current!,
      slides = Array.from(box.querySelectorAll<HTMLElement>("section.slide"));
    const small = matchMedia("(max-width: 850px)"),
      still = matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0,
      until = 0,
      frame = 0,
      scrollFrame = 0,
      x = 0,
      y = 0,
      card: HTMLElement | null = null;
    function update(next: number, scroll = false) {
      const prev = current,
        hadFocus = slides[current].contains(document.activeElement);
      current = next;
      select(next);
      slides.forEach((s, i) => {
        const diff = i - current;
        s.dataset.side = diff === 0 ? "center" : diff < 0 ? "left" : "right";
        s.inert = small.matches
          ? diff !== 0 &&
            (s.getBoundingClientRect().bottom <= 0 ||
              s.getBoundingClientRect().top >= innerHeight)
          : diff !== 0;
        if (i === next && prev !== current && !small.matches) s.scrollTop = 0;
      });
      if (scroll && small.matches) {
        slides[next].scrollIntoView({ behavior: "instant" });
        slides.forEach((s) => {
          const b = s.getBoundingClientRect();
          s.inert = b.bottom <= 0 || b.top >= innerHeight;
        });
      }
      if (prev !== next && hadFocus && scroll)
        slides[next].focus({ preventScroll: true });
    }
    function go(i: number) {
      if (i < 0 || i >= slides.length) return;
      history.pushState(null, "", "#" + slides[i].id);
      update(i, true);
    }
    function hash() {
      const n = slides.findIndex((s) => s.id === location.hash.slice(1));
      update(Math.max(n, 0), true);
    }
    function click(e: MouseEvent) {
      const a = (e.target as Element).closest<HTMLElement>(
        "[data-step],a[href^='#']",
      );
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.dataset.step) {
        go(current + Number(a.dataset.step));
        return;
      }
      const n = slides.findIndex((s) => "#" + s.id === a.getAttribute("href"));
      if (n >= 0) {
        e.preventDefault();
        go(n);
        if (a.classList.contains("skip"))
          slides[n].focus({ preventScroll: true });
      }
    }
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        (e.target as Element).closest("input,textarea,select,[contenteditable]")
      )
        return;
      const step = ["ArrowRight", "PageDown", "ArrowDown"].includes(e.key)
        ? 1
        : ["ArrowLeft", "PageUp", "ArrowUp"].includes(e.key)
          ? -1
          : 0;
      if (step) {
        e.preventDefault();
        go(current + step);
      }
    }
    function wheel(e: WheelEvent) {
      if (
        small.matches ||
        e.ctrlKey ||
        document.querySelector("dialog[open]") ||
        Math.abs(e.deltaY) < 6 ||
        (e.target as Element).closest("textarea")
      )
        return;
      const s = slides[current],
        down = e.deltaY > 0;
      if (
        down
          ? s.scrollTop + s.clientHeight < s.scrollHeight - 2
          : s.scrollTop > 2
      ) {
        until = performance.now() + 190;
        return;
      }
      const now = performance.now();
      if (now < until) {
        until = Math.max(until, now + 110);
        return;
      }
      until = now + 650;
      go(current + (down ? 1 : -1));
    }
    function start(e: TouchEvent) {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    }
    function end(e: TouchEvent) {
      if (
        document.querySelector("dialog[open]") ||
        (e.target as Element).closest("input,textarea,select")
      )
        return;
      const dx = x - e.changedTouches[0].clientX,
        dy = y - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(dy))
        go(current + Math.sign(dx));
    }
    function scroll() {
      if (!small.matches || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        let n = 0;
        slides.forEach((s, i) => {
          const b = s.getBoundingClientRect();
          if (b.top <= innerHeight * 0.42) n = i;
          s.inert = b.bottom <= 0 || b.top >= innerHeight;
        });
        if (n !== current) {
          update(n);
          history.replaceState(null, "", "#" + slides[n].id);
        }
      });
    }
    function move(e: PointerEvent) {
      if (frame || small.matches || still.matches || e.pointerType !== "mouse")
        return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const node = (e.target as Element).closest<HTMLElement>(
          ".card,.portrait",
        );
        if (node !== card) {
          card?.style.removeProperty("--rx");
          card?.style.removeProperty("--ry");
          card = node;
        }
        if (node) {
          const b = node.getBoundingClientRect();
          node.style.setProperty(
            "--rx",
            (0.5 - (e.clientY - b.top) / b.height) * 6 + "deg",
          );
          node.style.setProperty(
            "--ry",
            ((e.clientX - b.left) / b.width - 0.5) * 7 + "deg",
          );
        }
        box.style.setProperty("--x", e.clientX + "px");
        box.style.setProperty("--y", e.clientY + "px");
      });
    }
    hash();
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("hashchange", hash);
    small.addEventListener("change", hash);
    window.addEventListener("keydown", key);
    box.addEventListener("click", click);
    box.addEventListener("wheel", wheel, { passive: true });
    box.addEventListener("touchstart", start, { passive: true });
    box.addEventListener("touchend", end);
    box.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("hashchange", hash);
      small.removeEventListener("change", hash);
      window.removeEventListener("keydown", key);
      box.removeEventListener("click", click);
      box.removeEventListener("wheel", wheel);
      box.removeEventListener("touchstart", start);
      box.removeEventListener("touchend", end);
      box.removeEventListener("pointermove", move);
    };
  }, [ids]);
  return (
    <div className="deck" ref={root}>
      <a className="skip" href={"#" + ids[index]}>
        Skip to slide
      </a>
      <header>
        <div className="wrap">
          <a href="#home" className="brand">
            {brand}
            <span>.</span>
          </a>
          <nav>
            {names.slice(1, -1).map((n, i) => (
              <a
                aria-current={index === i + 1 ? "page" : undefined}
                key={n}
                href={"#" + ids[i + 1]}
              >
                {n.split(" & ")[0]}
              </a>
            ))}
          </nav>
          <button
            aria-label="Toggle theme"
            onClick={() => {
              const r = document.documentElement;
              r.dataset.mode = localStorage.mode =
                r.dataset.mode === "dark" ? "light" : "dark";
            }}
          >
            <Moon className="moon" />
            <Sun className="sun" />
          </button>
          <a className="btn" href="#contact">
            {names[7]} ↗
          </a>
        </div>
      </header>
      <main>{children}</main>
      <footer>
        <div className="wrap">
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            Slide {index + 1} of {names.length}: {names[index]}
          </span>
          <div className="count">
            0{index + 1} <span>/ 08</span> <b>{names[index]}</b>
          </div>
          <div className="dots">
            {names.map((n, i) => (
              <a
                key={n}
                href={"#" + ids[i]}
                aria-label={n}
                aria-current={index === i ? "step" : undefined}
              />
            ))}
          </div>
          <div className="row">
            <button
              data-step="-1"
              disabled={!index}
              aria-label="Previous slide"
            >
              <ArrowLeft />
            </button>
            <button
              data-step="1"
              disabled={index === 7}
              aria-label="Next slide"
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="progress" style={{ width: (index + 1) * 12.5 + "%" }} />
      </footer>
    </div>
  );
}
export function Ongoing({
  start,
  end,
  label,
}: {
  start: string;
  end: string;
  label: string;
}) {
  const [active, set] = useState(false);
  useEffect(() => {
    function tick() {
      const now = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Kolkata",
      }).format(new Date());
      set(now >= start && now <= end);
    }
    tick();
    const h = setInterval(tick, 30000);
    return () => clearInterval(h);
  }, [start, end]);
  return active ? <small className="mint">{label}</small> : null;
}
