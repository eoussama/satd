import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EScope } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { isScopeHidden, toggleScopeHidden } from "../layers/visibility.helper.ts";



/**
 * @description
 * The commands that hide the TextDraws of one scope in the editor, or show them again when they are all hidden already:
 * the global ones, and those each player has of their own
 */
export const TOGGLE_HIDDEN_SCOPE_COMMANDS: ReadonlyArray<ICommand> = ([
  [ECommand.TOGGLE_HIDDEN_GLOBAL, EScope.GLOBAL, t("commands.hideGlobalTextdraws")],
  [ECommand.TOGGLE_HIDDEN_PLAYER, EScope.PLAYER, t("commands.hidePerPlayerTextdraws")],
] as const).map(([id, scope, title]) => ({
  id,
  title,
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().history.present.state.textdraws.some(textdraw => textdraw.scope === scope),
  isActive: () => isScopeHidden(useDocumentStore.getState(), scope),
  run: () => toggleScopeHidden(scope),
}));
