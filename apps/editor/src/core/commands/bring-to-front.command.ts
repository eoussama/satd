import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { raiseToTop } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked, readUnlockedPicked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Move the selected TextDraws and groups over all the others of their scope, so that the game draws them last, as one step. What is in a group stays in it, and goes over all the others there.
 */
export const bringToFrontCommand: ICommand = {
  id: ECommand.BRING_TO_FRONT,
  title: t("commands.bringToFront"),
  words: t("commands.topOverAboveZOrderLayer"),
  group: ECommandGroup.ARRANGE,
  shortcuts: ["]"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const picked = readUnlockedPicked();

    useDocumentStore.getState().change(t("commands.bringToFront"), document => raiseToTop(document, picked));
  },
};
