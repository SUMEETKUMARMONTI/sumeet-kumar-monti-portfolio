import { useEffect, useRef, useState } from "react";
type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: () => void;
  onend: () => void;
};
type Engine = new () => Recognition;
export function Dictation({
  append,
  disabled,
}: {
  append: (value: string) => void;
  disabled: boolean;
}) {
  const browser = window as Window & {
    SpeechRecognition?: Engine;
    webkitSpeechRecognition?: Engine;
  };
  const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  const active = useRef<Recognition | null>(null);
  const [listening, listen] = useState(false);
  const [message, say] = useState("");
  function cancel() {
    const engine = active.current;
    active.current = null;
    engine?.abort();
  }
  useEffect(() => () => cancel(), []);
  useEffect(() => {
    if (disabled && active.current) {
      cancel();
      listen(false);
      say("");
    }
  }, [disabled]);
  if (!Engine)
    return (
      <small>
        Dictation is unavailable in this browser. Type your answer below.
      </small>
    );
  function toggle() {
    if (active.current) {
      active.current.stop();
      return;
    }
    if (!Engine) return;
    const engine = new Engine();
    engine.lang = "en-IN";
    active.current = engine;
    listen(true);
    say("Listening…");
    engine.onresult = (e) => {
      if (active.current !== engine) return;
      const words = Array.from(e.results, (r) => r[0].transcript)
        .join(" ")
        .trim();
      if (words) append(words);
      say(
        words
          ? "Check the transcript before submitting."
          : "No speech detected. Try again or type.",
      );
    };
    engine.onerror = () => {
      if (active.current === engine)
        say("Couldn’t hear you. Check microphone access or type your answer.");
    };
    engine.onend = () => {
      if (active.current === engine) {
        active.current = null;
        listen(false);
        say((m) => (m === "Listening…" ? "Try again or type." : m));
      }
    };
    try {
      engine.start();
    } catch {
      active.current = null;
      listen(false);
      say("Dictation unavailable. Type your answer.");
    }
  }
  return (
    <div>
      <small>
        Dictation uses Indian English. Your browser may send audio to its speech
        service. Avoid personal details.
      </small>
      <button type="button" disabled={disabled} onClick={toggle}>
        {listening ? "Stop listening" : "Dictate answer"}
      </button>
      <span role="status">{message}</span>
    </div>
  );
}
