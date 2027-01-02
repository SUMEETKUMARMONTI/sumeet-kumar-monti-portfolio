import { useEffect, useState } from "react";
import { api } from "./api";
type Link = { token: string; expires: string };
type Public = {
  role: string;
  company: string;
  created: string;
  score: string;
  level: string;
};
export function Share({ id }: { id: number }) {
  const [links, set] = useState<Link[]>([]),
    [msg, say] = useState("");
  useEffect(() => {
    api<Link[]>("shares/" + id).then(set);
  }, [id]);
  const url = links[0] ? location.origin + "/#report=" + links[0].token : "";
  return (
    <details className="panel">
      <summary>Share readiness report</summary>
      <p>
        Anyone with the link can see your role, company type, test date, score
        and level for seven days. No name or answers. Revoking stops future
        access.
      </p>
      {url ? (
        <>
          <input
            aria-label="Report link"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                say("Copied");
              } catch {
                say("Select the link and copy manually.");
              }
            }}
          >
            Copy link
          </button>
          <button
            onClick={async () => {
              await api("shares/" + id, "DELETE");
              set([]);
              say("Revoked");
            }}
          >
            Revoke link
          </button>
        </>
      ) : (
        <button
          onClick={async () => {
            set(await api<Link[]>("shares/" + id, "POST"));
            say("");
          }}
        >
          Create private link
        </button>
      )}
      <p role="status">{msg}</p>
    </details>
  );
}
export function PublicReport() {
  const [rows, set] = useState<Public[]>();
  useEffect(() => {
    api<Public[]>("shared?token=" + encodeURIComponent(location.hash.slice(8)))
      .then(set)
      .catch(() => set([]));
  }, []);
  const row = rows?.[0];
  return (
    <main className="panel mx-auto max-w-xl">
      <small>PREPPATH · SHARED ASSESSMENT</small>
      {row ? (
        <>
          <h1>
            {row.role} · {row.company}
          </h1>
          <h2>
            {Number(row.score).toFixed(1)}% · {row.level}
          </h2>
          <p>
            {row.created.slice(0, 10)} · A practice estimate, not a hiring
            prediction.
          </p>
        </>
      ) : (
        <p>
          {rows
            ? "This link is invalid, expired or revoked."
            : "Loading report…"}
        </p>
      )}
      <a href="/" onClick={() => location.assign("/")}>
        Open PrepPath
      </a>
    </main>
  );
}
