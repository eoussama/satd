import type { TNullable } from "@eoussama/core";
import type { IColoredText, IFontBuffer, ITextShade, TTextColor } from "@satd/layout";
import type { ITextDraw, TColor } from "@satd/model";

import type { TWordColor } from "../enums/word-color.enum.ts";
import type { TTextRange } from "../types/typing.type.ts";
import type { IGivenWords, IWordColors } from "../types/words.type.ts";

import { isDefined } from "@eoussama/core";
import { t } from "@satd/language";
import { colorText, EColoringProblem, ELayoutKind, EMPTY_FONT_BUFFER, ETextColor, findShade, getNextShade, isSameShade, listLetterColors, toShadeColor } from "@satd/layout";
import { MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH, toChannels } from "@satd/model";
import { GIVEN_WORDS, NO_OWN_TITLE, REST_NOTES, STRAY_NOTE } from "../consts/words.const.ts";
import { EWordColor } from "../enums/word-color.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findSentEnd } from "../textdraw/sent.helper.ts";



/*
 * What the row of dots shows of the words that are selected in a text, and what a dot makes of the text. The codes are written by @satd/layout, which asks
 * the lines of the game for the color of each letter. Here it is told of the TextDraw as the editor has it: on the target screen, in the letters that are known,
 * after the TextDraws that are drawn before it, and without the spaces at its end, which are not sent.
 */

/**
 * @description
 * What is tried to see what becomes of what comes after the words: that is the same for each color
 */
const TRIAL: ITextShade = { color: ETextColor.RED, lighter: 0 };

/**
 * @description
 * Give some words of a text a shade, on the screen as it is
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param shade - The shade, or null for the color of the text
 * @returns What came of it, with what the text has at its end and is not sent
 */
function giveShade(textdraw: ITextDraw, part: TTextRange, shade: TNullable<ITextShade>): IColoredText {
  const { data, screen } = readScreenLayout();
  const sent = findSentEnd(textdraw.text);
  const [start, end] = part;
  const colored = colorText({ ...textdraw, text: textdraw.text.slice(0, sent) }, [Math.min(start, sent), Math.min(end, sent)], shade, data, screen, readBuffer(textdraw));

  return { ...colored, text: `${colored.text}${textdraw.text.slice(sent)}`, end: colored.end + Math.max(0, end - sent) };
}

/**
 * @description
 * Read what the font buffer of the game holds as it comes to a text, which tells whether a line hands its color on to the next
 *
 * @param textdraw - The TextDraw
 * @returns The buffer
 */
function readBuffer(textdraw: ITextDraw): IFontBuffer {
  const layout = readScreenLayout().layouts.get(textdraw.id);

  return (layout?.kind === ELayoutKind.TEXT ? layout.lines[0]?.buffer : null) ?? EMPTY_FONT_BUFFER;
}

/**
 * @description
 * List the colors the letters of some words have
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @returns The colors, one for each letter, or none where the game shows nothing of the text
 */
function listWordColors(textdraw: ITextDraw, part: TTextRange): ReadonlyArray<TColor> {
  const { data, screen } = readScreenLayout();
  const colors = listLetterColors({ ...textdraw, text: textdraw.text.slice(0, findSentEnd(textdraw.text)) }, data, screen, readBuffer(textdraw));

  return (colors ?? []).slice(...part).filter(isDefined);
}

/**
 * @description
 * Tell the one color some words have. At the start of a line that wrapped the game has not every shade, so words with another one there are still said to have
 * the one they were given, where giving them that again would change nothing.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param colors - The colors their letters have
 * @returns The color, or null where they have several or none shows
 */
function findWordColor(textdraw: ITextDraw, part: TTextRange, colors: ReadonlyArray<TColor>): TNullable<TColor> {
  const [first = null, ...others] = Array.from(new Set(colors));

  return others.length === 0 ? first : colors.find((color, index) => colors.indexOf(color) === index && isGiven(textdraw, part, color)) ?? null;
}

/**
 * @description
 * Tell which dot the color of some words is. The color of the text is that of the text, whichever of the others it is as well.
 *
 * @param textdraw - The TextDraw
 * @param color - The color they have, or null where they have several
 * @returns The dot, or null where none is
 */
function findDot(textdraw: ITextDraw, color: TNullable<TColor>): TNullable<TWordColor> {
  if (color === null) {
    return null;
  }

  return isSameShade(color, textdraw.color) ? EWordColor.OWN : findShade(color)?.color ?? null;
}

/**
 * @description
 * Check if some words were given a color, whatever the game makes of it
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param color - The color
 * @returns True if giving it to them changes nothing, false otherwise
 */
function isGiven(textdraw: ITextDraw, part: TTextRange, color: TColor): boolean {
  const shade = findShade(color);

  return shade !== null && shade.lighter > 0 && giveShade(textdraw, part, shade).text === textdraw.text;
}

/**
 * @description
 * Check if any of some words have a color once they were given it: a word that starts a line has not every lighter color, and got the nearest there is
 *
 * @param textdraw - The TextDraw
 * @param colored - What came of giving it
 * @param color - The color
 * @returns True if a letter of theirs has it, false otherwise
 */
function isReached(textdraw: ITextDraw, colored: IColoredText, color: TColor): boolean {
  return listWordColors({ ...textdraw, text: colored.text }, [colored.start, colored.end]).some(drawn => isSameShade(drawn, color));
}

/**
 * @description
 * Check if some words can have the color of their text. One that no code writes is gone for good once a code gave another before them.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @returns True if they can, false otherwise
 */
function canHaveOwn(textdraw: ITextDraw, part: TTextRange): boolean {
  const own = findShade(textdraw.color);

  // White and pure white are to be had everywhere, as is every color that is not made lighter.
  if (own !== null && (own.lighter === 0 || own.color === ETextColor.WHITE)) {
    return true;
  }

  const colored = giveShade(textdraw, part, null);

  return colored.problem === null ? isReached(textdraw, colored, textdraw.color) : colored.problem !== EColoringProblem.NO_WAY_BACK;
}

/**
 * @description
 * What came of giving some words the shade that a dot has next for them
 */
interface INextShade {

  /**
   * @description
   * The shade
   */
  readonly shade: ITextShade;

  /**
   * @description
   * What came of it
   */
  readonly colored: IColoredText;
}

/**
 * @description
 * Give some words the next shade of a color. One that none of them can have where they stand, as a word that starts a line has not every lighter color,
 * is passed by: a press that changes nothing would be the same press for good.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param dot - The color
 * @param current - The color they have, or null where they have several
 * @returns The shade, and what came of it
 */
function giveNextShade(textdraw: ITextDraw, part: TTextRange, dot: TTextColor, current: TNullable<TColor>): INextShade {
  const shade = getNextShade(dot, current);
  const colored = giveShade(textdraw, part, shade);
  const color = toShadeColor(shade);

  // Every word can have the color itself, so this comes to an end.
  return shade.lighter === 0 || colored.problem !== null || isReached(textdraw, colored, color)
    ? { shade, colored }
    : giveNextShade(textdraw, part, dot, color);
}

/**
 * @description
 * Check if a letter outside of some words can lose its shade with one of the dots, for the line it is on. Only lighter colors are not to be had everywhere,
 * and only where a line starts.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param color - The color they have, or null where they have several
 * @returns True if one can, false otherwise
 */
function canStray(textdraw: ITextDraw, part: TTextRange, color: TNullable<TColor>): boolean {
  const own = findShade(textdraw.color);
  const layout = readScreenLayout().layouts.get(textdraw.id);
  const isLighter = own !== null && own.lighter > 0 && own.color !== ETextColor.WHITE;

  return (isLighter || /~h/i.test(textdraw.text)) && layout?.kind === ELayoutKind.TEXT && layout.lines.length > 1
    && Object.values(ETextColor).some(dot => giveNextShade(textdraw, part, dot, color).colored.hasStrays);
}

/**
 * @description
 * Say why some words were not given a color
 *
 * @param colored - What came of it
 * @returns The reason
 */
function describeProblem(colored: Pick<IColoredText, "length" | "problem">): string {
  const { length, problem } = colored;

  switch (problem) {
    case EColoringProblem.LOOSE_TILDE:
      return t("common.aBeginsACodeAndNeedsAnotherTo");

    case EColoringProblem.TOO_LONG:
      return t("words.thatWouldBeLengthCharactersAndThe", { length, maxTextLength: MAX_TEXT_LENGTH });

    case EColoringProblem.TOO_LONG_WITH_KEY:
      return t("words.thatWouldBeLengthCharactersAndWith", { length, maxKeyTokenTextLength: MAX_KEY_TOKEN_TEXT_LENGTH });

    case EColoringProblem.NO_WAY_BACK:
      return NO_OWN_TITLE;

    default:
      return t("words.theGameWouldLoseSomeOfThe");
  }
}

/**
 * @description
 * Read what the row of dots shows of the words that are selected in a text
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @returns What it shows, or null where nothing that is selected is drawn as a letter and there is nothing to color
 */
export function readWordColors(textdraw: ITextDraw, part: TTextRange): TNullable<IWordColors> {
  const colors = listWordColors(textdraw, part);
  const isLasting = colors.length > 0 && findShade(textdraw.color) !== null;
  // What comes after the words has its color back wherever a code writes that of the text, as most do. Only another one has to be tried.
  const tried = isLasting ? null : giveShade(textdraw, part, TRIAL);
  const problem = tried?.problem ?? null;

  if (problem === EColoringProblem.NO_LETTER) {
    return null;
  }

  const isBlocked = problem === EColoringProblem.LOOSE_TILDE;
  const color = findWordColor(textdraw, part, colors);
  const on = findDot(textdraw, color);
  const shade = color === null || on === EWordColor.OWN ? null : findShade(color);
  const rest = tried?.rest ?? null;
  const warning = rest !== null ? REST_NOTES[rest.color][rest.lighter > 0 ? 1 : 0] : !isBlocked && canStray(textdraw, part, color) ? STRAY_NOTE : null;

  return {
    own: textdraw.color,
    on,
    shade,
    hasLighter: shade !== null && !isBlocked && giveNextShade(textdraw, part, shade.color, toShadeColor({ ...shade, lighter: 0 })).shade.lighter > 0,
    hasOwn: !isBlocked && canHaveOwn(textdraw, part),
    note: tried !== null && isBlocked ? describeProblem(tried) : warning,
    isBlocked,
  };
}

/**
 * @description
 * Give the words that are selected in a text the color of a dot, or the next lighter shade of it where they have it already.
 * White that the text has by itself is white already as well: a dot always does something.
 *
 * @param textdraw - The TextDraw
 * @param part - Where the words start and end in its text
 * @param dot - The dot
 * @returns The text with the words in that color, or why they do not have it
 */
export function giveWordColor(textdraw: ITextDraw, part: TTextRange, dot: TWordColor): IGivenWords {
  const current = findWordColor(textdraw, part, listWordColors(textdraw, part));
  const wasOn = findDot(textdraw, current) === dot;
  const { colored, shade } = dot === EWordColor.OWN ? { colored: giveShade(textdraw, part, null), shade: null } : giveNextShade(textdraw, part, dot, current);
  const { end, problem, start, text } = colored;

  return problem === null
    ? { text, start, end, wasOn, said: GIVEN_WORDS[dot][(shade?.lighter ?? 0) > 0 ? 1 : 0] }
    : { text: null, start: part[0], end: part[1], wasOn, said: describeProblem(colored) };
}

/**
 * @description
 * Tell the color a dot is drawn in: the shade of it that is on, or the color itself
 *
 * @param dot - The dot
 * @param colors - What the row shows
 * @returns The color, which is solid: a dot says which color it is, and not how much of it shows
 */
export function getDotColor(dot: TWordColor, colors: Pick<IWordColors, "on" | "own" | "shade">): TColor {
  const { on, own, shade } = colors;

  return dot === EWordColor.OWN ? (own | 0xFF) >>> 0 : toShadeColor(on === dot && shade !== null ? shade : { color: dot, lighter: 0 });
}

/**
 * @description
 * Tell whether a line over a color has to be dark to be seen
 *
 * @param color - The color, of which the alpha does not count
 * @returns True if it has to be, false if it has to be light
 */
export function isLight(color: TColor): boolean {
  const { blue, green, red } = toChannels(color);

  // How much of the light of a screen comes from each of the three.
  return red * 0.299 + green * 0.587 + blue * 0.114 > 128;
}
