import { useEffect } from "react";

import { watchDays } from "../core/support/use.helper.ts";



/**
 * @description
 * Count the days the editor is used on for as long as it shows, by which somebody it is of use to is reminded now and then that a tip can be left.
 * It is used once, at the top of the editor.
 */
export function useSupport(): void {
  useEffect(() => watchDays(), []);
}
