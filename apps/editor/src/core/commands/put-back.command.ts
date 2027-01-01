import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listMeantByHand } from "../piece/own.helper.ts";
import { listMeantOwn, putBackOn } from "../prefab/copies.helper.ts";



/**
 * @description
 * Have all that was changed on the selected copies be as the prefab has it again, and all that was changed by hand on what is ready-made as its settings have it, as one step
 */
export const putBackCommand: ICommand = {
  id: ECommand.PUT_BACK,
  title: t("commands.putBackWhatWasChanged"),
  words: t("commands.prefabResetRestoreOverridesChangesComponentAs"),
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listMeantOwn().length > 0 || listMeantByHand().length > 0,
  run: () => putBackOn(listMeantOwn(), listMeantByHand()),
};
