import React from "react";
import { createRoot } from "react-dom/client";
import { InterviewPanel } from "../src/InterviewPanel";
import "../src/style.css";
createRoot(document.getElementById("root")!).render(React.createElement(InterviewPanel));
