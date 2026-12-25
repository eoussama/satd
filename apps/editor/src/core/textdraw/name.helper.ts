import { TEXTDRAW_NAME_STEM } from "../consts/document.const.ts";



/**
 * @description
 * Find a name no TextDraw has, for one that is new.
 * A new TextDraw is called TextDraw and the first number from 1 that makes a free name.
 * A copy is named after what it copies: the same name without the number it ends in,
 * then the first number above that one that makes a free name, or from 2 when it ends in none.
 * So a copy of TextDraw1 is TextDraw2, and a copy of Speedo is Speedo2.
 *
 * @param taken - The names the TextDraws of the document have
 * @param like - The name of the TextDraw the new one is a copy of, when it is a copy
 * @returns The free name
 */
export function findFreeName(taken: ReadonlySet<string>, like?: string): string {
  const [, stem = "", digits] = /^(.*?)(\d{1,9})?$/.exec(like ?? "") ?? [];
  const base = stem === "" ? TEXTDRAW_NAME_STEM : stem;

  let number = like === undefined ? 1 : Number(digits ?? 1) + 1;

  while (taken.has(`${base}${number}`)) {
    number += 1;
  }

  return `${base}${number}`;
}
