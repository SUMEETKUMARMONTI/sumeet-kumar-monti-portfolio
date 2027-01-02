export type Profile = {
  id: number;
  name: string;
  role: string;
  email: string;
  target: number | null;
  hours: number;
};
export type Target = {
  id: number;
  role: string;
  company: string;
  band: string;
};
export type Skill = {
  skill: string;
  weight: number;
  difficulty: string;
  required: number;
  mandatory: boolean;
  hours: number;
  prerequisites: string;
  estimated: boolean;
};
export type Entry = {
  id: number;
  kind: string;
  title: string;
  body: string;
  due: string | null;
  stage: string;
  done: boolean;
};
export type History = {
  id: number;
  target: number;
  score: number | null;
  kind: string;
  created: string;
  level: string;
};
export type Report = {
  score: number;
  level: string;
  mandatoryPassed: boolean;
  weeks: number;
  skills: (Skill & { score: number })[];
  priorities: string[];
  strengths: string[];
};
export type Item = {
  id: number;
  prompt: string;
  skill: string;
  difficulty: string;
  kind: string;
  choices: string[];
  answer: string;
  explanation: string;
  correct: boolean;
};
export type Attempt = {
  id: number;
  kind: string;
  items: Item[];
  expires: string;
  answers: Record<number, string>;
  report: Report | null;
};
export type Session = { token: string; profile: Profile };
let token = "",
  renewing: Promise<Session> | null = null;
export function setToken(value: string) {
  token = value;
}
export async function api<T = void>(
  path: string,
  method = "GET",
  data?: unknown,
  retry = true,
  receive?: (chunk: string) => void,
): Promise<T> {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-PrepPath": "1",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(data),
  });
  if (res.status === 401 && retry && !path.startsWith("auth/")) {
    token = "";
    renewing ??= api<Session>("auth/refresh", "POST").finally(
      () => (renewing = null),
    );
    try {
      token = (await renewing).token;
    } catch {
      window.dispatchEvent(new Event("expired"));
      throw Error("Session expired");
    }
    return api(path, method, data, false, receive);
  }
  if (receive && res.ok && res.body) {
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) throw Error("Reply interrupted. Please retry.");
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const event = JSON.parse(line);
          if (event.done === true) return undefined as T;
          if (typeof event.delta !== "string")
            throw Error("Mentor unavailable.");
          receive(event.delta);
        }
      }
    } finally {
      await reader.cancel();
    }
  }
  const raw = await res.text();
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    body = raw;
  }
  if (!res.ok) throw Error(body?.error || "Request failed. Please try again.");
  return body;
}
