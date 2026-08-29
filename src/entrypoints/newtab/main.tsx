import React from "react";
import ReactDOM from "react-dom/client";
import { AccessGate } from "@/app/AccessGate";
import { App } from "@/app/App";
import { createChromeRuntime } from "@/services/runtime";
import "@/styles/main.css";
import "@/styles/home-simple.css";
import "@/styles/rice-cinnabar-system.css";
import "@/styles/approved-directory.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AccessGate>
      {() => <App runtime={createChromeRuntime()} />}
    </AccessGate>
  </React.StrictMode>,
);
