import type { TScope } from "@satd/model";

import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EScope } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { SCOPE_ACTIONS } from "../consts/scope.const.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { setScope } from "../layers/reorder.helper.ts";



/**
 * @description
 * Tell the scope the selected TextDraws would be given: a player's own when they are all global, and global otherwise
 *
 * @returns The scope
 */
export function getNextScope(): TScope {
  const { textdraws } = useDocumentStore.getState().history.present.state;
  const selected = new Set(readUnlocked());
  const global = textdraws.every(textdraw => !selected.has(textdraw.id) || textdraw.scope === EScope.GLOBAL);

  return global ? EScope.PLAYER : EScope.GLOBAL;
}

/**
 * @description
 * Give the selected TextDraws the other scope, as one step that says which: a player's own when they are all global,
 * and global otherwise. Each keeps its place in the order a script creates them in.
 */
export const toggleScopeCommand: ICommand = {
  id: ECommand.TOGGLE_SCOPE,
  title: t("commands.toggleScope.changeScope"),
  words: t("commands.globalPerPlayerPlayer"),
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const ids = readUnlocked();
    const scope = getNextScope();

    useDocumentStore.getState().change(SCOPE_ACTIONS[scope], document => setScope(document, ids, scope));
  },
};
