import { useEffect } from "react";

import { watchWindows } from "../core/project/handover.helper.ts";



/**
 * @description
 * Live beside the other windows of the editor for as long as this one shows: one of them edits a project at a time,
 * and all of them list the same projects.
 * It is used once, at the top of the editor.
 */
export function useWindows(): void {
  useEffect(() => watchWindows(), []);
}
