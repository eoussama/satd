import type { TShortcutContext } from "../enums/shortcut-context.enum.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EShortcutContext } from "../enums/shortcut-context.enum.ts";
import { isSelectionInGroup } from "../group/change.helper.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";



/**
 * @description
 * Tell what holds now of what a shortcut can go by. While a tool is taken up that draws nothing does: the keys are for the tool,
 * which Escape puts down and Enter draws with, whatever is selected.
 *
 * @returns What holds
 */
export function readContexts(): ReadonlyArray<TShortcutContext> {
  const { selectedGroups } = useDocumentStore.getState();

  if (useToolStore.getState().tool !== null) {
    return [];
  }

  return [
    ...selectedGroups.length > 0 && selectedGroups.length === getSelectedUnits().length ? [EShortcutContext.GROUPS] : [],
    ...isSelectionInGroup() ? [EShortcutContext.INSIDE] : [],
  ];
}
