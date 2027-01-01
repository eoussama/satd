import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { duplicateTextDraws } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { findRepeatOffset, noteCopies } from "../document/repeat.helper.ts";
import { copyTraces } from "../document/trace.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Duplicate the selected TextDraws and groups, as one step, and select the copies in their place.
 * The copies lie a little down and to the right of what they are copies of, and further on where there are copies already.
 * When what is selected is still the copies that were just made, by this or by a drag with Alt, and they were moved since,
 * the next ones go as far again: one more in the row that was begun.
 */
export const duplicateCommand: ICommand = {
  id: ECommand.DUPLICATE,
  title: t("commands.duplicate.duplicate"),
  words: t("commands.copyCloneDuplicateAgainRepeat"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+d"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { history, selectedGroups, selection, change } = useDocumentStore.getState();
    const { textdraws } = history.present.state;
    const selected = new Set(selection);
    const places = textdraws.map(textdraw => textdraw.position);
    const repeated = findRepeatOffset();
    const offset = repeated ?? findFreeOffset(places, textdraws.filter(textdraw => selected.has(textdraw.id)).map(textdraw => textdraw.position), 1);
    const duplication = duplicateTextDraws(history.present.state, selection, [offset], selectedGroups);
    const { document, copies, groups, sources } = duplication;
    const made = new Set(copies);

    copyTraces(document.textdraws.filter(textdraw => made.has(textdraw.id)), sources);
    change(t("commands.duplicate.duplicate"), () => document, null, copies, groups);
    noteCopies(textdraws, duplication, repeated === null ? offset : null);
  },
};
