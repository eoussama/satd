import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { raiseMembers } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked, readUnlockedPicked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Move the selected TextDraws and groups over the next one of their scope, so that the game draws them after it, as one step. What is in a group stays in it.
 */
export const bringForwardCommand: ICommand = {
  id: ECommand.BRING_FORWARD,
  title: t("commands.bringForward.bringForward"),
  words: t("commands.upOverAboveZOrderLayer"),
  group: ECommandGroup.ARRANGE,
  shortcuts: ["mod+]"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const picked = readUnlockedPicked();

    useDocumentStore.getState().change(t("commands.bringForward.bringForward"), document => raiseMembers(document, picked));
  },
};
