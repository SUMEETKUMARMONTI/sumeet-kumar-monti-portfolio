import React from "react";
import { createRoot } from "react-dom/client";
import { StudyHelp } from "../src/StudyHelp";
import { Coaching } from "../src/tools";
import "../src/style.css";
createRoot(document.getElementById("root")!).render(
  <>
    <StudyHelp
      attempt={7}
      submitted
      item={{
        id: 9,
        kind: "CODE",
        skill: "Java",
        correct: false,
        answer: "Saved answer",
        explanation: "Saved explanation",
        prompt: "Problem",
        choices: [],
        difficulty: "Medium",
      }}
    />
    <Coaching page={location.search ? 6 : 8} skills={[]} />
  </>,
);
