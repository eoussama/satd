import { invariant } from "@eoussama/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/layout/app/App.tsx";
import { watchInstall } from "./core/app/install.helper.ts";
import { prepareEditor } from "./core/app/start.helper.ts";
import { E2E_MODE } from "./core/consts/e2e.const.ts";
import { exposeStores } from "./core/e2e/hook.helper.ts";

import "./styles/main.css";



const root = document.getElementById("root");

invariant(root, "The page has no root element to render the editor into");

// Only the build the end-to-end tests drive hands them the stores. In any other this is never true, and is left out.
if (import.meta.env.MODE === E2E_MODE) {
  exposeStores();
}

// A browser offers to install the editor once, as soon as the page has loaded, which is often before the editor shows.
watchInstall();

void prepareEditor().then(() => {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
