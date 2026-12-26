import { useLayoutEffect } from "react";

import { holdScript } from "../core/export/live.helper.ts";



/**
 * @description
 * Have the Pawn code of the project written and kept up to date in its store, for as long as whoever uses this shows some of it.
 * However many do, it is written once.
 *
 * @param shown - Whether it is shown now, which it is unless told otherwise
 */
export function useScript(shown: boolean = true): void {
  useLayoutEffect(() => shown ? holdScript() : undefined, [shown]);
}
