import type { TScope } from "@satd/model";

import type { ICommand } from "../types/command.type.ts";

import { EScope } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { SCOPE_TITLES } from "../consts/scope.const.ts";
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
  const { history, selection } = useDocumentStore.getState();
  const selected = new Set(selection);
  const global = history.present.state.textdraws.every(textdraw => !selected.has(textdraw.id) || textdraw.scope === EScope.GLOBAL);

  return global ? EScope.PLAYER : EScope.GLOBAL;
}

/**
 * @description
 * Give the selected TextDraws the other scope, as one step that says which: a player's own when they are all global,
 * and global otherwise. Each keeps its place in the order a script creates them in.
 */
export const toggleScopeCommand: ICommand = {
  id: ECommand.TOGGLE_SCOPE,
  title: "Change scope",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { selection, change } = useDocumentStore.getState();
    const scope = getNextScope();

    change(`Make ${SCOPE_TITLES[scope].toLowerCase()}`, document => setScope(document, selection, scope));
  },
};
