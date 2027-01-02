import type { ReactNode } from "react";
import Image from "next/image";
import {
  ArrowDownRight,
  CodeXml,
  Database,
  Brain,
  Presentation,
  GraduationCap,
  Mail,
  Download,
} from "lucide-react";
import d from "../data/portfolio.json";
import { Deck, Ongoing } from "../components/Deck";
import { Network, Modal, Filter, Ring, Lesson } from "../components/Islands";
import { Contact } from "../components/Widgets";
import Proof from "../components/Proof";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "",
  pdf = base + "/resume.pdf";
const { ui, training: t, contact: c } = d;
const known = (s?: string) => !!s && !s.includes("TODO:");
const ids = d.ids;
const projects = d.projects.filter((p) =>
  p.id === "data"
    ? [p.dataset, p.cleaning, p.eda, p.model, p.metricsText, p.notebook].every(
        known,
      )
    : [
        p.problem,
        p.approach,
        p.result,
        ...p.stack,
        ...(p.id === "api" ? [p.github, p.demo] : []),
      ].every(known),
);
function Slide({ i, children }: { i: number; children: ReactNode }) {
  return (
    <section
      id={ids[i]}
      aria-label={d.sections[i]}
      tabIndex={-1}
      className="slide"
      key={ids[i]}
      data-side={i ? "right" : "center"}
      inert={i !== 0}
    >
      <div className="wrap pane">
        {i > 0 && (
          <h2>
            {d.sections[i]}
            <span>.</span>
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}
function Chips({ items }: { items: string[] }) {
  return (
    <div className="row">
      {items.filter(known).map((x) => (
        <small key={x}>{x}</small>
      ))}
    </div>
  );
}
export default function Home() {
  return (
    <Deck ids={ids} brand={d.brand} names={d.sections}>
      <Slide i={0}>
        <div className="hero">
          <div className="intro">
            <p className="badge">
              <i />
              {[d.availability, d.location].filter(known).join(" · ")}
            </p>
            <h1>
              {d.name.split(" ")[0]} <br />
              {d.name.split(" ").slice(1, -1).join(" ")}{" "}
              <em>{d.name.split(" ").at(-1)}</em>
              <span>.</span>
            </h1>
            <p className="headline">{d.headline}</p>
            <strong>{d.focus}</strong>
            <p>{d.summary}</p>
            <div className="row actions">
              <a className="primary" href="#projects">
                {ui.projects}
                <ArrowDownRight />
              </a>
              <a className="btn" download href={pdf}>
                <Download />
                {ui.resume}
              </a>
              <Modal label={ui.preview}>
                <iframe title="Résumé" src={pdf} />
                <a download href={pdf}>
                  {ui.resume}
                </a>
              </Modal>
            </div>
            <div className="row socials">
              <a href={c.LinkedIn}>LinkedIn ↗</a>
              <a href={c.GitHub}>GitHub ↗</a>
              <a href={c.YouTube}>Think with Sumeet ↗</a>
              <a className="btn" href={"mailto:" + c.email} aria-label="Email Sumeet" title="Email Sumeet"><Mail aria-hidden="true" /></a>
            </div>
          </div>
          <div className="portrait">
            <Network label={ui.network} />
            <Image
              width={721}
              height={721}
              src={base + d.profile}
              alt={d.name}
              priority
              fetchPriority="high"
            />
          </div>
        </div>
      </Slide>
      <Slide i={1}>
        <div className="split">
          <article className="card bio">
            <GraduationCap />
            <h3>{d.education}</h3>
            <strong>{d.school}</strong>
            <div className="academic">
              {d.academics.map((a) => (
                <div key={a.label}>
                  <strong>{a.value}</strong>
                  <span>{a.label}</span>
                </div>
              ))}
            </div>
            <p>{d.about}</p>
            <p>I’m the sole developer behind each of my portfolio projects. I make the design decisions and take responsibility for the final code. I use AI tools and technical documentation to compare approaches, implement features, debug issues and improve performance.</p>
            <a className="mint" href="#experience">
              {d.sections[4]} ↗
            </a>
          </article>
          <div className="grid roles" aria-label={ui.title}>
            {d.roles.map((role, i) => {
              const Icon = [CodeXml, Database, Brain, Presentation][i];
              return (
                <article className="card" key={role}>
                  <Icon />
                  <h3>{role}</h3>
                  <p>{d.roleText[i]}</p>
                </article>
              );
            })}
          </div>
        </div>
      </Slide>
      <Slide i={2}>
        <Filter
          buttons={[...new Set(projects.flatMap((p) => p.tags))]}
          empty={ui.empty}
          tags={projects.map((p) => [...new Set([...p.tags, ...p.stack])])}
        >
          {projects.map((p, index) => {
            const src = p.image && known(p.image) ? p.image : p.sampleImage;
            return (
              <article className="card project" key={p.id}>
                {src && (
                  <a href={base + src} target="_blank" rel="noreferrer">
                    <Image
                      style={p.mobileImage ? { objectFit: "cover", objectPosition: "top" } : undefined}
                      width={920}
                      height={490}
                      src={base + src}
                      alt={
                        p.title +
                        (src === p.sampleImage
                          ? " sample interface"
                          : " screenshot")
                      }
                      loading="lazy"
                    />
                  </a>
                )}
                <h3>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {p.title}
                </h3>
                <dl>
                  {Object.entries({
                    Problem: p.problem,
                    Approach: p.approach,
                    Result: p.result,
                    Dataset: p.dataset,
                    Cleaning: p.cleaning,
                    EDA: p.eda,
                    Model: p.model,
                    Metrics: p.metricsText,
                    ...p.metrics,
                  }).map(([key, value]) =>
                    known(value) ? (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                <Chips items={p.stack} />
                {known(p.video) &&
                  p.video &&
                  (p.video.endsWith(".gif") ? (
                    <Image
                      width={600}
                      height={320}
                      src={p.video}
                      alt={p.title}
                    />
                  ) : (
                    <video
                      controls
                      preload="none"
                      src={p.video}
                      aria-label={p.title}
                    />
                  ))}
                <div className="row links">
                  {p.id === "tasks" && (
                    <Modal label={ui.sample}>
                      {d.taskSample.map((x) => (
                        <label key={x}>
                          <input type="checkbox" />
                          {x}
                        </label>
                      ))}
                    </Modal>
                  )}
                  {known(p.github) && <a href={p.github}>GitHub ↗</a>}
                  {known(p.demo) && <a href={p.demo}>{p.action} ↗</a>}
                  {p.mobileImage && (
                    <a href={base + p.mobileImage} target="_blank" rel="noreferrer">
                      Mobile screenshot ↗
                    </a>
                  )}
                  {known(p.notebook) && <a href={p.notebook}>Notebook ↗</a>}
                </div>
              </article>
            );
          })}
        </Filter>
      </Slide>
      <Slide i={3}>
        <div className="skills">
          <Ring
            items={Array.from(new Set(projects.flatMap((p) => p.stack))).filter(
              (x) => d.ring.includes(x),
            )}
            label={ui.filter}
          />
          <div className="grid groups">
            {Object.entries(d.skills).map(([name, list]) => (
              <article className="card" key={name}>
                <h3>{name}</h3>
                <p>{list.join(" · ")}</p>
                {name === "Django" && <em>{d.djangoNote}</em>}
              </article>
            ))}
            <article className="card">
              <h3>{d.additional.title}</h3>
              <p>{d.additional.note}</p>
            </article>
          </div>
        </div>
      </Slide>
      <Slide i={4}>
        <div className="timeline">
          {d.experience.map((x) => (
            <article className="card job" key={x.role}>
              <div>
                <time>{x.dates}</time>
                {x.end && x.start && (
                  <Ongoing label={ui.available} start={x.start} end={x.end} />
                )}
              </div>
              <div>
                <h3>{x.role}</h3>
                {known(x.company) && <strong>{x.company}</strong>}
              </div>
              <div>
                <ul>
                  {x.bullets.filter(known).map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                {x.proof && <a href="#publications">Certificate ↗</a>}
              </div>
            </article>
          ))}
        </div>
      </Slide>
      <Slide i={5}>
        <div className="grid two">
          <div className="stack">
            <article className="card">
              <h3>{ui.syllabus}</h3>
              <Chips items={t.topics} />
              <ol>
                {t.syllabus.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </article>
            <article className="card">
              <h3>{ui.assistant}</h3>
              <p>{t.support}</p>
            </article>
            {[t.workshops, t.testimonials].filter(known).map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
          <article className="card lab">
            <strong className="mint">{ui.lesson}</strong>
            <Lesson label={t.lesson}>
              <p>{t.intro}</p>
            </Lesson>
          </article>
        </div>
      </Slide>
      <Slide i={6}>
        <div className="grid two papers" aria-label={ui.publications}>
          {d.achievements.map((a) => (
            <article className="card" key={a}>
              {a}
            </article>
          ))}
        </div>
        <h3>{ui.certificates}</h3>
        <Proof />
      </Slide>
      <Slide i={7}>
        <Contact c={c} line={d.call} title={ui.contact} />
        <p className="updated">Updated {d.updated}</p>
      </Slide>
    </Deck>
  );
}
