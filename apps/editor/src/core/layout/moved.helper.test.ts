import type { IFontBuffer } from "@satd/layout";
import type { ITextDraw, IVector2 } from "@satd/model";

import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { ELayoutKind, EMPTY_FONT_BUFFER, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createRandom } from "../../test/random.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { isMoved, layoutMoved, readMovable } from "./moved.helper.ts";



const SCREENS = [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }, { width: 800, height: 600 }, { width: 2560, height: 1080 }];

const TEXTS = [
  "Hello world",
  "A longer line of plain text that wraps once or twice in a narrow column of the screen",
  "~r~Red ~g~green ~b~blue and a line that goes on for long enough to wrap at its edge",
  "One~n~Two~n~~y~Three",
  "~r~~h~~h~Bright ~w~and white~n~~n~below a gap",
  "Up ~u~ and down ~d~",
  "Ends in a token~w~",
  "ends in a space ",
  "~n~starts with a break and has a gap~n~",
  "~k~~PED_SPRINT~ to run",
  "a tilde ~ alone",
  "*hidden by its asterisk",
  "_",
  "___~n~_",
  "",
  "x",
  "! \" # $ % & 0123456789 _ [ ] ( ) é ñ",
  `${"word ".repeat(100)}end`,
  "Averylongwordthatneverbreaksandgoesonpasttheedgeofthescreenwhereverthatis",
];

/**
 * @description
 * Make a text or a picture with whatever a layout reads of it picked at random, what no script would write among it
 *
 * @param random - Gives the numbers to pick by
 * @returns The TextDraw
 */
function make(random: () => number): ITextDraw {
  const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(random() * items.length)] as T;
  const position = { x: random() * 900 - 130, y: random() * 700 - 130 };
  const isRound = random() < 0.5;

  return createTextDraw({
    id: "a",
    name: "a",
    font: pick([EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.SPRITE, EFont.PREVIEW]),
    text: pick(TEXTS),
    position: isRound ? { x: Math.round(position.x), y: Math.round(position.y) } : position,
    letterSize: pick([{ x: 0.2 + random() * 0.6, y: 0.8 + random() * 3 }, { x: 0.25, y: 1 }, { x: 0, y: 2 }, { x: -0.3, y: 1 }, { x: 0.4, y: -1.5 }]),
    textSize: pick([{ x: 1280, y: 1280 }, { x: position.x + random() * 200, y: random() * 300 }, { x: random() * 640, y: 0 }, { x: -20, y: -40 }]),
    alignment: pick([EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]),
    useBox: random() < 0.4,
    outline: pick([0, 0, 0, 1, 2, 255]),
    shadow: pick([0, 1, 2, 254]),
    proportional: random() < 0.8,
    selectable: random() < 0.4,
  });
}

/**
 * @description
 * Pick the font buffer a text finds: an empty one, or one that holds text of a sheet
 *
 * @param random - Gives the numbers to pick by
 * @returns The buffer
 */
function pickBuffer(random: () => number): IFontBuffer {
  return random() < 0.3
    ? EMPTY_FONT_BUFFER
    : { used: Math.floor(random() * 115) * 4, sheet: random() < 0.5 ? EFontSheet.FONT1 : EFontSheet.FONT2, endsOnCopy: random() < 0.3, emptiedOnCopy: random() < 0.3 };
}

describe("the layout of what was moved", () => {
  describe("isMoved", () => {
    const text = createTextDraw({ id: "a", name: "a", text: "Text", position: { x: 10, y: 20 }, textSize: { x: 200, y: 30 } });

    it("should hold for a TextDraw that was only moved, with the edge its lines wrap at", () => {
      expect(isMoved(text, moveTextDraw(text, { x: 5, y: -3 }))).toBe(true);
      expect(isMoved(text, { ...text, name: "b" })).toBe(true);
    });

    it("should not hold for one that anything else of was changed", () => {
      const others: ReadonlyArray<Partial<ITextDraw>> = [
        { text: "Other" },
        { font: EFont.MENU },
        { alignment: EAlignment.RIGHT },
        { letterSize: { x: 1, y: text.letterSize.y } },
        { letterSize: { x: text.letterSize.x, y: 3 } },
        { textSize: { x: 200, y: 31 } },
        { color: 1 },
        { useBox: true },
        { boxColor: 1 },
        { shadow: 1 },
        { outline: 1 },
        { backgroundColor: 1 },
        { proportional: false },
        { selectable: true },
        { preview: { ...text.preview, model: 1 } },
      ];

      for (const other of others) {
        expect(isMoved(text, { ...text, ...other })).toBe(false);
      }
    });

    it("should not hold for a picture whose width was changed", () => {
      const sprite = { ...text, font: EFont.SPRITE };

      expect(isMoved(sprite, moveTextDraw(sprite, { x: 5, y: 0 }))).toBe(true);
      expect(isMoved(sprite, { ...sprite, textSize: { x: 201, y: 30 } })).toBe(false);
    });
  });

  describe("layoutMoved", () => {
    it("should be the layout the layout package gives, whatever is moved and wherever to, off the screen and past the edge its lines wrap at", () => {
      const random = createRandom(11);
      let wrapped = 0;
      let cut = 0;

      for (let round = 0; round < 300; round++) {
        const data = random() < 0.5 ? TEST_FONT_DATA : APPROXIMATE_FONT_DATA;
        const screen = SCREENS[round % SCREENS.length]!;
        const from = make(random);
        const movable = readMovable(from, data, screen);
        let textdraw = from;
        let last = layoutTextDraw(from, data, screen, {}, pickBuffer(random));

        // It is moved on from where it was moved to, as a drag does, and what was kept of it goes along.
        for (let step = 0; step < 8; step++) {
          const far = random() < 0.5 ? 400 : 12;
          const by: IVector2 = { x: (random() - 0.5) * far, y: (random() - 0.5) * far };
          const buffer = pickBuffer(random);

          // Now and then only the position goes, as a number typed for it has it, and the edge its lines wrap at stays.
          textdraw = random() < 0.4 ? { ...textdraw, position: { x: Math.fround(textdraw.position.x + by.x), y: textdraw.position.y } } : moveTextDraw(textdraw, by);

          const before = last;
          const fresh = layoutTextDraw(textdraw, data, screen, {}, buffer);
          const moved = before === null ? null : layoutMoved(movable, before, textdraw, screen, buffer);

          expect(moved).toEqual(fresh);

          if (fresh?.kind === ELayoutKind.TEXT && moved?.kind === ELayoutKind.TEXT && before?.kind === ELayoutKind.TEXT) {
            const again = layoutTextDraw(textdraw, data, screen, {}, buffer);

            expect(getTextExtent(moved, textdraw.font, data)).toEqual(again?.kind === ELayoutKind.TEXT ? getTextExtent(again, textdraw.font, data) : null);
            wrapped += fresh.lines.length === before.lines.length ? 0 : 1;
            cut += fresh.prints.some((print, index) => print.glyphs.length !== before.prints[index]?.glyphs.length) ? 1 : 0;
          }

          last = moved;
        }
      }

      // What it was moved through is what there is to prove.
      expect(wrapped).toBeGreaterThan(40);
      expect(cut).toBeGreaterThan(200);
    }, 60_000);

    it("should leave a text of fonts the game has no sheet for to the layout package", () => {
      const sprite = createTextDraw({ id: "a", name: "a", font: EFont.SPRITE, text: "hud:radardisc" });
      const screen = SCREENS[0]!;
      const layout = layoutTextDraw(sprite, TEST_FONT_DATA, screen, {}, EMPTY_FONT_BUFFER, false);

      expect(layout?.kind).toBe(ELayoutKind.TEXT);
      expect(layoutMoved(readMovable(sprite, TEST_FONT_DATA, screen), layout!, sprite, screen, EMPTY_FONT_BUFFER)).toBeNull();
    });
  });
});
