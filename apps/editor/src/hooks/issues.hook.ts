import { useEffect } from "react";

import { watchIssues } from "../core/issues/validation.helper.ts";



/**
 * @description
 * Keep the issues of the document up to date for as long as the editor shows.
 * It is used once, at the top of the editor: the document is validated in one place, and everything that shows
 * an issue reads the issues store.
 */
export function useIssues(): void {
  useEffect(() => watchIssues(), []);
}
