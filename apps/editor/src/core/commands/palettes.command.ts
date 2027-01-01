import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { showPalettes } from "../palette/show.helper.ts";



/**
 * @description
 * Go to the palettes in the properties, which are opened for them, with nothing selected. Their section has the keys.
 */
export const palettesCommand: ICommand = {
  id: ECommand.PALETTES,
  title: t("commands.palettes.palettes"),
  words: t("commands.colorsSwatchesStylesVariablesNamedColorsTheme"),
  group: ECommandGroup.VIEW,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: showPalettes,
};
