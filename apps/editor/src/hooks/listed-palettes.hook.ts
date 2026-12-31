import type { IListedPalette } from "../core/types/palette.type.ts";

import { useMemo } from "react";

import { listPalettes } from "../core/palette/list.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { usePaletteStore } from "../state/palette.state.ts";



/**
 * @description
 * Read the palettes there are for the project that is on, and keep them up to date: its own first, as it has them, then the others of the browser.
 * While a color of one is dragged they are as the drag has them, which nothing else around the canvas is.
 *
 * @returns Each, with how it stands to those of the browser. The list stays the very same one for as long as none of them changes.
 */
export function useListedPalettes(): ReadonlyArray<IListedPalette> {
  const own = useDocumentStore(state => state.history.present.state.palettes);
  const shared = usePaletteStore(state => state.palettes);

  return useMemo(() => listPalettes({ palettes: own }, shared), [own, shared]);
}
