import { useEffect } from "react";

import { keepFocus } from "../core/focus/keep.helper.ts";



/**
 * @description
 * Keep the focus from being lost with what has it, for as long as the editor shows. It is used once, at the top of the editor.
 */
export function useKeptFocus(): void {
  useEffect(() => keepFocus(), []);
}
