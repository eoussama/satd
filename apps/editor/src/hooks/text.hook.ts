import { useEffect } from "react";
import { watchText } from "../core/sheet/engine.helper.ts";



/**
 * @description
 * Keep the text a document is written as and the document one for as long as the editor shows.
 * It is used once, at the top of the editor: whichever of the two is changed, and from wherever, the other follows.
 */
export function useText(): void {
  useEffect(() => watchText(), []);
}
