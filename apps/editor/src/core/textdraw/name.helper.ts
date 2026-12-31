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
 * What a copy of a TextDraw is named after
 */
interface INameStem {

  /**
   * @description
   * The name of what is copied without the number it ends in, or what a new TextDraw is called when there is nothing else in it
   */
  readonly base: string;

  /**
   * @description
   * The number that comes after the one it ends in, or 2 when it ends in none
   */
  readonly next: number;
}

/**
 * @description
 * Take the name of a TextDraw apart, for a copy of it to be named after it
 *
 * @param name - The name
 * @returns What the copy is named after
 */
function readStem(name: string): INameStem {
  const [, stem = "", digits] = /^(.*?)(\d{1,9})?$/.exec(name) ?? [];

  return { base: stem === "" ? TEXTDRAW_NAME_STEM : stem, next: Number(digits ?? 1) + 1 };
}

/**
 * @description
 * Put a number behind the stem of a name, as much of which is left as there is room for
 *
 * @param base - The stem
 * @param number - The number
 * @returns The name
 */
function toNumberedName(base: string, number: number): string {
  return `${base.slice(0, MAX_NAME_LENGTH - String(number).length)}${number}`;
}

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
  const { base, next } = readStem(like ?? "");
  const met: Array<string> = [];
  let number = like === undefined ? 1 : next;

  while (taken.has(toNumberedName(base, number))) {
    met.push(toNumberedName(base, number));
    number = skips.get(toNumberedName(base, number)) ?? number + 1;
  }

  met.forEach(name => skips.set(name, number));

  return toNumberedName(base, number);
}

/**
 * @description
 * Name the copies of some TextDraws that are copied together, once or several times over. All that is in one copy has the same number,
 * the first that is free for all of it, so that what belongs together reads so: slot_icon7 is in the slot slot_price7 is in.
 * Of TextDraws whose names differ by their number alone each has a number of its own, one after the other: the copies of Line1 and Line2 are Line3 and Line4.
 * The words are told apart as they are once they were cut to make room for the number, which can make one of two long ones.
 *
 * @param taken - The names the TextDraws of the document have
 * @param likes - The names of what is copied, in its order
 * @param count - How often it is copied
 * @returns The names of each copy, in the order of what is copied
 */
export function nameCopies(taken: ReadonlySet<string>, likes: ReadonlyArray<string>, count: number): ReadonlyArray<ReadonlyArray<string>> {
  const names = new Set(taken);
  const skips = new Map<string, number>();
  const stems = likes.map(readStem);
  const alone = new Map<number, ReadonlySet<INameStem>>();
  let number = 1;

  /**
   * @description
   * List the stems no other is the same as before a number
   *
   * @param digits - How many digits the number has
   * @returns The stems
   */
  const listAlone = (digits: number): ReadonlySet<INameStem> => {
    const known = alone.get(digits);

    if (known !== undefined) {
      return known;
    }

    const words = stems.map(({ base }) => base.slice(0, MAX_NAME_LENGTH - digits));
    const uses = new Map<string, number>();

    words.forEach(word => uses.set(word, (uses.get(word) ?? 0) + 1));

    const found = new Set(stems.filter((_, index) => uses.get(words[index] ?? "") === 1));

    alone.set(digits, found);

    return found;
  };

  /**
   * @description
   * Find the next number that is free behind every stem that no other is the same as.
   * One that was not free for an earlier copy is not for a later one, so the search goes on from there.
   *
   * @returns The stems
   */
  const findNumber = (): ReadonlySet<INameStem> => {
    for (;;) {
      const free = listAlone(String(number).length);
      const least = [...free].reduce((most, { next }) => Math.max(most, next), number);

      if (least === number && ![...free].some(({ base }) => names.has(toNumberedName(base, number)))) {
        return free;
      }

      number = Math.max(least, number + 1);
    }
  };

  return Array.from({ length: count }, () => {
    const numbered = findNumber();
    const given = stems.map(stem => numbered.has(stem) ? toNumberedName(stem.base, number) : null);

    given.forEach(name => name !== null && names.add(name));

    return given.map((name, index) => {
      const next = name ?? findFreeName(names, likes[index], skips);

      names.add(next);

      return next;
    });
  });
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
