import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { lowerToBottom } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked, readUnlockedPicked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Move the selected TextDraws and groups under all the others of their scope, so that the game draws them first, as one step. What is in a group stays in it, and goes under all the others there.
 */
export const sendToBackCommand: ICommand = {
  id: ECommand.SEND_TO_BACK,
  title: t("commands.sendToBack"),
  words: t("commands.bottomUnderBelowZOrderLayer"),
  group: ECommandGroup.ARRANGE,
  shortcuts: ["["],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const picked = readUnlockedPicked();

    useDocumentStore.getState().change(t("commands.sendToBack"), document => lowerToBottom(document, picked));
  },
};
