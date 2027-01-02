import { Github, Linkedin, BriefcaseBusiness, Mail } from "lucide-react";
import { PracticeHub } from "./PracticeHub";
import { standalone } from "./edition";
import { Placement } from "./placement";
import { Quick } from "./quick";
import { Drives } from "./drives";
import { Planner } from "./planner";
import { ArrowRight, Compass, Play, CalendarDays } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import {
  Mountain,
  ClipboardCheck,
  Route,
  CodeXml,
  Database,
  Check,
  Braces,
  BookOpen,
  Monitor,
  Layers,
  Coffee,
  Terminal,
  Sun,
  Moon,
  Flame,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { Skeleton } from "./components/ui/skeleton";
import { type Target, type Profile } from "./api";
export const logo = (
  <div className="brand">
    <span className="brandMark">
      <CodeXml aria-hidden />
    </span>
    PrepPath
  </div>
);
export function ThemeButton({
  light,
  toggle,
}: {
  light: boolean;
  toggle: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Change theme"
      onClick={toggle}
    >
      {light ? <Moon /> : <Sun />}
    </Button>
  );
}
function Preview() {
  const [view, show] = useState(0),
    [answer, choose] = useState("");
  return (
    <section className="sample" aria-labelledby="sample-title">
      <h2 id="sample-title" className="sr-only">
        Interactive sample
      </h2>
      <div className="between">
        <small>INTERACTIVE SAMPLE</small>
        <span className="demo-streak">
          <Flame /> 4-day streak
        </span>
      </div>
      <div className="demo-tabs" role="group" aria-label="Sample views">
        {["Overview", "Practice", "Review"].map((v, i) => (
          <button key={v} aria-pressed={view === i} onClick={() => show(i)}>
            {v}
          </button>
        ))}
      </div>
      <div className="sample-body">
        {view === 0 ? (
          <>
            <div className="sample-score">
              <div className="gauge">
                <svg aria-hidden viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="#776de4"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="white"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="188 277"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                68%
              </div>
              <div>
                <small>READINESS</small>
                <h3>Nearly ready</h3>
                <div>Java Developer</div>
              </div>
            </div>
            <h3>Today’s plan</h3>
            <div className="demo-line">
              <Braces />
              Trace binary search
              <Check />
            </div>
            <button className="demo-line" onClick={() => show(1)}>
              <Database />
              Practise SQL joins<b>Try</b>
            </button>
            <button className="demo-line" onClick={() => show(2)}>
              <BookOpen />
              Review skill gaps<b>View</b>
            </button>
          </>
        ) : view === 1 ? (
          <>
            <small>SQL · SAMPLE QUESTION</small>
            <h3>
              Which join keeps every row from the left table, even without a
              match?
            </h3>
            {["INNER JOIN", "LEFT JOIN", "CROSS JOIN"].map((s) => (
              <button
                key={s}
                className="demo-line"
                aria-pressed={answer === s}
                onClick={() => choose(s)}
              >
                {s}
              </button>
            ))}
            <p aria-live="polite">
              {!answer
                ? "Choose an answer to see the explanation."
                : answer === "LEFT JOIN"
                  ? "Correct. Unmatched rows get NULL values in the right table’s columns."
                  : "Try again. Look for a join that preserves unmatched left rows."}
            </p>
          </>
        ) : (
          <>
            <small>PRIORITY SKILLS</small>
            <h3>Start with SQL joins</h3>
            <p>
              SQL is 18 points below the sample target. Java is 14 points below.
            </p>
            {["SQL", "Java"].map((s, i) => (
              <div key={s}>
                <div className="between">
                  {s}
                  <span>
                    {[52, 61][i]}% of 100 · Goal {[70, 75][i]}%
                  </span>
                </div>
                <progress max="100" value={[52, 61][i]} aria-label={s} />
              </div>
            ))}
            <Button variant="link" onClick={() => show(1)}>
              Try a SQL question
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
export function Landing({
  light,
  toggle,
  enter,
}: {
  light: boolean;
  toggle: () => void;
  enter: (mode: "login" | "register") => void;
}) {
  return (
    <div id="home" className="entry summit">
      <a className="skipPrep" href="#tracks">
        Skip to practice
      </a>
      <header>
        {logo}
        <nav>
          <a href="#practice">Practice studio</a>
          <a href="#tracks">Hiring tracks</a>
          <a href="#planner">Study planner</a>
          <a href="#sample">Practice demo</a>
        </nav>
        <div className="row">
          <ThemeButton light={light} toggle={toggle} />
          {standalone && (
            <a href="#practice" className="studioJump">
              Practice ↓
            </a>
          )}
          {standalone ? (
            <a className="downloadApp" download href="/PrepPath.zip">
              Get source ↓
            </a>
          ) : (
            <>
              {" "}
              <Button variant="ghost" onClick={() => enter("login")}>
                Sign in
              </Button>
              <Button
                className="join"
                aria-label="Create a student account"
                onClick={() => enter("register")}
              >
                Get started <ArrowRight />
              </Button>
            </>
          )}
        </div>
      </header>
      <main>
        <section className="launch">
          <div>
            <small>
              <span /> PLACEMENT PREP FOR FRESHERS
            </small>
            <h1>
              What should you
              <br />
              <em>study today?</em>
            </h1>
            <p>
              Answer 10 questions to see your rough readiness and up to three
              skills to work on. No sign-up needed.
            </p>
            <div className="launchButtons">
              <Quick enter={enter} />
              <a href="#planner">Plan my week</a>
            </div>
          </div>
          <img
            src="/launch.webp"
            width="1280"
            height="853"
            fetchPriority="high"
            alt="Laptop with code, a trophy and a rising chart"
          />
        </section>
        <nav className="timeNav" aria-label="Choose by study time">
          <a href="#tracks">
            <CodeXml />
            <span>
              <b>3 min</b>Try a hiring round
            </span>
            <ArrowRight />
          </a>
          <a href="#sample">
            <Database />
            <span>
              <b>1 min</b>Practise SQL
            </span>
            <ArrowRight />
          </a>
          <a href="#planner">
            <CalendarDays />
            <span>
              <b>15–60 min</b>Build a study plan
            </span>
            <ArrowRight />
          </a>
        </nav>
        <PracticeHub />
        <Drives />
        {standalone && (
          <Placement items={[]} account={0} reports={[]} go={() => {}} />
        )}
        <Planner />
        <section className="tryout" id="sample">
          <div>
            <small>HANDS-ON PRACTICE</small>
            <h2>
              Try a question.
              <br />
              See what to work on.
            </h2>
            <p>
              Choose Practice for a SQL question, then check Review to see how a
              skill gap shapes the next session.
            </p>
            {standalone ? (
              <a href="/classic/">Open the original practice dashboard →</a>
            ) : (
              <Button onClick={() => enter("register")}>
                Start preparing <ArrowRight />
              </Button>
            )}
          </div>
          <Preview />
        </section>
        {standalone ? (
          <section className="publicNote">
            <h2>Keep practising on your device</h2>
            <p>
              This browser edition saves your study plan and round history on
              this device. Quick Check results last for this tab. For accounts,
              reports, peer rooms and synced progress, download the full Spring
              Boot project and follow the README.
            </p>
            <a href="/PrepPath.zip" download>
              Download the full project ↓
            </a>
          </section>
        ) : (
          <section className="how" id="guide">
            <h2>How it works</h2>
            <div>
              {[ClipboardCheck, Route, CodeXml].map((Icon, i) => (
                <div className="explain" key={i}>
                  <Icon />
                  <div>
                    <h3>
                      {
                        [
                          "Set your target",
                          "Check your readiness",
                          "Practise and retest",
                        ][i]
                      }
                    </h3>
                    <p>
                      {
                        [
                          "Choose your role, company type and monthly salary range.",
                          "Take a timed assessment and compare your skills with target scores.",
                          "Follow your roadmap, review mistakes and track changes over time.",
                        ][i]
                      }
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="prepFooter">
        {logo}
        <a href="#home">Back to top ↑</a>
        <div className="legal">
          <div>
            <a href="#practice">Practice studio</a>
            {(
              [
                [
                  "Portfolio",
                  "https://sumeet-kumar-monti.vercel.app/",
                  BriefcaseBusiness,
                ],
                [
                  "LinkedIn",
                  "https://www.linkedin.com/in/sumeetkumarmonti932003/",
                  Linkedin,
                ],
                ["GitHub", "https://github.com/SUMEETKUMARMONTI", Github],
                ["Contact", "mailto:sumeetkrm07@gmail.com", Mail],
              ] as const
            ).map(([label, url, Icon]) => (
              <a
                key={label}
                className="profileIcon"
                aria-label={label}
                title={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon size={19} />
              </a>
            ))}
          </div>
          <p>
            Practice studio progress is stored in this browser. Hiring
            simulations are estimates. Scores do not guarantee placement.
          </p>
          <strong>
            © {new Date().getFullYear()} Sumeet Kumar Monti. All rights
            reserved.
          </strong>
        </div>
      </footer>
    </div>
  );
}
export function Setup({
  targets,
  user,
  save,
  retry,
}: {
  targets: Target[];
  user: Profile;
  save: (target: number, hours: number) => Promise<void>;
  retry: () => void;
}) {
  const [step, move] = useState(0),
    [role, setRole] = useState(""),
    [company, setCompany] = useState(""),
    [band, setBand] = useState(""),
    [hours, setHours] = useState(String(user.hours)),
    [busy, lock] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const roles = [...new Set(targets.map((t) => t.role))];
  const companies = [
    ...new Set(targets.filter((t) => t.role === role).map((t) => t.company)),
  ];
  const bands = [
    ...new Set(
      targets
        .filter((t) => t.role === role && t.company === company)
        .map((t) => t.band),
    ),
  ];
  const target = targets.find(
    (t) => t.role === role && t.company === company && t.band === band,
  );
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  const values = [roles, companies, bands][step];
  return (
    <Card className="setup shadow-card">
      <div className="between">
        <small>YOUR PREPARATION PLAN</small>
        <span>Step {step + 1} of 3</span>
      </div>
      <progress max={3} value={step + 1} aria-label="Setup progress" />
      <h1 ref={heading} tabIndex={-1}>
        {
          [
            "Which role are you targeting?",
            "Where do you want to work?",
            "What fits your schedule?",
          ][step]
        }
      </h1>
      <p>
        {
          [
            "Pick one role to personalize your skills checklist. You can change it later.",
            "Choose a hiring category for your " + role + " preparation.",
            role + " · " + company,
          ][step]
        }
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (step < 2) {
            move(step + 1);
            return;
          }
          if (target) {
            lock(true);
            try {
              await save(target.id, Number(hours));
            } finally {
              lock(false);
            }
          }
        }}
      >
        <fieldset key={step}>
          <legend>
            {["Target role", "Company type", "Monthly salary"][step]}
          </legend>
          {!values.length ? (
            <>
              <Skeleton className="h-14" />
              <Button variant="link" type="button" onClick={retry}>
                Reload options
              </Button>
            </>
          ) : (
            values.map((v) => {
              const Icon =
                step === 0
                  ? {
                      SDE: Monitor,
                      "Full Stack Developer": Layers,
                      "Java Developer": Coffee,
                      "Python Developer": Terminal,
                    }[v] || CodeXml
                  : null;
              return (
                <label key={v} className="pick">
                  {Icon && <Icon />}
                  {v}
                  <input
                    required
                    type="radio"
                    name="pick"
                    value={v}
                    checked={[role, company, band][step] === v}
                    onChange={() => {
                      if (!step) {
                        setRole(v);
                        setCompany("");
                        setBand("");
                      } else if (step === 1) {
                        setCompany(v);
                        setBand("");
                      } else setBand(v);
                    }}
                  />
                </label>
              );
            })
          )}
        </fieldset>
        {step === 2 && (
          <label>
            Hours per week
            <input
              required
              type="number"
              min={1}
              max={100}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </label>
        )}
        <div className="between">
          {step > 0 && (
            <Button
              disabled={busy}
              type="button"
              variant="ghost"
              onClick={() => move(step - 1)}
            >
              Back
            </Button>
          )}
          <Button
            disabled={busy || ![role, company, band][step]}
            className="ml-auto"
          >
            {step === 2 ? "Save and view skills" : "Continue"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
