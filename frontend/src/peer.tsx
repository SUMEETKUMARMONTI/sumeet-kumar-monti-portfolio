import { useState, useEffect } from "react";
import { api } from "./api";
type Room = {
  code: string;
  creator: boolean;
  paired: boolean;
  messages: string;
  expires: string;
};
const labels = ["Question", "Answer", "Feedback"];
export function Peer({ account }: { account: number }) {
  const key = "peer-" + account;
  const [code, write] = useState(sessionStorage.getItem(key) || ""),
    [room, set] = useState<Room>(),
    [draft, type] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false);
  const turns: string[] = JSON.parse(room?.messages || "[]"),
    n = turns.length;
  const path = "peers/" + room?.code;
  useEffect(() => {
    if (!room || n === 6) return;
    let active = true;
    const id = setInterval(async () => {
      try {
        const r = await api<Room>(path);
        if (active) set(r);
      } catch {
        if (active)
          say("Room unavailable. Check your connection or leave this view.");
      }
    }, 3500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [path, n, room?.paired]);
  async function act(url: string, end = false) {
    lock(true);
    say("");
    try {
      const r = await api<Room>(
        url,
        end ? "DELETE" : "POST",
        url === path && !end ? { step: n, message: draft } : undefined,
      );
      if (end) {
        sessionStorage.removeItem(key);
        write("");
        set(undefined);
      } else {
        sessionStorage.setItem(key, r.code);
        write(r.code);
        set(r);
      }
      type("");
    } catch {
      say(
        "Could not update. Check the code, turn and connection. Rooms expire after one hour.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <p>
        Private text practice with a classmate. Share the room code privately.
        Both students need accounts. Messages are stored on the server. Avoid
        personal or confidential details.
      </p>
      {!room ? (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() => act("peers")}
          >
            Create room
          </button>
          <label>
            Room code
            <input
              value={code}
              onChange={(e) => write(e.target.value.trim())}
            />
          </label>
          <button
            disabled={busy || !/^[a-f0-9-]{36}$/i.test(code)}
            onClick={() => act("peers/" + code + "/join")}
          >
            Join or resume
          </button>
        </>
      ) : (
        <>
          <label>
            Room code
            <input
              readOnly
              value={room.code}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <small>
            Expires {new Date(room.expires).toLocaleTimeString()} · Either
            person can delete this room
          </small>
          {turns.map((v, i) => (
            <p key={i}>
              <b>
                Round {1 + Math.floor(i / 3)} · {labels[i % 3]}
              </b>
              <br />
              {v}
            </p>
          ))}
          <h3 aria-live="polite">
            {!room.paired
              ? "Waiting for your partner"
              : n === 6
                ? "Both rounds complete"
                : (n >= 3 ? "Roles switched · " : "") +
                  ([0, 2, 4].includes(n) === room.creator
                    ? "Your turn"
                    : "Partner’s turn") +
                  " · " +
                  labels[n % 3]}
          </h3>
          {room.paired && n < 6 && [0, 2, 4].includes(n) === room.creator && (
            <>
              <textarea
                aria-label="Interview message"
                value={draft}
                maxLength={1200}
                onChange={(e) => type(e.target.value)}
                placeholder={
                  [
                    "Ask about a difficult project decision.",
                    "Explain your choice and give evidence.",
                    "Give one strength and one concrete improvement.",
                  ][n % 3]
                }
              />
              <button
                className="primary"
                disabled={busy || !draft.trim()}
                onClick={() => act(path)}
              >
                Send {labels[n % 3].toLowerCase()}
              </button>
            </>
          )}
          <button
            disabled={busy}
            onClick={() =>
              confirm("Delete this room and messages for both participants?") &&
              act(path, true)
            }
          >
            Delete room
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </>
  );
}
