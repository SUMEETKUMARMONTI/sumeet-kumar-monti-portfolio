"use client";
import { useState } from "react";
import { Copy, ArrowUpRight } from "lucide-react";
import type d from "../data/portfolio.json";

export function ContactLinks({ c }: { c: typeof d.contact }) {
  return (
    <>
      <a href={"mailto:" + c.email} style={{overflowWrap:"anywhere"}}>{c.email}</a>{" "}
      <a className="btn" href={c.whatsapp} aria-label="Message Sumeet on WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
          <path d="M4 17A10 10 0 1 1 7 20L2 22Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
          <path d="M8 6.5c-.7 0-1.7 1.3-1.7 2.6 0 2.8 5 8.1 8.6 8.1 1.4 0 2.8-1.1 2.8-2.4 0-.5-2.8-1.8-3.1-1.7l-1.4 1.5a9 9 0 0 1-4-3.9l1.2-1.5-1.2-2.7Z"/>
        </svg>
      </a>
    </>
  );
}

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
        <ContactLinks c={c} />{" "}
        <button
          aria-label="Copy email"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(c.email);
              set("Copied");
            } catch {
              set("Click the address to open your email app");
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
