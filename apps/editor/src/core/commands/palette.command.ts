import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { PALETTE_SECTION_PART, PALETTES_PART } from "../consts/part.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";
import { listPalettes } from "../palette/list.helper.ts";
import { showChanged } from "../palette/show.helper.ts";



/**
 * @description
 * What making an empty palette is called
 */
const NEW_TITLE = "New palette";

/**
 * @description
 * What making a palette of the colors that are there is called
 */
const COLLECT_TITLE = "Make a palette of this project's colors";

/**
 * @description
 * What bringing the project to the palettes of the browser is called
 */
const TAKE_TITLE = "Use this browser's colors";

/**
 * @description
 * What is done with palettes from anywhere. None has a shortcut, and none needs anything to be selected: a new palette is shown in the properties, with its name to be typed.
 */
export const PALETTE_COMMANDS: ReadonlyArray<ICommand> = [
  {
    id: ECommand.NEW_PALETTE,
    title: NEW_TITLE,
    words: "add colors, library, swatches, styles, theme, create",
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => true,
    run: () => showChanged(NEW_TITLE, part => part.addEmptyPalette()),
  },
  {
    id: ECommand.COLLECT_PALETTE,
    title: COLLECT_TITLE,
    words: "extract, collect, from colors, swatches, theme",
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => PALETTE_SECTION_PART.get()?.hasOwnColors() ?? true,
    run: () => showChanged(COLLECT_TITLE, part => part.addFromColors()),
  },
  {
    id: ECommand.TAKE_PALETTES,
    title: TAKE_TITLE,
    words: "update, sync, refresh, palette, palettes",
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => listPalettes(useDocumentStore.getState().history.present.state, usePaletteStore.getState().palettes).some(({ standing }) => standing === EPaletteStanding.OTHER),
    run: () => void askForPart(PALETTES_PART, TAKE_TITLE, () => PALETTES_PART.get()?.takeSharedPalettes()).then(part => part?.takeSharedPalettes()),
  },
];
