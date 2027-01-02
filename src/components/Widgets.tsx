"use client";
import { useState } from "react";
import { Mail, Copy, ArrowUpRight } from "lucide-react";
import type d from "../data/portfolio.json";

export function LinkChip({ href, label }: { href: string; label: string }) {
  return href.startsWith("https://") ? (
    <a className="btn" href={href}>
      {label}
      <ArrowUpRight />
    </a>
  ) : null;
}
export function Contact({
  c,
  line,
  title,
}: {
  c: typeof d.contact;
  line: string;
  title: string;
}) {
  const [msg, set] = useState(""),
    [status, report] = useState("");
  const active = c.form.startsWith("https://");
  return (
    <div className="grid2">
      <article className="card">
        <h3>{title}</h3>
        <a className="primary" href={"mailto:" + c.email} aria-label="Email Sumeet" title="Email Sumeet"><Mail aria-hidden="true" /></a>{" "}
        <button
          aria-label="Copy email"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(c.email);
              set("Copied");
            } catch {
              set("Use the envelope to open your email app");
            }
          }}
        >
          <Copy />
        </button>
        <span role="status">{msg}</span>
        <p>{line}</p>
        <div className="row">
          <LinkChip label="Think with Sumeet" href={c.YouTube} />
          {(["LinkedIn", "GitHub"] as const).map((k) => (
            <LinkChip key={k} label={k} href={c[k]} />
          ))}
        </div>
      </article>
      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          if (!String(f.get("message")).trim())
            return report("Please enter a message.");
          if (!active) {
            location.href =
              "mailto:" +
              c.email +
              "?subject=Portfolio%20inquiry&body=" +
              encodeURIComponent(f.get("message") + "\n" + f.get("email"));
            report(
              "Send the draft in your email app.",
            );
            return;
          }
          try {
            const r = await fetch(c.form, {
              method: "POST",
              body: f,
              headers: { Accept: "application/json" },
            });
            if (!r.ok) throw Error();
            report("Message sent.");
            form.reset();
          } catch {
            report("Unable to send. Please email me directly.");
          }
        }}
      >
        <label>
          Your email
          <input required type="email" name="email" />
        </label>
        <label>
          Message
          <textarea name="message" required minLength={5} />
        </label>
        <button className="primary">
          {active ? "Send message" : "Open email draft"} ↗
        </button>
        <p role="status">{status}</p>
      </form>
    </div>
  );
}
