import hljs from "highlight.js/lib/core";
import java from "highlight.js/lib/languages/java";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import js from "highlight.js/lib/languages/javascript";
for (const [name, language] of Object.entries({
  java,
  python,
  sql,
  javascript: js,
}))
  hljs.registerLanguage(name, language);
export default function Message({ line }: { line: string }) {
  return (
    <div className="bubble">
      {line.split("```").map((part, i) => {
        if (i % 2 === 0) return part;
        const [tag, ...rows] = part.split("\n");
        const language = tag.trim().toLowerCase();
        const result = hljs.getLanguage(language)
          ? hljs.highlight(rows.join("\n"), { language })
          : hljs.highlightAuto(part);
        return (
          <pre key={i}>
            <code dangerouslySetInnerHTML={{ __html: result.value }} />
          </pre>
        );
      })}
    </div>
  );
}
