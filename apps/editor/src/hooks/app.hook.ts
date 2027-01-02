import type { TNullable } from "@eoussama/core";

import { wait } from "@eoussama/core";
import { useEffect } from "react";

import { watchLaunches } from "../core/app/launch.helper.ts";
import { loadAhead } from "../core/app/part.helper.ts";
import { watchReturn } from "../core/app/return.helper.ts";
import { watchWorker } from "../core/app/worker.helper.ts";
import { AHEAD_WAIT } from "../core/consts/loading.const.ts";
import { PARTS } from "../core/consts/part.const.ts";
import { watchLinks } from "../core/link/open.helper.ts";
import { watchPersistence } from "../core/storage/persistence.helper.ts";



/**
 * @description
 * Run the editor as an app for as long as it shows: load the parts of it that show only once they are opened while it has nothing else to do,
 * so that each opens at once, then have the browser keep the editor itself, so that it opens
 * with no network, follow the new versions of it, open the screen of a link it is opened with, and the project file it is launched with once it is installed,
 * open it anew when the user comes back to it with the back button, and ask the browser to keep what the editor stores for good.
 * It is used once, at the top of the editor: everything that shows something of it reads the app store.
 * The browser's offer to install the editor is not taken here: it can come before the editor shows (main.tsx).
 */
export function useApp(): void {
  // The worker keeps every file, and takes the ones that were loaded by then from the browser: on a slow line none is fetched twice.
  useEffect(() => {
    let isOver = false;
    let stop: TNullable<() => void> = null;

    void Promise.race([loadAhead(PARTS), wait(AHEAD_WAIT)]).then(() => {
      stop = isOver ? null : watchWorker();
    });

    return () => {
      isOver = true;
      stop?.();
    };
  }, []);

  useEffect(() => watchLinks(), []);
  useEffect(() => watchLaunches(), []);
  useEffect(() => watchReturn(), []);
  useEffect(() => watchPersistence(), []);
}
