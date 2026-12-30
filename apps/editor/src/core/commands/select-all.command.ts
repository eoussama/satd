import type { IMemberKey } from "@satd/model";

import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readSelectable, readSelectableUnits } from "../document/locked.helper.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toSelected, toTextDrawUnit, toUnits, toUnitText } from "../group/unit.helper.ts";
import { readFoundInList } from "../layers/search.helper.ts";



/**
 * @description
 * Read what is all there is to select where the keys are
 *
 * @returns The groups, each as one, and the TextDraws, in the order of the document
 */
function readAll(): ReadonlyArray<IMemberKey> {
  const found = readFoundInList();

  if (found === null) {
    return readSelectableUnits();
  }

  const { state } = useDocumentStore.getState().history.present;
  const units = [
    ...state.groups.filter(({ id }) => found.groups.has(id)).map(({ id }) => toGroupUnit(id)),
    ...readSelectable().filter(id => found.textdraws.has(id)).map(toTextDrawUnit),
  ];

  // What is found in a group that is found as well goes with it.
  return toUnits(state, repairSelection(toSelected(state, units), state));
}

/**
 * @description
 * Select every TextDraw of the document that is neither hidden nor locked, in the order the document has them, and each group as one.
 * From the list of layers, while something is searched for in it, it is every one that is found: the others are not there to be seen selected.
 */
export const selectAllCommand: ICommand = {
  id: ECommand.SELECT_ALL,
  title: "Select all",
  words: "everything, pick",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+a"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const selected = new Set(getSelectedUnits().map(toUnitText));
    const units = readAll();

    return units.length > 0 && (units.length !== selected.size || units.some(unit => !selected.has(toUnitText(unit))));
  },
  run: () => selectUnits(readAll()),
};
