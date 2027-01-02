import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TColor } from "@satd/model";

import type { TColoringProblem } from "../enums/index.ts";
import type { IColoredText, IFontBuffer, IFontState, ILineSpan, IScreen, ITextShade } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { encodeText, getGlyph, TILDE_BYTE } from "@satd/fonts";
import { MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH, MAX_TILDE_CODE_LENGTH } from "@satd/model";

import { DEFAULT_KEY_NAMES, EMPTY_FONT_BUFFER, LIGHTER_TOKEN } from "../consts/index.ts";
import { EColoringProblem, ETokenKind } from "../enums/index.ts";
import { toFontState } from "./font-state.helper.ts";
import { insertKeyNames } from "./key.helper.ts";
import { breakLines } from "./line.helper.ts";
import { toTextPosition } from "./screen.helper.ts";
import { findNearestShade, findShade, getShadeDistance, isSameShade, toLighter, toShadeColor, writeShade } from "./shade.helper.ts";
import { checkText } from "./text.helper.ts";
import { applyToken, parseToken } from "./token.helper.ts";
import { listCodes, toBytePlaces } from "./trace.helper.ts";



// A part of a text is given a color by the tokens around it, and every other letter is to keep the color it had.
// Which color a letter has is not told by the tokens before it alone. Where a line ends the game puts the last token of a color back at the start
// of the next one, and a lighter token makes the color lighter once more there; an outlined line hands no color on.
// See "Colors across lines" in docs/rendering/tokens.md. So nothing of that is told here a second time: the lines are broken as ever,
// each letter is asked for its color, and a token is written where that is another than it is to be.

/**
 * @description
 * How many times the letters are gone through at the most. A token within a word can take the letters before it to another line, and with that to another color.
 */
const MOST_ROUNDS = 4;

/**
 * @description
 * The most lighter tokens it takes from any color to the last one that is still told from white
 */
const MOST_LIGHTER = 8;

/**
 * @description
 * The lighter token
 */
const LIGHTER = `~${LIGHTER_TOKEN}~`;

/**
 * @description
 * What stands in a text by itself: a letter, a blank, or something that is no letter
 */
interface IUnit {

  /**
   * @description
   * The place it starts at
   */
  readonly start: number;

  /**
   * @description
   * The place right after it
   */
  readonly end: number;

  /**
   * @description
   * Whether it is a letter, a digit or a sign the font has something for
   */
  readonly isLetter: boolean;

  /**
   * @description
   * Whether it is a token that changes the color
   */
  readonly isColor: boolean;
}

/**
 * @description
 * A text while tokens are taken out of it and written into it, with what comes of each change
 */
interface IDraft {

  /**
   * @description
   * Read the text as it is by now
   *
   * @returns The text
   */
  readonly readText: () => string;

  /**
   * @description
   * Read where something that stood in the text from the start is by now
   *
   * @param unit - Its number among what stands in the text
   * @returns The place, after what is written before it
   */
  readonly readPlace: (unit: number) => number;

  /**
   * @description
   * Read the color the game draws a letter in by now
   *
   * @param unit - Its number among what stands in the text
   * @returns The color, or null for a letter the game does not draw
   */
  readonly readColor: (unit: number) => TNullable<TColor>;

  /**
   * @description
   * Check if the game draws every letter it drew at first
   *
   * @returns True if it does, false where the tokens as they are have it lose some
   */
  readonly isWhole: () => boolean;

  /**
   * @description
   * Write some tokens right before a letter, in place of those that were written there
   *
   * @param unit - Its number among what stands in the text
   * @param tokens - The tokens, or nothing for none
   */
  readonly write: (unit: number, tokens: string) => void;

  /**
   * @description
   * Check if something is written before a letter
   *
   * @param unit - Its number among what stands in the text
   * @returns True if some tokens are, false otherwise
   */
  readonly isWritten: (unit: number) => boolean;

  /**
   * @description
   * Take something out of the text
   *
   * @param units - What is taken out, by its number among what stands in the text
   */
  readonly drop: (units: ReadonlyArray<number>) => void;

  /**
   * @description
   * Check if something is still in the text
   *
   * @param unit - Its number among what stands in the text
   * @returns True if it is, false if it was taken out
   */
  readonly holds: (unit: number) => boolean;

  /**
   * @description
   * Check if every letter has the color it has without what is written before one of them, or without some tokens that were there
   *
   * @param unit - The letter, by its number among what stands in the text
   * @param tokens - The tokens that were there, none unless given
   * @returns True if all of that changes nothing, false otherwise
   */
  readonly isIdle: (unit: number, tokens?: ReadonlyArray<number>) => boolean;
}

/**
 * @description
 * Take a text apart into what stands in it
 *
 * @param text - The text
 * @param state - The state of the font code
 * @returns What stands in it, from its start on
 */
function listUnits(text: string, state: IFontState): Array<IUnit> {
  const units: Array<IUnit> = [];

  const addLetters = (from: number, to: number): void => {
    // What is no code has one byte for each place.
    encodeText(text.slice(from, to)).bytes.forEach((byte, index) => {
      const isLetter = byte !== TILDE_BYTE && isDefined(state.source) && isDefined(getGlyph(state.source, byte).cell);

      units.push({ start: from + index, end: from + index + 1, isLetter, isColor: false });
    });
  };

  const last = listCodes(text).reduce((from, { end, kind, start }) => {
    addLetters(from, start);
    units.push({ start, end, isLetter: false, isColor: kind === ETokenKind.COLOR || kind === ETokenKind.LIGHTER });

    return end;
  }, 0);

  addLetters(last, text.length);

  return units;
}

/**
 * @description
 * Check if a text has a token that stands for a key, for which the client has the game put the names of keys in
 *
 * @param text - The text
 * @returns True if it has one, however long it is, false otherwise
 */
function holdsKey(text: string): boolean {
  return listCodes(text).some(({ start }) => /^~k/i.test(text.slice(start, start + 2)));
}

/**
 * @description
 * Tell the color the game draws each letter of a text in
 *
 * @param text - The text, whether or not the client takes one as long
 * @param textdraw - The TextDraw it is to be the text of
 * @param state - The state of the font code
 * @param buffer - The game's font buffer, as the text finds it
 * @returns The color at each place of the text that is drawn by itself, and null at a place the game draws nothing of.
 * What stands at a place within a token says nothing.
 */
function paintText(text: string, textdraw: ITextDraw, state: IFontState, buffer: IFontBuffer): Array<TNullable<TColor>> {
  const { bytes } = encodeText(text);
  const named: Array<number> = [];
  const isNamed = holdsKey(text);
  const printed = isNamed ? insertKeyNames(bytes, state.keyNames, named) : bytes;
  const colors: Array<TNullable<TColor>> = Array.from<null>({ length: printed.length }).fill(null);
  const spans: Array<ILineSpan> = [];

  breakLines(state, printed, toTextPosition(textdraw.position, state.screen), buffer, undefined, spans).forEach((line, index) => {
    const { restored = 0, start = 0 } = spans[index] ?? {};
    let { color } = line;
    let place = 0;

    while (place < line.bytes.length) {
      const token = line.bytes[place] === TILDE_BYTE ? parseToken(line.bytes, place) : null;

      if (isNil(token)) {
        colors[start + place - restored] = color;
      }

      color = isNil(token) ? color : applyToken(color, token);
      place = token?.end ?? place + 1;
    }
  });

  return toBytePlaces(text).slice(0, -1).map(place => colors[isNamed ? named[place] ?? -1 : place] ?? null);
}

/**
 * @description
 * Tell the color the game draws each letter of a text in, from line to line
 *
 * @param textdraw - The TextDraw
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param buffer - The game's font buffer, as the text finds it
 * @returns For each place of the text the color of the letter there, or null where there is none, as in a token and at a blank. It is null altogether
 * for a sprite, for a model preview, and for a text the client does not take or puts a message in place of.
 */
export function listLetterColors(textdraw: ITextDraw, data: IFontData, screen: IScreen, buffer: IFontBuffer = EMPTY_FONT_BUFFER): TNullable<ReadonlyArray<TNullable<TColor>>> {
  const { text } = textdraw;
  const state = toFontState(textdraw, data, screen, DEFAULT_KEY_NAMES);
  const { bytes } = encodeText(text);

  if (isNil(state) || checkText(bytes).bytes !== bytes) {
    return null;
  }

  const painted = paintText(text, textdraw, state, buffer);
  const letters = new Set(listUnits(text, state).flatMap(({ isLetter, start }) => isLetter ? [start] : []));

  return painted.map((color, place) => letters.has(place) ? color : null);
}

/**
 * @description
 * Check if the client pairs all the tildes of a text, however long the text is
 *
 * @param text - The text
 * @returns True if it does, false where it would show an error in place of the text
 */
function isPaired(text: string): boolean {
  const { bytes } = encodeText(text);
  const tildes = bytes.flatMap((byte, place) => byte === TILDE_BYTE ? [place] : []);

  return tildes.length % 2 === 0 && tildes.every((place, index) => index % 2 === 0 || place - (tildes[index - 1] ?? 0) - 1 <= MAX_TILDE_CODE_LENGTH);
}

/**
 * @description
 * A text as it was put together, where what stood in it from the start is, and the color at each place
 */
interface IPainted {

  /**
   * @description
   * The text
   */
  readonly text: string;

  /**
   * @description
   * Where each thing that stood in the text from the start is in it
   */
  readonly places: ReadonlyArray<number>;

  /**
   * @description
   * The color the game draws the letter at each place in
   */
  readonly colors: ReadonlyArray<TNullable<TColor>>;
}

/**
 * @description
 * Begin to change the tokens of a text
 *
 * @param units - What stands in the text
 * @param textdraw - The TextDraw
 * @param state - The state of the font code
 * @param buffer - The game's font buffer, as the text finds it
 * @returns The text, for tokens to be taken out of and written into
 */
function createDraft(units: ReadonlyArray<IUnit>, textdraw: ITextDraw, state: IFontState, buffer: IFontBuffer): IDraft {
  const dropped = new Set<number>();
  const written = new Map<number, string>();
  let known: TNullable<IPainted> = null;

  /**
   * @description
   * Put the text together as it is by now, and have it painted
   *
   * @param bare - The letter before which nothing is written, by its number among what stands in the text, or null for none
   * @param without - What is left out of it besides
   * @returns What came of it
   */
  const put = (bare: TNullable<number> = null, without: ReadonlyArray<number> = []): IPainted => {
    const places: Array<number> = [];
    let text = "";

    units.forEach(({ end, start }, unit) => {
      text += unit === bare ? "" : written.get(unit) ?? "";
      places.push(text.length);
      text += dropped.has(unit) || without.includes(unit) ? "" : textdraw.text.slice(start, end);
    });

    return { text, places, colors: paintText(text, textdraw, state, buffer) };
  };

  // It is asked for many times between two changes, and painted once.
  const read = (): IPainted => known ??= put();

  const readPlace = (unit: number): number => read().places[unit] ?? 0;
  const readColor = (unit: number): TNullable<TColor> => read().colors[readPlace(unit)] ?? null;
  const drawn = units.flatMap(({ isLetter }, unit) => isLetter && isDefined(readColor(unit)) ? [unit] : []);

  return {
    readText: () => read().text,
    readPlace,
    readColor,
    isWhole: () => drawn.every(unit => isDefined(readColor(unit))),

    write(unit: number, tokens: string): void {
      known = (written.get(unit) ?? "") === tokens ? known : null;
      written.set(unit, tokens);
    },

    isWritten: unit => (written.get(unit) ?? "") !== "",

    drop(found: ReadonlyArray<number>): void {
      known = found.length === 0 ? known : null;
      found.forEach(unit => dropped.add(unit));
    },

    holds: unit => !dropped.has(unit),

    isIdle(bare: number, tokens: ReadonlyArray<number> = []): boolean {
      const { colors, places } = put(bare, tokens);

      return units.every(({ isLetter }, unit) => !isLetter || (colors[places[unit] ?? -1] ?? null) === readColor(unit));
    },
  };
}

/**
 * @description
 * Count the lighter tokens that lead from a color to another
 *
 * @param found - The color there is
 * @param wanted - The color there is to be
 * @returns How many it takes, or null where none lead there
 */
function countLighter(found: TColor, wanted: TColor): TNullable<number> {
  let color = found;

  for (let count = 0; count <= MOST_LIGHTER; count++) {
    if (isSameShade(color, wanted)) {
      return count;
    }

    color = toLighter(color);
  }

  return null;
}

/**
 * @description
 * List what can be written before a letter for it to have a color, what is shortest first: nothing, lighter tokens alone, and the color itself.
 * Where a line ends right there the game applies the last lighter token once more at the start of the next one, or begins that in another color,
 * so one more and one less are ways as well, and so are one alone and the plain color, which is the nearest the game has there for some.
 *
 * @param found - The color the letter has with nothing written there
 * @param wanted - The color it is to have
 * @returns What can be written
 */
function listWays(found: TColor, wanted: TColor): ReadonlyArray<string> {
  const shade = findShade(wanted);
  const shades = isNil(shade) ? [] : [0, shade.lighter - 1, shade.lighter, shade.lighter + 1].filter(lighter => lighter >= 0).map(lighter => writeShade({ ...shade, lighter }));
  const ways = new Set(["", LIGHTER, LIGHTER.repeat(countLighter(found, wanted) ?? 0), ...shades]);

  return Array.from(ways).sort((first, second) => first.length - second.length);
}

/**
 * @description
 * Write before a letter what brings it nearest to a color, and nothing longer than that takes
 *
 * @param draft - The text
 * @param unit - The letter, by its number among what stands in the text
 * @param ways - What can be written, what is shortest first
 * @param wanted - The color
 * @returns How far the letter is from that color then, which is 0 where it has it, or infinitely far where what would give it has the game lose some letters
 */
function writeNearest(draft: IDraft, unit: number, ways: ReadonlyArray<string>, wanted: TColor): number {
  const tried = ways.map((tokens) => {
    draft.write(unit, tokens);

    const got = draft.readColor(unit);

    return { tokens, distance: isNil(got) || !draft.isWhole() ? Infinity : isSameShade(got, wanted) ? 0 : Math.max(Number.EPSILON, getShadeDistance(got, wanted)) };
  });

  const { distance, tokens } = tried.reduce((nearest, next) => next.distance < nearest.distance ? next : nearest);

  draft.write(unit, tokens);

  return distance > 0 && tried.some(way => way.distance === Infinity) ? Infinity : distance;
}

/**
 * @description
 * Give a part of a text a color, by the tokens around it, and leave every other letter the color it has.
 *
 * - The tokens of colors in the part go, and so do those right beside it that are not needed anymore. Every other token stays where it is.
 * - A token is written right before the letter that needs it, and only where the letter would have another color without it. So there is none for blanks alone,
 *   none that changes nothing, and none at the end.
 * - No token gives a text the color of its TextDraw again. Where what comes after the part had that color, and no token writes it, it gets the one
 *   that looks most like it, and the result says so. The part itself can have it back only where no token before it gave another color.
 * - The first word of a line that wrapped cannot have every lighter color: the game makes the last one lighter once more there. It gets the nearest it has,
 *   and where that is a word outside of the part the result says so.
 * - A part that starts within a token starts after it, and one that ends within a token ends before it.
 *
 * What the client does not take is not done. See "Giving a part of a text a color" in docs/rendering/tokens.md.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the part starts and ends in its text
 * @param shade - The color it is to have, or null for that of the TextDraw
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param buffer - The game's font buffer, as the text finds it
 * @returns The text with the part in that color, or as it was with what kept it from that
 */
export function colorText(textdraw: ITextDraw, part: readonly [start: number, end: number], shade: TNullable<ITextShade>, data: IFontData, screen: IScreen, buffer: IFontBuffer = EMPTY_FONT_BUFFER): IColoredText {
  const { text } = textdraw;
  const state = toFontState(textdraw, data, screen, DEFAULT_KEY_NAMES);

  const refuse = (problem: TColoringProblem, length: number = encodeText(text).bytes.length): IColoredText => ({ text, start: part[0], end: part[1], rest: null, hasStrays: false, problem, length });

  if (isNil(state)) {
    return refuse(EColoringProblem.NO_LETTER);
  }

  if (!isPaired(text)) {
    return refuse(EColoringProblem.LOOSE_TILDE);
  }

  const units = listUnits(text, state);
  const inside = new Set(units.flatMap(({ end, start }, unit) => start >= part[0] && end <= part[1] ? [unit] : []));
  const letters = units.flatMap(({ isLetter }, unit) => isLetter ? [unit] : []);
  const original = createDraft(units, textdraw, state, buffer);
  const draft = createDraft(units, textdraw, state, buffer);
  const had = letters.map(draft.readColor);
  const first = letters.findIndex(unit => inside.has(unit));
  const last = letters.findLastIndex(unit => inside.has(unit));

  if (!letters.some((unit, order) => inside.has(unit) && isDefined(had[order]))) {
    return refuse(EColoringProblem.NO_LETTER);
  }

  const wanted = isNil(shade) ? textdraw.color : toShadeColor(shade);
  // What the colors that no token writes turned to, where the text does not have them anymore.
  const turned = new Map<TColor, TColor>();
  // What is as near to its color as the game has one where it stands. That can be another place once more is written.
  const settled = new Set<number>();
  let rest: TNullable<ITextShade> = null;
  let before = "";

  /**
   * @description
   * Tell the color a letter is to have
   *
   * @param order - Which of the letters it is, counted from 0
   * @returns The color, or null for one the game never drew
   */
  const readGoal = (order: number): TNullable<TColor> => order >= first && order <= last ? wanted : had[order] ?? null;

  /**
   * @description
   * List the tokens of colors that are there between a letter and the one before it
   *
   * @param order - Which of the letters it is, counted from 0, or the number of letters for what stands after the last one
   * @returns The tokens, by their number among what stands in the text
   */
  const listBefore = (order: number): Array<number> => {
    const from = (letters[order - 1] ?? -1) + 1;
    const between = Array.from({ length: (letters[order] ?? units.length) - from }, (_, step) => from + step);

    return between.filter(unit => units[unit]?.isColor === true && draft.holds(unit));
  };

  const isRight = (order: number): boolean => {
    const [goal, color] = [readGoal(order), draft.readColor(letters[order] ?? -1)];

    return isNil(goal) || isNil(color) || isSameShade(goal, color) || (turned.has(goal) && isSameShade(turned.get(goal) ?? goal, color));
  };

  /**
   * @description
   * Leave a letter as it is that the game has no such color for where it stands, and what follows it in its word with it: a token within the word would part it
   *
   * @param order - Which of the letters it is, counted from 0
   */
  const settleWord = (order: number): void => {
    const goal = readGoal(order);

    for (let next = order; (letters[next] ?? -1) - next === (letters[order] ?? 0) - order && readGoal(next) === goal; next++) {
      settled.add(next);
    }
  };

  // Those in the part, and those between it and the letters beside it. What of them is needed is written again.
  for (let order = first; order <= last + 1; order++) {
    const found = listBefore(order);

    // With none at its end a text can end in a space, for which the game draws nothing of its last line.
    if (order < letters.length || draft.isIdle(units.length, found)) {
      draft.drop(found);
    }
  }

  for (let round = 0; round < MOST_ROUNDS && draft.readText() !== before; round++) {
    before = draft.readText();
    settled.clear();

    for (const [order, unit] of letters.entries()) {
      if (settled.has(order) || isRight(order)) {
        continue;
      }

      draft.drop(listBefore(order));
      draft.write(unit, "");

      const [goal, color] = [readGoal(order), draft.readColor(unit)];

      if (isNil(goal) || isNil(color) || isRight(order)) {
        continue;
      }

      let distance = writeNearest(draft, unit, listWays(color, goal), goal);

      if (distance > 0 && isNil(findShade(goal)) && isNil(countLighter(color, goal))) {
        if (order >= first && order <= last) {
          return refuse(EColoringProblem.NO_WAY_BACK);
        }

        const nearest = findNearestShade(goal);
        const aim = toShadeColor(nearest);

        rest ??= nearest;
        turned.set(goal, aim);
        distance = writeNearest(draft, unit, listWays(color, aim), aim);
      }

      if (distance === Infinity) {
        return refuse(EColoringProblem.LOST_LETTER);
      }

      if (distance > 0) {
        settleWord(order);
      }
    }
  }

  // What was needed can have nothing to change anymore, as where the rest turned to the color that follows it. What never had is left alone.
  for (const [order, unit] of letters.entries()) {
    const [now, then] = [draft.readColor(letters[order - 1] ?? -1), had[order - 1] ?? null];
    const isAfterOther = isDefined(now) && isDefined(then) && !isSameShade(now, then);
    const found = listBefore(order);

    if (draft.isWritten(unit) && draft.isIdle(unit)) {
      draft.write(unit, "");
    }

    // All of them at once, or else each by itself: behind a yellow that is new ~y~~h~ needs its second one alone.
    for (const tokens of isAfterOther && found.length > 1 ? [found, ...found.map(token => [token])] : [found]) {
      if (tokens.length > 0 && tokens.every(draft.holds) && draft.isIdle(unit, tokens) && !original.isIdle(unit, tokens)) {
        draft.drop(tokens);
      }
    }
  }

  const colored = draft.readText();
  const { length } = encodeText(colored).bytes;

  if (length > MAX_TEXT_LENGTH) {
    return refuse(EColoringProblem.TOO_LONG, length);
  }

  if (holdsKey(text) && length > MAX_KEY_TOKEN_TEXT_LENGTH) {
    return refuse(EColoringProblem.TOO_LONG_WITH_KEY, length);
  }

  if (!draft.isWhole()) {
    return refuse(EColoringProblem.LOST_LETTER);
  }

  const kept = Array.from(inside).filter(draft.holds);
  const [from = 0, to = from] = [kept[0], kept.at(-1)];

  return {
    text: colored,
    start: draft.readPlace(from),
    end: draft.readPlace(to) + (units[to]?.end ?? 0) - (units[to]?.start ?? 0),
    rest,
    hasStrays: letters.some((_, order) => (order < first || order > last) && !isRight(order)),
    problem: null,
    length,
  };
}
