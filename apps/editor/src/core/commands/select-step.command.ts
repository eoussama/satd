import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { readSelectable } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { pickTextDraw } from "../layers/pick.helper.ts";
import { toLayerOrder, toLayerRows } from "../layers/rows.helper.ts";
import { settleSelection } from "../layers/selection.helper.ts";



/**
 * @description
 * Select one TextDraw alone: the one that is as many rows down the list of layers from the one that was picked last.
 * What a click on the canvas passes through is passed over, which is what is locked and what is hidden. After the last comes the first again.
 *
 * @param step - 1 for the next one, and -1 for the one before
 */
function selectStep(step: 1 | -1): void {
  const { history, selection } = useDocumentStore.getState();
  const selectable = new Set(readSelectable());
  const order = toLayerOrder(toLayerRows(history.present.state.textdraws));
  const { active } = settleSelection(order, { selection, ...useLayersStore.getState() });
  const from = active === null ? (step === 1 ? -1 : order.length) : order.indexOf(active);
  const next = order.map((_, index) => order[(from + step * (index + 1) + order.length * 2) % order.length]).find(id => id !== undefined && selectable.has(id));

  if (next !== undefined) {
    pickTextDraw(next, { range: false, toggle: false });
  }
}

/**
 * @description
 * Make a command that goes from one TextDraw to another. It runs again and again while its key is held.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param step - Which way it goes
 * @returns The command
 */
function createStep(id: TCommand, title: string, shortcut: string, step: 1 | -1): ICommand {
  return {
    id,
    title,
    group: ECommandGroup.EDIT,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: true,
    isAvailable: () => readSelectable().length > 0,
    run: () => selectStep(step),
  };
}

/**
 * @description
 * The commands that choose a TextDraw with the keyboard, on the canvas as in the list of layers: the one after the selected one, and the one before
 */
export const SELECT_STEP_COMMANDS: ReadonlyArray<ICommand> = [
  createStep(ECommand.SELECT_NEXT, "Select the next TextDraw", "n", 1),
  createStep(ECommand.SELECT_PREVIOUS, "Select the previous TextDraw", "shift+n", -1),
];
