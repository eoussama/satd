import type { IDocument, IMemberKey } from "@satd/model";

import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { readSelectable, readSelectableUnits } from "../document/locked.helper.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findAround } from "../group/inside.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toSelected, toTextDrawUnit, toUnits, toUnitText } from "../group/unit.helper.ts";
import { readFoundInList } from "../layers/search.helper.ts";



/**
 * @description
 * Take some things as what can be selected at once: what is in one of them goes with it
 *
 * @param document - The document
 * @param units - The groups, each as one, and the TextDraws
 * @returns The things that are in none of the others
 */
function settleUnits(document: IDocument, units: ReadonlyArray<IMemberKey>): ReadonlyArray<IMemberKey> {
  return toUnits(document, repairSelection(toSelected(document, units), document));
}

/**
 * @description
 * Check if some things are just what is selected
 *
 * @param units - The groups, each as one, and the TextDraws
 * @returns True if nothing else is selected and none of them is not, false otherwise
 */
function isSelected(units: ReadonlyArray<IMemberKey>): boolean {
  const selected = new Set(getSelectedUnits().map(toUnitText));

  return units.length === selected.size && units.every(unit => selected.has(toUnitText(unit)));
}

/**
 * @description
 * Read what is beside what is selected: all that is right in the group it stands in, or in each of the groups where it stands in several
 *
 * @returns The groups, each as one, and the TextDraws, none where nothing is selected or some of it is in no group
 */
function readBeside(): ReadonlyArray<IMemberKey> {
  const { state } = useDocumentStore.getState().history.present;
  const around = [...new Set(getSelectedUnits().map(unit => findAround(state, unit)))];

  return state.groups.length === 0 || around.includes(null) ? [] : settleUnits(state, around.flatMap(readSelectableUnits));
}

/**
 * @description
 * Read what is all there is to select where the keys are
 *
 * @returns The groups, each as one, and the TextDraws, in the order of the document
 */
function readAll(): ReadonlyArray<IMemberKey> {
  const found = readFoundInList();

  if (found === null) {
    const beside = readBeside();

    return beside.length === 0 || isSelected(beside) ? readSelectableUnits() : beside;
  }

  const { state } = useDocumentStore.getState().history.present;

  return settleUnits(state, [
    ...state.groups.filter(({ id }) => found.groups.has(id)).map(({ id }) => toGroupUnit(id)),
    ...readSelectable().filter(id => found.textdraws.has(id)).map(toTextDrawUnit),
  ]);
}

/**
 * @description
 * Select every TextDraw of the document that is neither hidden nor locked, in the order the document has them, and each group as one.
 * Whoever has gone into a group selects what is in that first, and everything with the next press.
 * From the list of layers, while something is searched for in it, it is every one that is found: the others are not there to be seen selected.
 */
export const selectAllCommand: ICommand = {
  id: ECommand.SELECT_ALL,
  title: t("commands.selectAll.selectAll"),
  words: t("commands.everythingPickAllInTheGroupSiblings"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+a"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const units = readAll();

    return units.length > 0 && !isSelected(units);
  },
  run: () => selectUnits(readAll()),
};
