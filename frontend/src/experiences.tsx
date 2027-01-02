import { useState, useEffect } from "react";
import { api } from "./api";
import { roles, day } from "./plan";
type Post = {
  id: number;
  role: string;
  company: string;
  interview_date: string;
  advice: string;
};
export function Experiences({ admin = false }: { admin?: boolean }) {
  const [posts, set] = useState<Post[]>([]),
    [msg, say] = useState("");
  const path = (admin ? "admin/" : "") + "experiences";
  function load() {
    api<Post[]>(path).then(set);
  }
  useEffect(load, []);
  async function moderate(id: number, approve: boolean) {
    if (
      approve &&
      !confirm(
        "I checked this post for private information and confidential test material. Publish it?",
      )
    )
      return;
    await api(path + "/" + id + "?approve=" + approve, "PUT");
    load();
  }
  return (
    <section className="panel coach">
      <h2>
        {admin ? "Review interview experiences" : "Interview experiences"}
      </h2>
      <p>
        {admin
          ? "Reject personal information, exact test content and unsupported claims."
          : "Student accounts reviewed before publication. Hiring formats may change."}
      </p>
      {!admin && (
        <details>
          <summary>Share an experience</summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const data = Object.fromEntries(new FormData(f));
              await api(path, "POST", { ...data, safe: true });
              say("Submitted for moderation.");
              f.reset();
            }}
          >
            <label>
              Interview role
              <select name="role">
                {[...roles, "IT support"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Company type
              <select name="company">
                {["Mass hiring", "Service-based", "Startup"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Interview date
              <input name="date" type="date" required max={day()} />
            </label>
            <label>
              What helped you prepare?
              <textarea
                required
                name="advice"
                minLength={30}
                maxLength={800}
                placeholder="Describe the process and advice, without names, links or test questions."
              />
            </label>
            <label className="opt">
              <input type="checkbox" required />I confirm this is my experience,
              contains no private or confidential test content and may be
              published anonymously.
            </label>
            <button className="primary">Submit for review</button>
            <p role="status">{msg}</p>
          </form>
        </details>
      )}
      {!posts.length && (
        <p>{admin ? "No pending posts." : "No approved experiences yet."}</p>
      )}
      {posts.map((x) => (
        <details key={x.id}>
          <summary>
            {x.role} · {x.company} · {x.interview_date}
          </summary>
          <p>{x.advice}</p>
          {admin && (
            <div className="row">
              <button onClick={() => moderate(x.id, false)}>Reject</button>
              <button onClick={() => moderate(x.id, true)}>Approve</button>
            </div>
          )}
        </details>
      ))}
    </section>
  );
}
