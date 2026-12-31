import { invariant } from "@eoussama/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/layout/app/App.tsx";
import FailureScreen from "./components/layout/failure-screen/FailureScreen.tsx";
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

/**
 * @description
 * Show in place of the editor that it failed. That has a place in the page and a root of its own:
 * nothing that is left of the editor, or fails after it, takes it away again.
 *
 * @param error - What was thrown, which the browser is told of as of any error nobody caught
 */
function showFailure(error: unknown): void {
  const place = document.createElement("div");

  reportError(error);

  if (root?.isConnected === true) {
    place.id = root.id;
    root.replaceWith(place);
    createRoot(place).render(<FailureScreen error={error} />);
  }
}

void prepareEditor().then(() => {
  createRoot(root, { onUncaughtError: showFailure }).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}).catch(showFailure);
