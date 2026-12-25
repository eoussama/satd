import { useEffect } from "react";

import { watchLeftovers } from "../core/cleaning/clean.helper.ts";
import { watchProject } from "../core/project/autosave.helper.ts";
import { watchStorage } from "../core/project/loss.helper.ts";



/**
 * @description
 * Keep the project in the browser for as long as the editor shows, follow what becomes of what the browser keeps,
 * and take out of it what nothing uses anymore.
 * It is used once, at the top of the editor: the project is kept in one place, and everything that shows
 * whether it is saved reads the project store.
 */
export function useProject(): void {
  useEffect(() => watchProject(), []);
  useEffect(() => watchStorage(), []);
  useEffect(() => watchLeftovers(), []);
}
