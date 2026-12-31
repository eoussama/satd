import type { IListedPalette } from "../core/types/palette.type.ts";

import { useMemo } from "react";

import { listPalettes } from "../core/palette/list.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { usePaletteStore } from "../state/palette.state.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the palettes there are for the project that is on, and keep them up to date: its own first, as it has them, then the others of the browser.
 * While a color of one is dragged they are as the drag has them, which nothing else around the canvas is. How they stand to those of the browser is told once it ends,
 * which has them by then.
 *
 * @returns Each, with how it stands to those of the browser. The list stays the very same one for as long as none of them changes.
 */
export function useListedPalettes(): ReadonlyArray<IListedPalette> {
  const own = useDocumentStore(state => state.history.present.state.palettes);
  const settled = useSettledDocument(state => state.history.present.state.palettes);
  const shared = usePaletteStore(state => state.palettes);
  const typed = usePaletteStore(state => state.typed);

  return useMemo(() => {
    const listed = listPalettes({ palettes: own }, shared, typed);

    if (own === settled) {
      return listed;
    }

    const known = new Map(listPalettes({ palettes: settled }, shared, typed).map(({ palette, standing }) => [palette.id, standing]));

    return listed.map(entry => ({ ...entry, standing: known.get(entry.palette.id) ?? entry.standing }));
  }, [own, settled, shared, typed]);
}
