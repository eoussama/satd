import { useEffect } from "react";

import { watchInstall } from "../core/app/install.helper.ts";
import { watchLaunches } from "../core/app/launch.helper.ts";
import { watchWorker } from "../core/app/worker.helper.ts";
import { watchPersistence } from "../core/storage/persistence.helper.ts";



/**
 * @description
 * Run the editor as an app for as long as it shows: have the browser keep the editor itself, so that it opens
 * with no network, follow the new versions of it, take the browser's offer to install it,
 * open the project file it is launched with once it is installed, and ask the browser to keep what the editor stores for good.
 * It is used once, at the top of the editor: everything that shows something of it reads the app store.
 */
export function useApp(): void {
  useEffect(() => watchWorker(), []);
  useEffect(() => watchInstall(), []);
  useEffect(() => watchLaunches(), []);
  useEffect(() => watchPersistence(), []);
}
