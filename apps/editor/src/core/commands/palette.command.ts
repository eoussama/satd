import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { PALETTE_SECTION_PART } from "../consts/part.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";
import { listPalettes } from "../palette/list.helper.ts";
import { showChanged, takePalettes } from "../palette/show.helper.ts";



/**
 * @description
 * What is done with palettes from anywhere. None has a shortcut, and none needs anything to be selected: a new palette is shown in the properties, with its name to be typed.
 */
export const PALETTE_COMMANDS: ReadonlyArray<ICommand> = [
  {
    id: ECommand.NEW_PALETTE,
    title: t("commands.palette.newPalette"),
    words: t("commands.addColorsLibrarySwatchesStylesThemeCreate"),
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => true,
    run: () => showChanged(part => part.addEmptyPalette()),
  },
  {
    id: ECommand.COLLECT_PALETTE,
    title: t("commands.makeAPaletteOfThisProjectsColors"),
    words: t("commands.extractCollectFromColorsSwatchesTheme"),
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => PALETTE_SECTION_PART.get()?.hasOwnColors() ?? true,
    run: () => showChanged(part => part.addFromColors()),
  },
  {
    id: ECommand.TAKE_PALETTES,
    title: t("commands.useThisBrowsersColors"),
    words: t("commands.updateSyncRefreshPalettePalettes"),
    group: ECommandGroup.DOCUMENT,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => {
      const { palettes, typed } = usePaletteStore.getState();

      return listPalettes(useDocumentStore.getState().history.present.state, palettes, typed).some(({ standing }) => standing === EPaletteStanding.OTHER);
    },
    run: () => takePalettes(),
  },
];
