import { invariant, wait } from "@eoussama/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/layout/app/App.tsx";
import { watchInstall } from "./core/app/install.helper.ts";
import { E2E_MODE } from "./core/consts/e2e.const.ts";
import { GAME_RESTORE_WAIT } from "./core/consts/game.const.ts";
import { exposeStores } from "./core/e2e/hook.helper.ts";
import { restoreGame } from "./core/game/game.helper.ts";
import { restoreSession } from "./core/project/session.helper.ts";

import "./styles/main.css";



const root = document.getElementById("root");

invariant(root, "The page has no root element to render the editor into");

// Only the build the end-to-end tests drive hands them the stores. In any other this is never true, and is left out.
if (import.meta.env.MODE === E2E_MODE) {
  exposeStores();
}

// A browser offers to install the editor once, as soon as the page has loaded, which is often before the editor shows.
watchInstall();

// The project that was open is brought back before the editor shows, so that it never shows another one first,
// and so is what the browser kept of the user's game, so that the editor never shows in outline first.
// A browser that keeps nothing, or does not answer, only takes the time it is given: the editor opens all the same,
// and takes what was kept of the game when that arrives.
void Promise.all([restoreSession(), Promise.race([restoreGame(), wait(GAME_RESTORE_WAIT)])]).then(() => {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
