import { useState } from "react";
const criteria = [
  "Class 10 %",
  "Class 12 / diploma %",
  "Degree %",
  "Active backlogs",
  "Graduation year",
];
export function eligibility(mine: string[], required: string[]) {
  return criteria.map((_, i) =>
    !required[i]
      ? "Unspecified"
      : !mine[i]
        ? "Missing"
        : (
              i === 4
                ? +mine[i] === +required[i]
                : i === 3
                  ? +mine[i] <= +required[i]
                  : +mine[i] >= +required[i]
            )
          ? "Meets"
          : "Gap",
  );
}
export function Eligibility() {
  const [result, set] = useState<string[]>([]);
  return (
    <form
      onChange={() => set([])}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const read = (prefix: string) =>
          criteria.map((_, i) => String(data.get(prefix + i) || ""));
        set(eligibility(read("mine"), read("rule")));
      }}
    >
      <p>
        Copy cut-offs from the job notice. Leave unknown fields blank. Use your
        university’s official percentage conversion.
      </p>
      {criteria.map((name, i) => (
        <fieldset key={name}>
          <legend>
            {name} {result[i] && <b> · {result[i]}</b>}
          </legend>
          <div className="pair">
            {["mine", "rule"].map((key, j) => (
              <label key={key}>
                {j
                  ? ["Minimum", "Minimum", "Minimum", "Maximum", "Exact year"][
                      i
                    ]
                  : "Your value"}
                <input
                  aria-label={name + " " + key}
                  type="number"
                  name={key + i}
                  min={i === 4 ? 1900 : 0}
                  max={i === 4 ? 2100 : 100}
                  step={i < 3 ? 0.01 : 1}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button className="primary">Check eligibility</button>
      {!!result.length && (
        <p role="status">
          {result.includes("Gap")
            ? "Review the gaps before applying."
            : result.includes("Missing") || !result.includes("Meets")
              ? "More information needed."
              : "You meet the entered criteria."}{" "}
          Confirm all remaining rules with the recruiter.
        </p>
      )}
    </form>
  );
}
const fields = [
  "Annual CTC",
  "Monthly take-home",
  "Monthly living costs",
  "Relocation cost",
  "Bond months",
  "Early exit fee",
];
export function balance(v: number[]) {
  return (v[1] - v[2]) * 12 - v[3];
}
const money = (v: number) =>
  v.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
export function Offers() {
  const [results, set] = useState<number[][]>([]);
  return (
    <form
      onChange={() => set([])}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        set(["A", "B"].map((k) => fields.map((_, i) => Number(f.get(k + i)))));
      }}
    >
      <p>
        Enter ₹ amounts from two offers. Use expected in-hand pay after
        deductions. Enter zero for costs that don’t apply.
      </p>
      {fields.map((label, i) => (
        <fieldset key={label}>
          <legend>{label}</legend>
          <div className="pair">
            {["A", "B"].map((k) => (
              <label key={k}>
                Offer {k}
                <input
                  required
                  aria-label={label + " " + k}
                  type="number"
                  name={k + i}
                  min={0}
                  max={i === 4 ? 600 : 1000000000}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button className="primary">Compare offers</button>
      {!!results.length && (
        <section aria-live="polite">
          <h3>First-year cash left</h3>
          {results.map((v, i) => (
            <div key={i}>
              <b>
                Offer {i ? "B" : "A"} · {money(balance(v))}
              </b>
              <p>
                CTC {money(v[0])} · {v[4]} months bonded · potential exit cost{" "}
                {money(v[5])}
              </p>
            </div>
          ))}
          <p>
            {balance(results[0]) === balance(results[1])
              ? "Same first-year balance."
              : "Offer " +
                (balance(results[0]) > balance(results[1]) ? "A" : "B") +
                " leaves " +
                money(Math.abs(balance(results[0]) - balance(results[1]))) +
                " more."}{" "}
            Assumes 12 months of take-home minus living and relocation costs.
            Conditional fees excluded. Check the bond terms and role quality
            before deciding.
          </p>
        </section>
      )}
    </form>
  );
}
