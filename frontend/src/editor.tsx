import Editor, { loader } from "@monaco-editor/react";
import { useState } from "react";
loader.config({ paths: { vs: "/vs" } });
export default function CodePad({
  language,
  value,
  change,
}: {
  language: string;
  value: string;
  change: (s: string) => void;
}) {
  const [plain, toggle] = useState(false);
  return (
    <>
      <button onClick={() => toggle(!plain)}>
        {plain ? "Use Monaco" : "Use plain text"}
      </button>
      {plain ? (
        <textarea
          rows={14}
          aria-label="Code"
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <Editor
          height="380px"
          theme={
            document.documentElement.classList.contains("dark")
              ? "vs-dark"
              : "vs"
          }
          language={language.toLowerCase()}
          value={value}
          onChange={(s) => change(s ?? "")}
          options={{
            minimap: { enabled: false },
            wordWrap: "on",
            fontSize: 14,
            automaticLayout: true,
            tabSize: 4,
            scrollBeyondLastLine: false,
          }}
        />
      )}
    </>
  );
}
