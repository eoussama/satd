import { useEffect } from "react";

import { watchChanges } from "../core/announce/watch.helper.ts";



/**
 * @description
 * Tell a screen reader what changes on the canvas and in the document, for as long as the editor shows.
 * It is used once, at the top of the editor.
 */
export function useAnnouncements(): void {
  useEffect(() => watchChanges(), []);
}
