import type { IMenuItem } from "../types/menu.type.ts";

import { t } from "@satd/language";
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
    title: t("commandMenu.copyNameAsText", { name: palette.name }),
    place: t("commandMenu.copy.palettes"),
    words: t("commandMenu.paletteShareExportClipboardAnotherBrowser"),
    rare: true,
    run: () => void copyPalette(palette),
  })),
);
