import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { lowerMembers } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked, readUnlockedPicked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Move the selected TextDraws and groups under the one before them in their scope, so that the game draws them before it, as one step. What is in a group stays in it.
 */
export const sendBackwardCommand: ICommand = {
  id: ECommand.SEND_BACKWARD,
  title: t("commands.sendBackward.sendBackward"),
  words: t("commands.downUnderBelowZOrderLayer"),
  group: ECommandGroup.ARRANGE,
  shortcuts: ["mod+["],
  whileTyping: false,
  repeats: true,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const picked = readUnlockedPicked();

    useDocumentStore.getState().change(t("commands.sendBackward.sendBackward"), document => lowerMembers(document, picked));
  },
};
