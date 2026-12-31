import { ANNOUNCE_PART } from "../core/consts/part.const.ts";
import { useStartedPart } from "./started-part.hook.ts";



/**
 * @description
 * Start to tell of what changes
 *
 * @param part - What does it
 * @returns Stops it
 */
function start(part: NonNullable<ReturnType<typeof ANNOUNCE_PART.get>>): () => void {
  return part.watchChanges();
}

/**
 * @description
 * Tell a screen reader what changes on the canvas and in the document, for as long as the editor shows.
 * It is used once, at the top of the editor.
 */
export function useAnnouncements(): void {
  useStartedPart(ANNOUNCE_PART, start);
}
