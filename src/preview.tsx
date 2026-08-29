import React from "react";
import ReactDOM from "react-dom/client";
import { AccessGate } from "@/app/AccessGate";
import { App } from "@/app/App";
import type { HomeView } from "@/app/HomeNavigation";
import { createPreviewRuntime } from "@/services/runtime";
import "@/styles/main.css";
import "@/styles/home-simple.css";
import "@/styles/rice-cinnabar-system.css";
import "@/styles/approved-directory.css";

const previewView = new URLSearchParams(window.location.search).get("view");
const initialHomeView: HomeView = previewView === "collection" || previewView === "category" || previewView === "history" || previewView === "search" || previewView === "settings"
  ? previewView
  : "home";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AccessGate verifyAccess={async () => ({ allowed: true, email: "local-preview@ai-hub" })}>
      {() => <App runtime={createPreviewRuntime()} initialHomeView={initialHomeView} />}
    </AccessGate>
  </React.StrictMode>,
);
