import type { IDocument } from "@satd/model";

import { ID_SEPARATOR, toDerivedId } from "@satd/dsl";
import { useProjectStore } from "../../state/project.state.ts";



/*
 * How a TextDraw is told from the others: by the id its name gives, which is the one rule for every id the editor makes.
 *
 * It is the rule of the text a document can be written as (docs/dsl.md, "Ids"): the name itself, or the name and #2, #3 and so on.
 * A TextDraw whose id is another has to say it on a line of its own in that text, so whatever the editor makes gets its id here:
 * a new TextDraw, a copy, what is pasted and what is imported. One that is renamed follows its name.
 * A project that was kept with other ids keeps them: an id is never changed for the sake of the rule alone.
 */

/**
 * @description
 * List the ids the TextDraws of a document have
 *
 * @param document - The document
 * @returns The ids
 */
export function listIds(document: IDocument): Set<string> {
  return new Set(document.textdraws.map(textdraw => textdraw.id));
}

/**
 * @description
 * Tell the id a TextDraw goes on under once it is renamed. One that has the id its old name gave it gets the one
 * its new name gives. Any other id was given to it, by an older project or by hand in the text, and stays.
 * So does every id in a prefab, by which its copies know what is in it.
 *
 * @param id - The id it has
 * @param before - The name it had
 * @param after - The name it gets
 * @param taken - The ids of the other TextDraws of the document
 * @returns The id
 */
export function toRenamedId(id: string, before: string, after: string, taken: ReadonlySet<string>): string {
  const isDerived = id === before || (id.startsWith(`${before}${ID_SEPARATOR}`) && /^\d+$/.test(id.slice(before.length + ID_SEPARATOR.length)));

  return isDerived && useProjectStore.getState().prefab === null ? toDerivedId(after, taken) : id;
}
