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
