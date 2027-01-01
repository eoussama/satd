import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TColor, TTextDrawInit } from "@satd/model";

import type { TTextColor } from "../../src/enums/text-color.enum.ts";
import type { IColoredText } from "../../src/types/colored-text.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";
import type { ITextShade } from "../../src/types/text-shade.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EColoringProblem } from "../../src/enums/coloring-problem.enum.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { ETextColor } from "../../src/enums/text-color.enum.ts";
import { ETokenKind } from "../../src/enums/token-kind.enum.ts";
import { colorText, listLetterColors } from "../../src/helpers/coloring.helper.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { findNearestShade, findShade, isSameShade, listShades, toShadeColor, writeShade } from "../../src/helpers/shade.helper.ts";
import { listCodes } from "../../src/helpers/trace.helper.ts";
import { createRandom, FONT_DATA, pick, randomFontBuffer } from "../builders/random.builder.ts";



/**
 * @description
 * The screen the texts of the tests stand on
 */
const SCREEN: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * A gold no token can write
 */
const GOLD: TColor = 0xF2C14EFF;

/**
 * @description
 * What a text starts with: white, which ~w~ writes
 */
const WHITE: TColor = 0xE1E1E1FF;

/**
 * @description
 * Make a text in the middle of the screen that is too wide for no line, unless told otherwise
 *
 * @param text - What it says
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function makeText(text: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "a", text, position: { x: 20, y: 100 }, letterSize: { x: 0.3, y: 1 }, textSize: { x: 1280, y: 1280 }, color: WHITE, ...init });
}

/**
 * @description
 * Write a text with its part between brackets, which are in none of the texts here
 *
 * @param colored - The text
 * @returns What it says
 */
function mark(colored: IColoredText): string {
  const { end, start, text } = colored;

  return `${text.slice(0, start)}[${text.slice(start, end)}]${text.slice(end)}`;
}

/**
 * @description
 * Color the part of a text that stands between brackets
 *
 * @param marked - The text
 * @param color - The color, or null for that of the TextDraw
 * @param lighter - How many times lighter it is
 * @param init - Whatever differs from the text the tests are about
 * @returns What came of it
 */
function run(marked: string, color: TNullable<TTextColor>, lighter: number = 0, init: Partial<TTextDrawInit> = {}): IColoredText {
  const start = marked.indexOf("[");
  const end = marked.indexOf("]") - 1;

  return colorText(makeText(marked.replace(/[[\]]/g, ""), init), [start, end], color === null ? null : { color, lighter }, APPROXIMATE_FONT_DATA, SCREEN);
}

/**
 * @description
 * Color the part of a text that stands between brackets, and write what comes of it
 *
 * @param marked - The text
 * @param color - The color, or null for that of the TextDraw
 * @param lighter - How many times lighter it is
 * @param init - Whatever differs from the text the tests are about
 * @returns The text, with the part between brackets
 */
function color(marked: string, color: TNullable<TTextColor>, lighter: number = 0, init: Partial<TTextDrawInit> = {}): string {
  const colored = run(marked, color, lighter, init);

  expect(colored.problem).toBeNull();

  return mark(colored);
}

describe("colorText", () => {
  it("should write the color before the part, and white again before what comes after it", () => {
    expect(color("one [two] three", ETextColor.YELLOW)).toBe("one ~y~[two] ~w~three");
  });

  it("should write nothing more where nothing comes after the part, or blanks alone", () => {
    expect(color("one [two]", ETextColor.RED)).toBe("one ~r~[two]");
    expect(color("one [two] _", ETextColor.RED)).toBe("one ~r~[two] _");
    expect(color("one [two]~n~", ETextColor.RED)).toBe("one ~r~[two]~n~");
  });

  it("should leave a color at the end of a text where that would end in a space without it, for which the game loses its last line", () => {
    expect(color("[one two] ~b~", ETextColor.RED)).toBe("~r~[one two] ~b~");
    expect(color("one [two ~b~]", ETextColor.RED)).toBe("one ~r~[two ~b~]");
    expect(color("[one two]~b~", ETextColor.RED)).toBe("~r~[one two]");
  });

  it("should write nothing more where what comes after starts with a color of its own", () => {
    expect(color("one [two] ~g~three", ETextColor.RED)).toBe("one ~r~[two] ~g~three");
    expect(color("one [two]~n~~g~three", ETextColor.RED, 0, { color: GOLD })).toBe("one ~r~[two]~n~~g~three");
  });

  it("should write a lighter color as the color and a token for each time", () => {
    expect(color("one [two] three", ETextColor.BLUE, 2)).toBe("one ~b~~h~~h~[two] ~w~three");
  });

  it("should make the color lighter that is there, where that is shorter", () => {
    expect(color("~b~one [two]", ETextColor.BLUE, 2)).toBe("~b~one ~h~~h~[two]");
    expect(color("one [two]", ETextColor.WHITE, 1)).toBe("one ~h~[two]");
  });

  it("should take the colors out of the part, and leave everything else in it where it is", () => {
    expect(color("[~r~Item ~w~shop~n~~g~$500 ~u~ ~z~x~k~~PED_JUMPING~] end", ETextColor.BLUE)).toBe("~b~[Item shop~n~$500 ~u~ ~z~x~k~~PED_JUMPING~] ~g~end");
  });

  it("should take out the color that stands right before the part or after it, once it is not needed", () => {
    expect(color("one ~y~[two] ~w~three", null)).toBe("one [two] three");
    expect(color("one [two] ~y~three", ETextColor.YELLOW)).toBe("one ~y~[two] three");
    expect(color("~y~one ~r~[two] ~y~three", ETextColor.YELLOW)).toBe("~y~one [two] three");
  });

  it("should put no color around a blank alone, which a double click takes along", () => {
    expect(color("one [two ]three", ETextColor.RED)).toBe("one ~r~[two ]~w~three");
    expect(color("one[ two] three", ETextColor.RED)).toBe("one[ ~r~two] ~w~three");
  });

  it("should put none between a word and its comma that have one color", () => {
    expect(color("one [two], three", ETextColor.RED)).toBe("one ~r~[two]~w~, three");
    expect(color("one ~r~[two]~w~, three", null)).toBe("one [two], three");
    expect(color("one [two,] three", ETextColor.RED)).toBe("one ~r~[two,] ~w~three");
  });

  it("should give the part the color of the TextDraw again where no token stands before it", () => {
    expect(color("~r~[one] two", null, 0, { color: GOLD })).toBe("[one] ~r~two");
    expect(color("one ~r~[two] ~y~three", null, 0, { color: GOLD })).toBe("one [two] ~y~three");
  });

  it("should write the color of the TextDraw where a token can", () => {
    expect(color("~r~one [two] three", null)).toBe("~r~one ~w~[two] ~r~three");
    expect(color("~r~one [two]", null, 0, { color: 0xFFFFFF80 })).toBe("~r~one ~w~~h~[two]");
    expect(color("~r~one [two]", null, 0, { color: 0xFF252BFF })).toBe("~r~one ~h~[two]");
  });

  it("should not give the part the color of the TextDraw where no token writes it and one stands before the part", () => {
    expect(run("~r~one [two] three", null, 0, { color: GOLD })).toEqual({ text: "~r~one two three", start: 7, end: 10, rest: null, hasStrays: false, problem: EColoringProblem.NO_WAY_BACK, length: 16 });
  });

  it("should give what comes after the color that looks most like its own where no token writes that, all of it, and say so", () => {
    const colored = run("one [two] three~n~four ~g~five", ETextColor.RED, 0, { color: GOLD });

    expect(mark(colored)).toBe("one ~r~[two] ~y~three~n~four ~g~five");
    expect(colored.rest).toEqual({ color: ETextColor.YELLOW, lighter: 0 });
    expect(run("one [two] three", ETextColor.RED, 0, { color: 0xFFFFF0FF }).rest).toEqual({ color: ETextColor.WHITE, lighter: 1 });
  });

  it("should say nothing of the rest where it has its color back or there is none", () => {
    expect(run("one [two] three", ETextColor.RED).rest).toBeNull();
    expect(run("one [two]", ETextColor.RED, 0, { color: GOLD }).rest).toBeNull();
    expect(run("one [two] ~y~three", ETextColor.RED, 0, { color: GOLD }).rest).toBeNull();
    expect(run("one [two] ~u~", ETextColor.RED, 0, { color: GOLD }).rest).toBeNull();
  });

  it("should never part a word that starts a line for a shade the game has not there", () => {
    const init = { position: { x: 60, y: 150 }, letterSize: { x: 0.6, y: 2.4 }, textSize: { x: 260, y: 0 } };

    expect(color("You are wanted by [the] police", ETextColor.PURPLE, 1, init)).toBe("You are wanted by ~p~[the] ~w~police");
    expect(color("You are wanted by [the police]", ETextColor.PURPLE, 1, init)).toBe("You are wanted by ~p~[the ~h~police]");
  });

  it("should say when a letter of the rest has another color for the line it is on, where the game has not its own", () => {
    // The line wraps behind "by". A light red of its own has no token that gives it to the word that starts the next one.
    const init = { color: 0xFF252BFF, position: { x: 60, y: 150 }, letterSize: { x: 0.6, y: 2.4 }, textSize: { x: 260, y: 0 } };

    expect(run("You are [wanted] by the police", ETextColor.GREEN, 0, init)).toMatchObject({ text: "You are ~g~wanted ~r~~h~by the ~r~~h~police", rest: null, hasStrays: true });
    expect(run("You are wanted by the [police]", ETextColor.GREEN, 0, init)).toMatchObject({ rest: null, hasStrays: false });
    expect(run("You are [wanted] by the police", ETextColor.GREEN, 0, { ...init, color: WHITE }).hasStrays).toBe(false);
  });

  it("should put no color twice where the rest turned to the one that follows it", () => {
    expect(color("[one] two ~y~three", ETextColor.RED, 0, { color: GOLD })).toBe("~r~[one] ~y~two three");
  });

  it("should leave out the one of two tokens that says what the rest turned to already", () => {
    expect(color("[one] two ~y~~h~three", ETextColor.RED, 0, { color: GOLD })).toBe("~r~[one] ~y~two ~h~three");
    expect(color("[one] two ~r~~h~three", ETextColor.RED, 0, { color: GOLD })).toBe("~r~[one] ~y~two ~r~~h~three");
  });

  it("should have a lighter token after the part go on giving the color it gave", () => {
    expect(color("Item [shop] ~h~now", ETextColor.RED)).toBe("Item ~r~[shop] ~w~~h~now");
    expect(color("Item ~r~[shop] ~w~~h~now", null)).toBe("Item [shop] ~h~now");
    expect(color("~r~Item [shop] now ~h~then", ETextColor.YELLOW)).toBe("~r~Item ~y~[shop] ~r~now ~h~then");
  });

  it("should start after a token the part starts in, and end before one it ends in", () => {
    const text = "a~r~bc~n~d";
    const colored = colorText(makeText(text), [2, 7], { color: ETextColor.GREEN, lighter: 0 }, APPROXIMATE_FONT_DATA, SCREEN);

    expect(mark(colored)).toBe("a~g~[bc]~n~~r~d");
  });

  it("should do nothing to a part with no letter in it", () => {
    for (const marked of ["one[ ]two", "one[ _ ]two", "[]one", "one ~[r~]two", "[~u~]one", "one[~r~~n~]two", "one [🙂] two"]) {
      const { problem, text } = run(marked, ETextColor.RED);

      expect([text, problem]).toEqual([marked.replace(/[[\]]/g, ""), EColoringProblem.NO_LETTER]);
    }

    expect(colorText(makeText("LD_SPAC:white", { font: EFont.SPRITE }), [0, 5], null, APPROXIMATE_FONT_DATA, SCREEN).problem).toBe(EColoringProblem.NO_LETTER);
  });

  it("should do nothing to a part the game draws no letter of, as in the last line of a text that ends in a space", () => {
    expect(run("one~n~[two] ", ETextColor.RED)).toMatchObject({ text: "one~n~two ", problem: EColoringProblem.NO_LETTER });
    expect(run("[one]~n~two ", ETextColor.RED)).toMatchObject({ text: "~r~one~n~two ", problem: null });
  });

  it("should do nothing to a text with a tilde that has no other, which a token would pair with", () => {
    expect(run("50% ~off [now]", ETextColor.RED)).toMatchObject({ text: "50% ~off now", problem: EColoringProblem.LOOSE_TILDE });
    expect(run(`~${"x".repeat(24)}~ [now]`, ETextColor.RED).problem).toBe(EColoringProblem.LOOSE_TILDE);
  });

  it("should not make a text longer than the game takes one, and say how long it would be", () => {
    const long = "a".repeat(790);

    expect(run(`${long} [two] b`, ETextColor.RED)).toMatchObject({ text: `${long} two b`, start: 791, end: 794, problem: EColoringProblem.TOO_LONG, length: 802 });
    expect(run(`${long} [two]`, ETextColor.RED)).toMatchObject({ problem: null, length: 797 });
    expect(run(`~k~~GO_LEFT~${"a".repeat(240)} [b]`, ETextColor.RED)).toMatchObject({ problem: EColoringProblem.TOO_LONG_WITH_KEY, length: 257 });
    expect(run(`~k~~GO_LEFT~${"a".repeat(238)} [b]`, ETextColor.RED)).toMatchObject({ problem: null, length: 255 });
  });

  it("should not put a k between two tokens in a text with a key in it, where the game would take it for a key", () => {
    expect(run("~k~~GO_LEFT~ ma[k]e", ETextColor.RED)).toMatchObject({ text: "~k~~GO_LEFT~ make", problem: EColoringProblem.LOST_LETTER });
    expect(color("~k~~GO_LEFT~ [make]", ETextColor.RED)).toBe("~k~~GO_LEFT~ ~r~[make]");
    expect(color("ma[k]e", ETextColor.RED)).toBe("ma~r~[k]~w~e");
  });

  describe("over several lines", () => {
    /**
     * @description
     * A text that is broken after its fourth word
     */
    const NARROW = { letterSize: { x: 0.5, y: 2 }, position: { x: 100, y: 100 }, textSize: { x: 250, y: 0 } };

    it("should leave the lines to a plain color, which the game puts back at the start of each", () => {
      expect(color("one [two three four five six] seven", ETextColor.RED, 0, NARROW)).toBe("one ~r~[two three four five six] ~w~seven");
    });

    it("should write a lighter color again where the game would make it lighter still", () => {
      expect(color("[one~n~two~n~three]", ETextColor.RED, 1)).toBe("~r~~h~[one~n~~r~~h~two~n~~r~~h~three]");
      expect(color("one [two three four five six] seven", ETextColor.RED, 2, NARROW)).toBe("one ~r~~h~~h~[two three four ~r~~h~~h~five six] ~w~seven");
    });

    it("should give the first word of a line that wrapped the nearest the game has there, and every other its color", () => {
      const text = color("one [two three four five six] seven", ETextColor.RED, 1, { ...NARROW, outline: 1, shadow: 0 });

      expect(text).toBe("one ~r~~h~[two three ~r~four ~h~five six] ~w~seven");
    });
  });
});

describe("listLetterColors", () => {
  it("should tell the color of each letter, and nothing for a token, a blank and a character the game has not", () => {
    expect(listLetterColors(makeText("a~r~b _~u~c🙂~h~d"), APPROXIMATE_FONT_DATA, SCREEN)).toEqual([
      WHITE,
      ...[null, null, null, 0xB4191DFF],
      ...[null, null],
      ...[null, null, null, 0xB4191DFF],
      ...[null, null],
      ...[null, null, null, 0xFF252BFF],
    ]);
  });

  it("should keep the alpha of the text", () => {
    expect(listLetterColors(makeText("a~r~b", { color: 0xFFFFFF40 }), APPROXIMATE_FONT_DATA, SCREEN)).toEqual([0xFFFFFF40, null, null, null, 0xB4191D40]);
  });

  it("should know that a lighter token is put back at the start of the next line, and that an outlined line hands no color on", () => {
    const last = (init: Partial<TTextDrawInit>): unknown => listLetterColors(makeText("~r~~h~Hello~n~World", init), APPROXIMATE_FONT_DATA, SCREEN)?.at(-1);

    expect(last({ shadow: 0 })).toBe(0xFF3740FF);
    expect(last({ outline: 1 })).toBe(0xFFFFFFFF);
  });

  it("should tell nothing of what is no text, and of a text the client puts a message in place of", () => {
    expect(listLetterColors(makeText("LD_SPAC:white", { font: EFont.SPRITE }), APPROXIMATE_FONT_DATA, SCREEN)).toBeNull();
    expect(listLetterColors(makeText("50% ~off"), APPROXIMATE_FONT_DATA, SCREEN)).toBeNull();
    expect(listLetterColors(makeText("a".repeat(800)), APPROXIMATE_FONT_DATA, SCREEN)).toBeNull();
  });
});

describe("colorText, held against what the game draws", () => {
  /**
   * @description
   * What a random text is put together from: words, every kind of token, blanks, and a character the game has not. Nothing of it has a tilde of its own.
   */
  const PARTS = ["word", "Hello", "a", "longerword", "k", "~r~", "~g~", "~h~", "~h~", "~w~", "~n~", "~red~", " ", " ", " ", " ", " ", "_", "~u~", "~z~", "123", "!", "é", "🙂", ","];

  /**
   * @description
   * List the colors the letters of a text are drawn in, from what the layout places and not from what is tested here
   *
   * @param textdraw - The TextDraw, all of which is on the screen
   * @param random - Which of the fonts' widths it is laid out with, and the font buffer it finds
   * @param random.data - The widths
   * @param random.buffer - The buffer
   * @returns The color of each letter that is drawn, with the cell of the sheet it is drawn from
   */
  function listGlyphs(textdraw: ITextDraw, { buffer, data }: { readonly buffer: ReturnType<typeof randomFontBuffer>; readonly data: typeof APPROXIMATE_FONT_DATA }): Array<readonly [cell: number, color: TColor]> {
    const layout = layoutTextDraw(textdraw, data, SCREEN, undefined, buffer);

    invariant(layout?.kind === ELayoutKind.TEXT, "the client prints the text");

    return layout.prints.filter(({ kind }) => kind === EPrintKind.LINE).flatMap(({ glyphs }) => glyphs.map(({ cell, color: drawn }) => [cell, drawn] as const));
  }

  /**
   * @description
   * Count the letters of a text, whether or not the game draws them
   *
   * @param textdraw - The TextDraw
   * @returns How many there are
   */
  function countLetters(textdraw: ITextDraw): number {
    return listLetterColors({ ...textdraw, text: strip(textdraw.text), textSize: { x: 1280, y: 1280 } }, APPROXIMATE_FONT_DATA, SCREEN)?.filter(isDefined).length ?? 0;
  }

  /**
   * @description
   * Take the tokens of colors out of a text
   *
   * @param text - The text
   * @returns What is left
   */
  function strip(text: string): string {
    return listCodes(text).filter(({ kind }) => kind === ETokenKind.COLOR || kind === ETokenKind.LIGHTER).reduceRight((left, { end, start }) => `${left.slice(0, start)}${left.slice(end)}`, text);
  }

  /**
   * @description
   * Make a random text that is on the screen from its first letter to its last
   *
   * @param random - The source of random numbers
   * @param isWide - Whether no line of it wraps
   * @returns The TextDraw
   */
  function makeRandom(random: () => number, isWide: boolean): ITextDraw {
    const alignment = pick(random, [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]);

    return makeText(Array.from({ length: 1 + Math.floor(random() * 14) }, () => pick(random, PARTS)).join("").trimEnd().replace(/[ 🙂]+$/u, "") || "a", {
      // In these two a token that ends a line is followed by nothing that is drawn.
      font: pick(random, [EFont.GOTHIC, EFont.SUBTITLES]),
      alignment,
      position: { x: alignment === EAlignment.LEFT ? 20 : alignment === EAlignment.CENTER ? 320 : 620, y: 100 },
      letterSize: { x: 0.2, y: 0.8 },
      textSize: isWide ? { x: 1280, y: 1280 } : { x: 20 + random() * 120, y: random() * 120 },
      color: pick(random, [WHITE, WHITE, GOLD, 0xFFFFFFFF, 0xFF252BFF, 0xFF5500C0, 0x000000FF, 0x80808040]),
      outline: pick(random, [0, 0, 1, 2]),
      shadow: pick(random, [0, 1, 2]),
      proportional: random() < 0.8,
    });
  }

  /**
   * @description
   * Pick a color of a text, or that of its TextDraw
   *
   * @param random - The source of random numbers
   * @returns The color, or null
   */
  function pickShade(random: () => number): TNullable<ITextShade> {
    return random() < 0.2 ? null : pick(random, listShades(pick(random, Object.values(ETextColor))));
  }

  it("should give the letters of the part the color, leave every other the color it had or say that it does not, and change nothing else of the text", () => {
    const random = createRandom(11);
    const wrong: Array<string> = [];
    let done = 0;
    let turned = 0;
    let strayed = 0;

    for (let round = 0; round < 2400; round++) {
      const textdraw = makeRandom(random, round % 2 === 0);
      const { text } = textdraw;
      const kit = { data: pick(random, FONT_DATA), buffer: randomFontBuffer(random) };
      const part = [Math.floor(random() * text.length), Math.floor(random() * (text.length + 1))].sort((first, second) => first - second) as [number, number];
      const shade = pickShade(random);
      const before = listLetterColors(textdraw, kit.data, SCREEN, kit.buffer);
      const colored = colorText(textdraw, part, shade, kit.data, SCREEN, kit.buffer);

      invariant(isDefined(before), "the client takes the text");

      if (colored.problem !== null) {
        if (colored.text !== text) {
          wrong.push(`${text} was changed for nothing`);
        }

        continue;
      }

      const wanted = shade === null ? textdraw.color : toShadeColor(shade);
      const glyphs = listGlyphs({ ...textdraw, text: colored.text }, kit);
      const letters = before.flatMap((had, place) => had === null ? [] : [{ had, place, isInside: place >= part[0] && place < part[1] }]);
      const isLighter = text.includes("~h~") || [shade, colored.rest, findShade(textdraw.color)].some(other => (other?.lighter ?? 0) > 0);
      let isTurned = false;

      // What the game lost of the text until now can be there again, and has no color to keep.
      if (listGlyphs(textdraw, kit).length !== letters.length || letters.length !== countLetters(textdraw)) {
        continue;
      }

      if (strip(text) !== strip(colored.text) || glyphs.length !== letters.length) {
        wrong.push(`${text} is no longer what it says: ${colored.text}`);

        continue;
      }

      const first = letters.findIndex(({ isInside }) => isInside);

      const after = { ...textdraw, text: colored.text };
      const places = (listLetterColors(after, kit.data, SCREEN, kit.buffer) ?? []).flatMap((drawn, place) => drawn === null ? [] : [place]);

      // Where a line ends right before a word the game has not every lighter color for it: neither what writes it, nor one lighter token more or less does then.
      const isBeyond = (index: number, goal: TColor): boolean => {
        const place = places[index] ?? 0;
        const before = colored.text.slice(0, place).replace(/(?:~[rgbypwhl]~)+$/, "");
        const ways = ["~h~", ...Object.values(ETextColor).flatMap(listShades).filter(other => isSameShade(toShadeColor(other), goal)).flatMap(({ color: letter, lighter }) => [lighter, lighter + 1, Math.max(0, lighter - 1)].map(count => writeShade({ color: letter, lighter: count })))];

        return place === (places[index - 1] ?? -1) + 1
          || !ways.some(way => isSameShade(listLetterColors({ ...textdraw, text: `${before}${way}${colored.text.slice(place)}` }, kit.data, SCREEN, kit.buffer)?.[before.length + way.length] ?? ~goal, goal));
      };

      const isRight = glyphs.every(([, drawn], index) => {
        const { had = 0, isInside = false } = letters[index] ?? {};
        const goal = isInside ? wanted : had;

        if (isSameShade(drawn, goal)) {
          return true;
        }

        // What no token writes is the nearest there is, and only after the part.
        const isNearest = !isInside && index > first && colored.rest !== null && findShade(had) === null && isSameShade(drawn, toShadeColor(findNearestShade(had)));

        isTurned ||= isNearest;

        return isNearest || (isLighter && isBeyond(index, goal));
      });

      const hasStrays = glyphs.some(([, drawn], index) => {
        const { had = 0, isInside = false } = letters[index] ?? {};

        return !isInside && !isSameShade(drawn, had) && (findShade(had) !== null || !isSameShade(drawn, toShadeColor(findNearestShade(had))));
      });

      if (hasStrays !== colored.hasStrays) {
        wrong.push(`${text} [${part.join()}] ${JSON.stringify(shade)}: ${colored.text} ${hasStrays ? "does not say that the rest strays" : "says that the rest strays"}`);
      }

      const isSolid = glyphs.every(([, drawn]) => (drawn & 0xFF) === (textdraw.color & 0xFF));

      if (!isRight || !isSolid) {
        wrong.push(`${text} [${part.join()}] ${JSON.stringify(shade)}: ${colored.text}`);
      }

      done++;
      turned += isTurned ? 1 : 0;
      strayed += hasStrays ? 1 : 0;
    }

    expect(wrong).toEqual([]);
    expect(done).toBeGreaterThan(1200);
    expect(turned).toBeGreaterThan(90);
    expect(strayed).toBeGreaterThan(5);
  });

  it("should give the same text when it is done twice", () => {
    const random = createRandom(23);
    const wrong: Array<string> = [];

    for (let round = 0; round < 1200; round++) {
      const textdraw = makeRandom(random, round % 2 === 0);
      const { length } = textdraw.text;
      const part = [Math.floor(random() * length), Math.floor(random() * (length + 1))].sort((first, second) => first - second) as [number, number];
      const shade = pickShade(random);
      const once = colorText(textdraw, part, shade, APPROXIMATE_FONT_DATA, SCREEN);
      const twice = colorText({ ...textdraw, text: once.text }, [once.start, once.end], shade, APPROXIMATE_FONT_DATA, SCREEN);

      if (once.problem === null && (twice.text !== once.text || twice.start !== once.start || twice.end !== once.end || twice.rest !== null)) {
        wrong.push(`${textdraw.text} [${part.join()}] ${JSON.stringify(shade)}: ${mark(once)}, then ${mark(twice)}`);
      }
    }

    expect(wrong).toEqual([]);
  });

  it("should write no token that is not needed, and give the text there was when each color is taken back in turn", () => {
    const random = createRandom(31);
    const wrong: Array<string> = [];

    for (let round = 0; round < 300; round++) {
      const plain = makeText("Item shop, 500 now~n~and then _ some more", { color: pick(random, [WHITE, 0xFFFFFFFF, 0xFF252BFF]), shadow: 1 });
      const { length } = plain.text;
      let { text } = plain;
      let part = [Math.floor(random() * length), Math.floor(random() * (length + 1))].sort((first, second) => first - second) as [number, number];
      const steps: Array<string> = [];

      // What a text is made of one color after the other has no token it can do without.
      for (let step = 0; step < 4; step++) {
        const shade = pickShade(random);
        const colored = colorText({ ...plain, text }, part, shade, APPROXIMATE_FONT_DATA, SCREEN);

        if (colored.problem !== null) {
          break;
        }

        const glyphs = listGlyphs({ ...plain, text: colored.text }, { data: APPROXIMATE_FONT_DATA, buffer: { used: 0, sheet: null, endsOnCopy: false, emptiedOnCopy: false } });

        for (const { end, kind, start } of listCodes(colored.text)) {
          const without = `${colored.text.slice(0, start)}${colored.text.slice(end)}`;
          const others = listGlyphs({ ...plain, text: without }, { data: APPROXIMATE_FONT_DATA, buffer: { used: 0, sheet: null, endsOnCopy: false, emptiedOnCopy: false } });

          if (kind !== ETokenKind.NEW_LINE && others.every(([, drawn], index) => drawn === glyphs[index]?.[1])) {
            wrong.push(`${colored.text} has one too many at ${start}`);
          }
        }

        steps.push(mark(colored));
        ({ text } = colored);
        part = [colored.start, colored.end];
      }

      const back = colorText({ ...plain, text }, part, null, APPROXIMATE_FONT_DATA, SCREEN);

      if (back.problem === null && back.text !== plain.text) {
        wrong.push(`${steps.join(" > ")} went back to ${back.text}`);
      }
    }

    expect(wrong).toEqual([]);
  });
});
