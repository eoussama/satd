import type { TNullable } from "@eoussama/core";
import type { IGroup } from "@satd/model";

import { getSelectedGroup } from "../core/group/unit.helper.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the group that is selected as one, and keep it up to date. It holds still while something is dragged on the canvas.
 *
 * @returns The group, or null when none, several or something beside it are selected
 */
export function useSelectedGroup(): TNullable<IGroup> {
  return useSettledDocument(getSelectedGroup);
}
