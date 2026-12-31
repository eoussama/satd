import { useMemo } from "react";

import { readPlainNames } from "../core/palette/name.helper.ts";
import { useSheetStore } from "../state/sheet.state.ts";



/**
 * @description
 * Read the names the text of the document defines outside every palette, and keep them up to date. The text is written anew several times a second while something is dragged,
 * and what uses this renders again only once one of them is another.
 *
 * @returns The names, dollar sign included, none where nobody wrote the document as a text. They stay the very same ones for as long as none of them changes.
 */
export function usePlainNames(): ReadonlySet<string> {
  const listed = useSheetStore(() => [...readPlainNames()].join(" "));

  return useMemo(() => new Set(listed.split(" ")), [listed]);
}
