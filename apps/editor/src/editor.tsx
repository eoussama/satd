import { invariant } from "@eoussama/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/layout/app/App.tsx";
import FailureScreen from "./components/layout/failure-screen/FailureScreen.tsx";
import { prepareEditor } from "./core/app/start.helper.ts";
import { E2E_MODE } from "./core/consts/e2e.const.ts";
import { exposeStores } from "./core/e2e/hook.helper.ts";
import { reopenSettings } from "./core/language/change.helper.ts";



/**
 * @description
 * Show the editor in the page, which main.tsx does once it speaks the language it is to speak.
 * Where it fails, then or later, that is shown in its place.
 *
 * @returns A promise that settles once the editor shows, or that it failed does
 */
export async function startEditor(): Promise<void> {
  const root = document.getElementById("root");

  invariant(root, "The page has no root element to render the editor into");

  // Only the build the end-to-end tests drive hands them the stores. In any other this is never true, and is left out.
  if (import.meta.env.MODE === E2E_MODE) {
    exposeStores();
  }

  /**
   * @description
   * Show in place of the editor that it failed. That has a place in the page and a root of its own:
   * nothing that is left of the editor, or fails after it, takes it away again.
   *
   * @param error - What was thrown, which the browser is told of as of any error nobody caught
   */
  const showFailure = (error: unknown): void => {
    const place = document.createElement("div");

    reportError(error);

    if (root.isConnected) {
      place.id = root.id;
      root.replaceWith(place);
      createRoot(place).render(<FailureScreen error={error} />);
    }
  };

  await prepareEditor().then(() => {
    reopenSettings();

    createRoot(root, { onUncaughtError: showFailure }).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  }).catch(showFailure);
}
