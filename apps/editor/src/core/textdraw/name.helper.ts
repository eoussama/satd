import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import { createDocument, EIssueCode, validateDocument } from "@satd/model";
import { TEXTDRAW_NAME_STEM } from "../consts/document.const.ts";



/**
 * @description
 * Find a name no TextDraw has, for one that is new.
 * A new TextDraw is called TextDraw and the first number from 1 that makes a free name.
 * A copy is named after what it copies: the same name without the number it ends in,
 * then the first number above that one that makes a free name, or from 2 when it ends in none.
 * So a copy of TextDraw1 is TextDraw2, and a copy of Speedo is Speedo2.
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

  let number = like === undefined ? 1 : Number(digits ?? 1) + 1;

  while (taken.has(`${base}${number}`)) {
    met.push(`${base}${number}`);
    number = skips.get(`${base}${number}`) ?? number + 1;
  }

  met.forEach(name => skips.set(name, number));

  return `${base}${number}`;
}

/**
 * @description
 * Tell what keeps a TextDraw from taking a name, if anything does. Spaces around the name do not count.
 * A name is the Pawn variable a TextDraw is exported as, so it cannot be empty, and it cannot be the name of another TextDraw:
 * that is the model's rule, and the model is asked. It is shown the TextDraw under its new name after one that has the name
 * already, which is all its rule looks at, so the answer costs the same in a document of two TextDraws and of two thousand.
 *
 * @param document - The document the TextDraw is in
 * @param id - The id of the TextDraw to name
 * @param name - The name it would take
 * @returns What is wrong with the name, in plain words, or null when the TextDraw can take it
 */
export function checkName(document: IDocument, id: string, name: string): TNullable<string> {
  const trimmed = name.trim();
  const renamed = document.textdraws.find(textdraw => textdraw.id === id);
  const other = document.textdraws.find(textdraw => textdraw.id !== id && textdraw.name === trimmed);

  if (trimmed === "") {
    return "A TextDraw needs a name.";
  }

  if (renamed === undefined || other === undefined) {
    return null;
  }

  const issues = validateDocument(createDocument({ name: document.name, textdraws: [other, { ...renamed, name: trimmed }] }));

  return issues.some(issue => issue.code === EIssueCode.DUPLICATE_NAME) ? `Another TextDraw is named ${trimmed}.` : null;
}

/**
 * @description
 * Give a TextDraw of a document another name, without the spaces around it
 *
 * @param document - The document the TextDraw is in
 * @param id - The id of the TextDraw to rename
 * @param name - The new name
 * @returns The document with the TextDraw renamed, or the same document when the TextDraw cannot take the name or has it already
 */
export function renameTextDraw(document: IDocument, id: string, name: string): IDocument {
  const trimmed = name.trim();
  const current = document.textdraws.find(textdraw => textdraw.id === id);

  if (current === undefined || current.name === trimmed || checkName(document, id, trimmed) !== null) {
    return document;
  }

  return { ...document, textdraws: document.textdraws.map(textdraw => textdraw === current ? { ...textdraw, name: trimmed } : textdraw) };
}
