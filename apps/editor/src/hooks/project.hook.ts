import { useEffect } from "react";

import { watchProject } from "../core/project/autosave.helper.ts";
import { watchStorage } from "../core/project/loss.helper.ts";



/**
 * @description
 * Keep the project in the browser for as long as the editor shows, and follow what becomes of what the browser keeps.
 * It is used once, at the top of the editor: the project is kept in one place, and everything that shows
 * whether it is saved reads the project store.
 */
export function useProject(): void {
  useEffect(() => watchProject(), []);
  useEffect(() => watchStorage(), []);
}
