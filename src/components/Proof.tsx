import d from "../data/portfolio.json";
import Image from "next/image";
import { Award, Download } from "lucide-react";
export default function Proof() {
  return (
    <div className="grid proofs">
      {d.proof.map((p) => {
        const file =
          (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/certificates/" + p.id;
        const href = file + (p.id === "ai-python" ? ".webp" : ".pdf");
        return (
          <article className="card proof" key={p.id}>
            {p.id === "blockchain" ? (
              <Award />
            ) : (
              <a href={href} target="_blank" rel="noreferrer">
                <Image
                  src={file + ".webp"}
                  width={90}
                  height={68}
                  loading="lazy"
                  alt={"View " + p.title}
                />
              </a>
            )}
            <div>
              <h3>{p.title}</h3>
              <p>
                {p.issuer} · {p.date}
                {p.id === "blockchain" && " · " + p.kind}
              </p>
              {p.id === "django" && <em>{d.djangoNote}</em>}
              <div className="row">
                {p.url.startsWith("https://") && (
                  <a
                    className="mint"
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Verified ↗
                  </a>
                )}
                {p.id !== "blockchain" && (
                  <a href={href} download aria-label={"Download " + p.title}>
                    <Download /> {p.id === "ai-python" ? "Image" : "PDF"}
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
