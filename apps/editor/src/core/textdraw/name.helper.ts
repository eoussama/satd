import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import { EIssueCode, MAX_NAME_LENGTH, validateName } from "@satd/model";
import { TEXTDRAW_NAME_STEM } from "../consts/document.const.ts";
import { listIds, toRenamedId } from "../document/id.helper.ts";



/**
 * @description
 * What is said of a name the model does not take
 */
const NAME_RULE = `A name has letters, digits, _ and @, starts with a letter or _, is ${MAX_NAME_LENGTH} characters long at most, and is no word of Pawn, such as new.`;

/**
 * @description
 * Find a name no TextDraw has, for one that is new.
 * A new TextDraw is called TextDraw and the first number from 1 that makes a free name.
 * A copy is named after what it copies: the same name without the number it ends in,
 * then the first number above that one that makes a free name, or from 2 when it ends in none.
 * So a copy of TextDraw1 is TextDraw2, and a copy of Speedo is Speedo2. A name that would be longer than a Pawn
 * variable can be named loses the end of its stem, and never the number.
 *
 * Searches made one after the other among the same names can share what they found, so that none walks again
 * the numbers an earlier one found taken: a thousand copies made at once are then named in a few thousand looks,
 * not in a million. What they found holds only while names are added to the taken ones and none is given back.
 *
 * @param taken - The names the TextDraws of the document have
 * @param like - The name of the TextDraw the new one is a copy of, when it is a copy
 * @param skips - What earlier searches among these names found, and where this one adds what it finds:
 * for a name that was taken, the number its search went on to
 * @returns The free name
 */
export function findFreeName(taken: ReadonlySet<string>, like?: string, skips: Map<string, number> = new Map()): string {
  const [, stem = "", digits] = /^(.*?)(\d{1,9})?$/.exec(like ?? "") ?? [];
  const base = stem === "" ? TEXTDRAW_NAME_STEM : stem;
  const met: Array<string> = [];

  /**
   * @description
   * Put a number behind the stem, as much of which is left as there is room for
   *
   * @param number - The number
   * @returns The name
   */
  const toName = (number: number): string => `${base.slice(0, MAX_NAME_LENGTH - String(number).length)}${number}`;

  let number = like === undefined ? 1 : Number(digits ?? 1) + 1;

  while (taken.has(toName(number))) {
    met.push(toName(number));
    number = skips.get(toName(number)) ?? number + 1;
  }

  met.forEach(name => skips.set(name, number));

  return toName(number);
}

/**
 * @description
 * Tell what keeps a TextDraw from taking a name, if anything does. Spaces around the name do not count.
 * What a name can be is the model's rule, since it is the Pawn variable the TextDraw is exported as, and the model is asked.
 * Its words are written for a list of issues, and are too long to be read under a field.
 *
 * @param document - The document the TextDraw is in
 * @param id - The id of the TextDraw to name
 * @param name - The name it would take
 * @returns What is wrong with the name, in plain words, or null when the TextDraw can take it
 */
export function checkName(document: IDocument, id: string, name: string): TNullable<string> {
  const trimmed = name.trim();
  const [issue] = validateName(document, id, trimmed);

  if (issue === undefined) {
    return null;
  }

  if (issue.code === EIssueCode.DUPLICATE_NAME) {
    return `Another TextDraw is named ${trimmed}.`;
  }

  return trimmed === "" ? "A TextDraw needs a name." : NAME_RULE;
}

/**
 * @description
 * Give a TextDraw of a document another name, without the spaces around it.
 * A TextDraw that has the id its name gives has the one its new name gives from then on.
 *
 * @param document - The document the TextDraw is in
 * @param id - The id of the TextDraw to rename
 * @param name - The new name
 * @returns The document with the TextDraw renamed and the id it has there, or the same document and the same id
 * when the TextDraw cannot take the name or has it already
 */
export function renameTextDraw(document: IDocument, id: string, name: string): readonly [document: IDocument, id: string] {
  const trimmed = name.trim();
  const current = document.textdraws.find(textdraw => textdraw.id === id);

  if (current === undefined || current.name === trimmed || checkName(document, id, trimmed) !== null) {
    return [document, id];
  }

  const taken = listIds(document);

  taken.delete(id);

  const renamed = { ...current, id: toRenamedId(id, current.name, trimmed, taken), name: trimmed };

  return [{ ...document, textdraws: document.textdraws.map(textdraw => textdraw === current ? renamed : textdraw) }, renamed.id];
}
