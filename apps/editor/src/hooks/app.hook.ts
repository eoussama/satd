import { useEffect } from "react";

import { watchInstall } from "../core/app/install.helper.ts";
import { watchWorker } from "../core/app/worker.helper.ts";



/**
 * @description
 * Run the editor as an app for as long as it shows: have the browser keep the editor itself, so that it opens
 * with no network, follow the new versions of it, and take the browser's offer to install it.
 * It is used once, at the top of the editor: everything that shows something of it reads the app store.
 */
export function useApp(): void {
  useEffect(() => watchWorker(), []);
  useEffect(() => watchInstall(), []);
}
