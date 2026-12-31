import { ISSUES_PART } from "../core/consts/part.const.ts";
import { useStartedPart } from "./started-part.hook.ts";



/**
 * @description
 * Start to look for issues with the document
 *
 * @param part - What does it
 * @returns Stops it
 */
function start(part: NonNullable<ReturnType<typeof ISSUES_PART.get>>): () => void {
  return part.watchIssues();
}

/**
 * @description
 * Keep the issues of the document up to date for as long as the editor shows.
 * It is used once, at the top of the editor: the document is validated in one place, and everything that shows
 * an issue reads the issues store.
 */
export function useIssues(): void {
  useStartedPart(ISSUES_PART, start);
}
