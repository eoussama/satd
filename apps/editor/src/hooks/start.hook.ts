import { useEffect } from "react";
import { watchStart } from "../core/start/leave.helper.ts";



/**
 * @description
 * Have the start page give way to the project under it as soon as anything is in that. It is used once, at the top of the editor.
 */
export function useStart(): void {
  useEffect(() => watchStart(), []);
}
