import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";
import { openAroundSelection } from "../layers/fold.helper.ts";
import { findRowKey } from "../layers/rows.helper.ts";
import { showHalf } from "../panel/half.helper.ts";



/**
 * @description
 * Rename the selected TextDraw or group: turn its name into a field in the list of layers, which is opened and shown for it.
 * It takes one of them, since a name is given to one.
 */
export const renameCommand: ICommand = {
  id: ECommand.RENAME,
  title: t("commands.rename.rename"),
  words: t("commands.rename.nameVariable"),
  group: ECommandGroup.EDIT,
  shortcuts: ["f2"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => getSelectedUnits().length === 1,
  run: () => {
    const [unit] = getSelectedUnits();

    showHalf(EHalf.LAYERS);

    if (unit !== undefined) {
      openAroundSelection();
      useLayersStore.getState().rename(findRowKey(useDocumentStore.getState().history.present.state, unit));
    }
  },
};
