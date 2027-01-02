import { standalone } from "./edition";
import { Placement } from "./placement";
import { Privacy } from "./privacy";
import { PublicReport } from "./sharing";
import { Today } from "./today";
import "./styles/coach.css";
import { QuickAccount } from "./quick";
import { Activity, FollowUp } from "./insights";
import { Drives } from "./drives";
import { Recall } from "./recall";
import { Planner } from "./planner";
import { Path } from "./path";
import { Pulse } from "./pulse";
import "./styles/work.css";
import { lazy, Suspense } from "react";
const Test = lazy(() =>
  import("./assessment").then((m) => ({ default: m.Test })),
);
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ClipboardCheck,
  ChartNoAxesCombined,
  Route,
  LibraryBig,
  BrainCircuit,
  MessagesSquare,
  FileText,
  BriefcaseBusiness,
  NotebookPen,
  CodeXml,
  ShieldCheck,
  Settings,
  LogOut,
  Moon,
  Sun,
  Flame,
  CalendarDays,
  Timer,
  Flag,
  BookOpen,
  Mountain,
  CheckCircle2,
  Menu,
  Layers,
} from "lucide-react";
const Trend = lazy(() => import("./trend"));
import { OrbitArt } from "./components/OrbitArt";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Skeleton } from "./components/ui/skeleton";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import {
  api,
  setToken,
  type Profile,
  type Target,
  type History,
  type Entry,
  type Session,
  type Skill,
  type Attempt,
  type Report,
} from "./api";
import { Tools } from "./tools";
import { Admin } from "./admin";
import { Visual } from "./visual";
import "./style.css";
import "./styles/quick.css";
const pages = [
  "Dashboard",
  "Assessment",
  "Progress",
  "Roadmap",
  "Practice",
  "Resources",
  "AI mentor",
  "Interview",
  "Résumé match",
  "Applications",
  "Organizer",
  "Visualizer",
  "Profile",
  "Admin",
];
const icons = [
  LayoutDashboard,
  ClipboardCheck,
  ChartNoAxesCombined,
  Route,
  CodeXml,
  LibraryBig,
  BrainCircuit,
  MessagesSquare,
  FileText,
  BriefcaseBusiness,
  NotebookPen,
  Layers,
  Settings,
  ShieldCheck,
];
import { Landing, Setup, ThemeButton, logo } from "./entry";
import "./styles/entry.css";
import "./styles/summit.css";
import "./styles/drive.css";
import "./styles/finish.css";
function Login({
  login,
  register,
}: {
  login: (s: Session) => void;
  register: boolean;
}) {
  const [newUser, toggle] = useState(register),
    [busy, set] = useState(false);
  return (
    <div className="login">
      <section className="hero">
        <OrbitArt />
        {logo}
        <h1>Your path to the next interview.</h1>
        <p>
          Assess your skills, practise what matters and track the progress you
          make each week.
        </p>
      </section>
      <Card className="auth-card shadow-card">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            set(true);
            try {
              login(
                await api<Session>(
                  "auth/" + (newUser ? "register" : "login"),
                  "POST",
                  Object.fromEntries(new FormData(e.currentTarget)),
                ),
              );
            } finally {
              set(false);
            }
          }}
        >
          <small>STUDENT WORKSPACE</small>
          <h2>{newUser ? "Create account" : "Welcome back"}</h2>
          {newUser && (
            <label>
              Name
              <Input autoComplete="name" required name="name" maxLength={60} />
            </label>
          )}
          <label>
            Email
            <Input autoComplete="email" required type="email" name="email" />
          </label>
          <label>
            Password
            <Input
              required
              autoComplete={newUser ? "new-password" : "current-password"}
              type="password"
              name="password"
              minLength={10}
              placeholder="At least 10 characters"
            />
          </label>
          <Button
            disabled={busy}
            className="w-full h-12 font-semibold text-base"
          >
            {busy ? "Please wait…" : newUser ? "Register" : "Sign in"}
          </Button>
          <Button
            variant="link"
            type="button"
            className="w-full mt-2"
            onClick={() => toggle(!newUser)}
          >
            {newUser ? "Sign in instead" : "Create a student account"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
function App() {
  const [mode, setMode] = useState<"landing" | "login" | "register">("landing");
  function enter(next: typeof mode) {
    setMode(next);
    window.scrollTo(0, 0);
  }

  const [user, setUser] = useState<Profile | null>(null),
    [loading, load] = useState(true),
    [error, warn] = useState(""),
    [light, theme] = useState(localStorage.theme !== "dark");
  function login(s: Session) {
    setToken(s.token);
    setUser(s.profile);
    setMode("landing");
  }
  useEffect(() => {
    const show = (e: PromiseRejectionEvent) => {
      warn(e.reason.message);
      e.preventDefault();
    };
    window.addEventListener("unhandledrejection", show);
    window.addEventListener("expired", () => setUser(null));
    if (standalone) {
      load(false);
      return;
    }
    api<Session>("auth/refresh", "POST")
      .then(login)
      .catch(() => {})
      .finally(() => load(false));
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", !light);
    localStorage.theme = light ? "light" : "dark";
  }, [light]);
  useEffect(() => {
    let t = setTimeout(() => warn(""), 6500);
    return () => clearTimeout(t);
  }, [error]);
  return (
    <>
      {error && (
        <button role="alert" className="toast" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
      {loading ? (
        <div role="status" className="mx-auto max-w-xl space-y-5 p-8">
          <span className="sr-only">Loading workspace</span>
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : user ? (
        <Workspace
          user={user}
          update={setUser}
          toggle={() => theme(!light)}
          light={light}
        />
      ) : mode === "landing" ? (
        <Landing enter={enter} light={light} toggle={() => theme(!light)} />
      ) : (
        <>
          <Button
            className="theme-switch"
            variant="outline"
            size="icon"
            aria-label="Change theme"
            onClick={() => theme(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </Button>
          <Button
            variant="ghost"
            className="home-link"
            onClick={() => enter("landing")}
          >
            Home
          </Button>
          <Login login={login} register={mode === "register"} />
        </>
      )}
    </>
  );
}
function Workspace({
  user,
  update,
  toggle,
  light,
}: {
  user: Profile;
  update: (u: Profile | null) => void;
  toggle: () => void;
  light: boolean;
}) {
  const [page, setPage] = useState(
      user.role === "ADMIN" ? 13 : user.target ? 0 : 12,
    ),
    drawer = useRef<HTMLDialogElement>(null);
  const setup = !user.target && user.role === "STUDENT";
  const [targets, setTargets] = useState<Target[]>([]),
    [skills, setSkills] = useState<Skill[]>([]),
    [ratings, rate] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<History[]>([]),
    [data, setData] = useState<{
      items: Entry[];
      today: string;
      streak: number;
    }>({ items: [], today: "", streak: 0 });
  const [attempt, open] = useState<Attempt | null>(null),
    [choice, choose] = useState(user.target || 1),
    [saved, notice] = useState("");
  const target = targets.find((t) => t.id === user.target),
    active = history.find((h) => h.score === null);
  const reports = history.filter(
    (h) =>
      h.score !== null && h.kind === "Assessment" && h.target === user.target,
  );
  const today = data.items.filter(
    (x) =>
      ["Roadmap", "Task"].includes(x.kind) &&
      !x.done &&
      (!x.due || x.due <= data.today),
  );
  async function sync() {
    setHistory(await api("attempts"));
    setData(await api("entries"));
  }
  useEffect(() => {
    api<Target[]>("targets").then(setTargets);
    api("visit", "POST").catch(() => {});
    api<{ skill: string; rating: number }[]>("ratings").then((rs) =>
      rate(Object.fromEntries(rs.map((r) => [r.skill, r.rating]))),
    );
    sync();
  }, []);
  useEffect(() => {
    api<Skill[]>("targets/" + choice).then(setSkills);
  }, [choice]);
  function go(i: number) {
    setPage(i);
    open(null);
    notice("");
    drawer.current?.close();
    choose(user.target || 1);
    window.scrollTo(0, 0);
  }
  async function start(skill = "", kind = "MCQ") {
    open(
      await api<Attempt>(
        "attempts?kind=" + kind + "&skill=" + encodeURIComponent(skill),
        "POST",
      ),
    );
    window.scrollTo(0, 0);
    await sync();
  }
  async function view(id: number) {
    open(await api("attempts/" + id));
    window.scrollTo(0, 0);
  }
  async function complete(x: Entry) {
    const { id, ...rest } = x;
    await api("entries/" + id, "PUT", { ...rest, done: !x.done });
    await sync();
  }
  const tasks = (items: Entry[]) =>
    items.length ? (
      items.map((x) => (
        <div className="row task" key={x.id}>
          <button aria-label="Toggle completion" onClick={() => complete(x)}>
            <CheckCircle2 color={x.done ? "var(--accent)" : "currentColor"} />
          </button>
          <div className="grow">
            <b className={x.done ? "line-through" : ""}>{x.title}</b>
            <p>{x.body}</p>
            <small>
              {x.due} · {x.kind}
            </small>
          </div>
        </div>
      ))
    ) : (
      <p>Nothing due. Add a task or build a roadmap after an assessment.</p>
    );
  const launch = (
    <button className="primary" onClick={() => (!target ? go(12) : start())}>
      {!target
        ? "Choose target"
        : active
          ? "Resume " + active.kind
          : "Start assessment"}
    </button>
  );
  const latest = reports[0]?.id;
  const [snapshot, setSnapshot] = useState<Attempt>();
  useEffect(() => {
    let current = true;
    if (latest)
      api<Attempt>("attempts/" + latest).then((a) => {
        if (current) setSnapshot(a);
      });
    return () => {
      current = false;
    };
  }, [latest]);
  const report =
    snapshot?.id === latest ? (snapshot?.report ?? undefined) : undefined;
  const challenge = skills.length
    ? skills[
        Math.floor(Date.parse(data.today || "2000-01-01") / 86400000) %
          skills.length
      ]?.skill
    : undefined;
  async function signOut() {
    setToken("");
    await api("auth/logout", "POST");
    update(null);
  }
  if (setup)
    return (
      <div className="entry wizard">
        <header>
          {logo}
          <div className="row">
            <ThemeButton light={light} toggle={toggle} />
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </header>
        <main>
          <QuickAccount />
          <Setup
            user={user}
            targets={targets}
            retry={() => api<Target[]>("targets").then(setTargets)}
            save={async (id, hours) => {
              const u = await api<Profile>("profile", "PUT", {
                name: user.name,
                hours,
                target: id,
              });
              update(u);
              go(1);
              choose(id);
            }}
          />
        </main>
      </div>
    );
  const primary = [0, 4, 2, 6];
  function destination(i: number, compact = false) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        aria-current={i === page ? "page" : undefined}
        className={i === page ? "active" : ""}
        onClick={() => go(i)}
      >
        <Icon />
        {compact
          ? ["Home", "Practice", "Progress", "Mentor"][primary.indexOf(i)]
          : pages[i]}
      </button>
    );
  }
  const links = (
    <>
      {[
        ["Study", [0, 1, 4, 3, 2]],
        ["Coaching", [6, 7, 8]],
        [
          "Workspace",
          [5, 9, 10, 11, 12, ...(user.role === "ADMIN" ? [13] : [])],
        ],
      ].map(([title, indices]) => (
        <div key={String(title)}>
          <small>{String(title).toUpperCase()}</small>
          {(indices as number[]).map((i) => destination(i))}
        </div>
      ))}
      <button onClick={signOut}>
        <LogOut />
        Sign out
      </button>
    </>
  );
  return (
    <div className="shell">
      <aside>
        {logo}
        <nav aria-label="Workspace">{links}</nav>
      </aside>
      <nav className="dock" aria-label="Mobile navigation">
        {primary.map((i) => destination(i, true))}
        <button
          aria-haspopup="dialog"
          className={primary.includes(page) ? "" : "active"}
          onClick={() => drawer.current?.showModal()}
        >
          <Menu />
          More
        </button>
      </nav>
      <dialog ref={drawer} aria-label="All pages" className="drawer">
        <div className="between">
          {logo}
          <Button variant="ghost" onClick={() => drawer.current?.close()}>
            Close
          </Button>
        </div>
        <nav>{links}</nav>
      </dialog>
      <main>
        <header className="row topbar">
          <b>{pages[page]}</b>
          <div className="grow" />
          {user.email === "demo@preppath.test" && (
            <small>DEMO · SAMPLE DATA</small>
          )}
          <ThemeButton light={light} toggle={toggle} />
          <button
            className="account"
            aria-label="Open profile"
            onClick={() => go(12)}
          >
            <span className="avatar">{user.name[0]}</span>
            <span>{user.name}</span>
          </button>
        </header>
        <article>
          {attempt ? (
            <Suspense fallback={<Skeleton className="h-64" />}>
              <Test
                previous={
                  history.find(
                    (h) =>
                      h.kind === "Assessment" &&
                      h.score !== null &&
                      h.id < attempt.id &&
                      h.target ===
                        history.find((x) => x.id === attempt.id)?.target,
                  )?.score
                }
                key={attempt.id}
                a={attempt}
                onChange={async (a) => {
                  open(a);
                  await sync();
                }}
                back={() => {
                  open(null);
                  sync();
                }}
                go={go}
              />
            </Suspense>
          ) : (
            <>
              {page === 0 ? (
                <>
                  <h1>Welcome, {user.name.split(" ")[0]}</h1>
                  <p>
                    {target
                      ? [
                          target.role,
                          target.company,
                          target.band + " / month",
                        ].join("  ·  ")
                      : "Select your target to personalize your workspace."}
                  </p>
                  <QuickAccount />
                  {target && !active && (
                    <Today
                      sync={sync}
                      key={user.id + "-" + target.id}
                      account={user.id}
                      target={target}
                      items={data.items}
                      report={report}
                      complete={complete}
                    />
                  )}
                  <Placement
                    items={data.items}
                    account={user.id}
                    reports={reports}
                    go={go}
                  />
                  <FollowUp items={data.items} open={() => go(9)} />
                  <section className="hero climb">
                    <img className="orbit-art" src="/launch.webp" alt="" />
                    <small>
                      <Flag /> SKILL ASSESSMENT
                    </small>
                    <h2>
                      {active
                        ? "Continue where you left off"
                        : "Your next mock test"}
                    </h2>
                    <p>
                      {active
                        ? "Your saved answers are ready. The timer keeps running."
                        : "See where you stand and build a plan for your next interview."}
                    </p>
                    {!active && (
                      <div className="row">
                        <Timer />
                        {skills.length * 3} min <BookOpen />
                        {skills.length * 3} MCQs
                      </div>
                    )}
                    {launch}
                  </section>
                  <Recall items={data.items} today={data.today} sync={sync} />
                  {target && !active && (
                    <Drives
                      key={user.id + "-" + target.id}
                      account={user.id + "-" + target.id}
                      initial={target.company === "Mass Hiring" ? 1 : 0}
                    />
                  )}
                  <details className="planDrawer">
                    <summary>
                      Personal study planner{" "}
                      <span>Job description & daily sessions</span>
                    </summary>
                    {target && (
                      <Planner
                        key={String(user.target)}
                        account={user.id + "-" + user.target}
                        role={target?.role}
                        report={report}
                        practice={
                          !active
                            ? (name) =>
                                skills.some((s) => s.skill === name)
                                  ? start(name)
                                  : go(4)
                            : undefined
                        }
                      />
                    )}
                  </details>
                  <Pulse
                    history={history}
                    report={report}
                    today={data.today}
                    streak={data.streak}
                    review={() => (latest ? view(latest) : go(1))}
                    practice={start}
                  />
                  <div className="cols">
                    <section className="panel">
                      <div className="between">
                        <h2>Today’s tasks</h2>
                        <button className="link" onClick={() => go(10)}>
                          Organizer
                        </button>
                      </div>
                      {tasks(today.slice(0, 3))}
                    </section>
                    <section className="panel">
                      <h2>Quick practice</h2>
                      {challenge && !active && (
                        <button
                          className="quick active"
                          onClick={() => start(challenge)}
                        >
                          Daily challenge · {challenge}
                        </button>
                      )}
                      {["DSA", "SQL", "OOP"].map((s) => (
                        <button
                          key={s}
                          className="quick"
                          onClick={() => start(s)}
                        >
                          <CodeXml />
                          {s}
                          <span className="grow" />
                          <small>5 MCQs</small>
                        </button>
                      ))}
                      <button className="link" onClick={() => go(4)}>
                        All topics
                      </button>
                    </section>
                  </div>
                </>
              ) : (
                <h1>{pages[page]}</h1>
              )}
              {page === 12 && <Privacy items={data.items} />}
              {page === 12 && (
                <form
                  className="panel"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    let fields = new FormData(e.currentTarget);
                    const u = await api<Profile>("profile", "PUT", {
                      name: fields.get("name"),
                      hours: Number(fields.get("hours")),
                      target: choice,
                    });
                    update(u);
                    go(1);
                    choose(choice);
                  }}
                >
                  <label>
                    Name
                    <input name="name" defaultValue={user.name} required />
                  </label>
                  {(["role", "company", "band"] as const).map((k) => (
                    <label key={k}>
                      {k === "role"
                        ? "Target role"
                        : k === "company"
                          ? "Company type"
                          : "Monthly salary"}
                      <select
                        value={targets.find((t) => t.id === choice)?.[k] || ""}
                        onChange={(e) => {
                          const match = {
                            ...targets.find((t) => t.id === choice),
                            [k]: e.target.value,
                          };
                          choose(
                            targets.find(
                              (t) =>
                                t.role === match.role &&
                                t.company === match.company &&
                                t.band === match.band,
                            )!.id,
                          );
                        }}
                      >
                        {Array.from(new Set(targets.map((t) => t[k]))).map(
                          (o) => (
                            <option key={o}>{o}</option>
                          ),
                        )}
                      </select>
                    </label>
                  ))}
                  <label>
                    Hours per week
                    <input
                      name="hours"
                      type="number"
                      min="1"
                      max="100"
                      required
                      defaultValue={user.hours}
                    />
                  </label>
                  <button className="primary">Save and view skills</button>
                </form>
              )}
              {page === 1 && (
                <>
                  <p>
                    {target?.role} · {target?.company} · {target?.band}. These
                    requirements are estimates. Rate your confidence from 1 to
                    5.
                  </p>
                  <div className="panel scroll">
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Skill",
                            "Weight",
                            "Level",
                            "Target",
                            "Hours",
                            "Prerequisites",
                            "Self-rating",
                          ].map((k) => (
                            <th key={k}>{k}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {skills.map((s) => (
                          <tr key={s.skill}>
                            <td>
                              {s.skill}
                              {s.mandatory ? " *" : ""}
                            </td>
                            <td>{s.weight}%</td>
                            <td>{s.difficulty}</td>
                            <td>{s.required}%</td>
                            <td>{s.hours}</td>
                            <td>{s.prerequisites || "—"}</td>
                            <td>
                              <select
                                aria-label={s.skill}
                                value={ratings[s.skill] || ""}
                                onChange={(e) =>
                                  rate({
                                    ...ratings,
                                    [s.skill]: +e.target.value,
                                  })
                                }
                              >
                                <option disabled value="">
                                  —
                                </option>
                                {[1, 2, 3, 4, 5].map((x) => (
                                  <option key={x}>{x}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p>
                    * Mandatory · {skills.length * 3} questions, one per
                    difficulty per skill. Self-ratings do not affect marks.
                  </p>
                  <div className="row">
                    <button
                      onClick={async () => {
                        await api("ratings", "PUT", ratings);
                        notice("Ratings saved");
                      }}
                    >
                      Save ratings
                    </button>
                    {launch}
                    {!active && (
                      <button
                        title="Requires Judge0"
                        onClick={() => start("", "MIXED")}
                      >
                        Mixed test · includes Judge0
                      </button>
                    )}
                    {saved}
                  </div>
                </>
              )}
              {page === 2 && (
                <>
                  <div className="panel">
                    <h2>Readiness over time</h2>
                    {reports.length ? (
                      <Suspense fallback={<Skeleton className="h-56" />}>
                        <Trend reports={reports} />
                      </Suspense>
                    ) : (
                      <p>
                        Complete an assessment for this target to see your
                        trend.
                      </p>
                    )}
                  </div>
                  <Activity history={history} view={view} />
                  <h2>Attempt history</h2>
                  {history.map((h) => (
                    <button
                      key={h.id}
                      className="quick"
                      onClick={() => view(h.id)}
                    >
                      {h.kind} · #{h.id}
                      <span className="grow" />
                      {new Date(h.created).toLocaleDateString()} ·{" "}
                      {h.score === null ? "Resume" : Math.round(h.score) + "%"}
                    </button>
                  ))}
                </>
              )}
              {page === 3 && (
                <>
                  <p>
                    Plan based on the latest assessment and {user.hours} hours
                    per week. Regenerating replaces unfinished roadmap tasks.
                  </p>
                  <button
                    disabled={!reports.length}
                    className="primary"
                    onClick={async () => {
                      await api("roadmap", "POST");
                      await sync();
                    }}
                  >
                    Generate roadmap
                  </button>
                  <section className="panel">
                    {tasks(data.items.filter((e) => e.kind === "Roadmap"))}
                  </section>
                  <Path skills={skills} report={report} start={start} />
                </>
              )}
              {page === 4 && (
                <>
                  <p>
                    One active attempt at a time. Finish an existing attempt to
                    start a new one.
                  </p>
                  <div className="row">
                    <button
                      className="primary"
                      onClick={() => start("DSA", "CODE")}
                    >
                      Java / Python lab
                    </button>
                    <button
                      className="primary"
                      onClick={() => start("SQL", "SQL")}
                    >
                      SQL lab
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    {skills.map((s) => (
                      <section className="panel" key={s.skill}>
                        <small>
                          {s.difficulty} · {s.hours} study hours
                        </small>
                        <h3>{s.skill}</h3>
                        <div className="row">
                          <button onClick={() => start(s.skill)}>5 MCQs</button>
                          <button onClick={() => start(s.skill, "SHORT")}>
                            Short answer
                          </button>
                        </div>
                      </section>
                    ))}
                  </div>
                </>
              )}
              {page >= 5 && page <= 10 && (
                <Tools
                  key={page}
                  page={page}
                  entries={data.items}
                  sync={sync}
                  complete={complete}
                  skills={skills}
                />
              )}
              {page === 11 && <Visual />}
              {page === 13 && user.role === "ADMIN" && (
                <Admin targets={targets} />
              )}
            </>
          )}
        </article>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  !standalone && location.hash.startsWith("#report=") ? (
    <PublicReport />
  ) : (
    <App />
  ),
);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
