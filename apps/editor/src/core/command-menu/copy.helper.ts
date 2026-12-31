import type { IMenuItem } from "../types/menu.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { copyPalette } from "../palette/copy.helper.ts";
import { listPalettes } from "../palette/list.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * List the palettes of the project and of the browser, each to copy as text. It is only found by whoever looks for it.
 */
export const listCopyItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history.present.state.palettes, usePaletteStore.getState().palettes],
  () => listPalettes(useDocumentStore.getState().history.present.state, usePaletteStore.getState().palettes).map(({ palette }): IMenuItem => ({
    id: `palette:copy:${palette.id}`,
    group: EMenuGroup.COMMANDS,
    title: `Copy ${palette.name} as text`,
    place: "Palettes",
    words: "palette, share, export, clipboard, another browser",
    rare: true,
    run: () => void copyPalette(palette),
  })),
);
