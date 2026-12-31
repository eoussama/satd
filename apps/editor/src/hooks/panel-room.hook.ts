import { useLayoutEffect } from "react";
import { watchRoom } from "../core/panel/room.helper.ts";



/**
 * @description
 * Keep room for the stage beside the panel of the text, whatever is opened and however the window is resized.
 * It is used once, at the top of the editor, and decides before anything is painted, so that no panel shows for a moment that has no room.
 */
export function usePanelRoom(): void {
  useLayoutEffect(() => watchRoom(), []);
}
