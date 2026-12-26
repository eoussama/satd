import type { IFontBuffer, ITextLayout, TLayout } from "@satd/layout";
import type { ITextDraw, TAlignment } from "@satd/model";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { listPreviews } from "@satd/game";
import { buildDisplayList, ELayoutKind, EMPTY_FONT_BUFFER, findSlotless, layoutTextDraw, toDrawOrder } from "@satd/layout";
import { createTextDraw, EAlignment, EFont, EScope, MAX_TEXTURES } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createRandom } from "../../test/random.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { createLayouter } from "./layouter.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const NONE: ReadonlySet<string> = new Set();

const TEXTS = [
  "Hello world",
  "~r~Red ~g~green ~b~blue and a line that goes on for long enough to wrap at its edge",
  "One~n~Two~n~~y~Three",
  "_",
  "Two words  apart",
  "A longer line of plain text that wraps once or twice in a narrow column of the screen",
  "~k~~PED_SPRINT~ to run",
  "Up ~u~ and down ~d~",
  "Ends in a token~w~",
  "*hidden by its asterisk",
  "x",
];

/**
 * @description
 * Make a TextDraw of any kind, with whatever a layout reads of it picked by the numbers it is given
 *
 * @param id - Its id
 * @param random - Gives the numbers to pick by
 * @returns The TextDraw
 */
function make(id: string, random: () => number): ITextDraw {
  const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(random() * items.length)] as T;
  const font = pick([EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.GOTHIC, EFont.SUBTITLES, EFont.SPRITE, EFont.PREVIEW]);
  const isText = font !== EFont.SPRITE && font !== EFont.PREVIEW;
  const alignment = pick([EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]);

  return createTextDraw({
    id,
    name: id,
    font,
    scope: random() < 0.2 ? EScope.PLAYER : EScope.GLOBAL,
    text: font === EFont.SPRITE ? pick(["hud:radardisc", "ld_spac:white", "nothing"]) : pick(TEXTS),
    position: { x: Math.round(random() * 600), y: Math.round(random() * 420) },
    letterSize: { x: 0.2 + random() * 0.4, y: 0.8 + random() },
    textSize: isText ? { x: alignment === EAlignment.LEFT ? 200 + random() * 400 : 1280, y: 40 + random() * 300 } : { x: 20 + random() * 60, y: 20 + random() * 60 },
    alignment,
    useBox: random() < 0.4,
    outline: random() < 0.3 ? 1 : 0,
    shadow: pick([0, 1, 2]),
    proportional: random() < 0.8,
    selectable: random() < 0.2,
  });
}

/**
 * @description
 * Make a document of TextDraws of every kind
 *
 * @param count - How many TextDraws it has
 * @param seed - What the TextDraws are picked from
 * @returns The TextDraws
 */
function makeDocument(count: number, seed: number): Array<ITextDraw> {
  const random = createRandom(seed);

  return Array.from({ length: count }, (_, index) => make(`t${index}`, random));
}

/**
 * @description
 * Lay TextDraws out one after the other with the layout package alone, each from the font buffer the one before left:
 * what the layouter has to give for each of them
 *
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @returns The layout of each, by its id
 */
function layoutInTurn(textdraws: ReadonlyArray<ITextDraw>): Map<string, TLayout | null> {
  const ordered = toDrawOrder(textdraws);
  const slotless = new Set(findSlotless(ordered));
  const layouts = new Map<string, TLayout | null>();
  let buffer: IFontBuffer = EMPTY_FONT_BUFFER;

  for (const textdraw of ordered) {
    const layout = layoutTextDraw(textdraw, TEST_FONT_DATA, SCREEN, {}, buffer, !slotless.has(textdraw));

    layouts.set(textdraw.id, layout);
    buffer = layout?.kind === ELayoutKind.TEXT ? layout.buffer : buffer;
  }

  return layouts;
}

describe("the layouter", () => {
  describe("what it gives", () => {
    it("should give the display list the layout package builds for the same TextDraws", () => {
      const textdraws = makeDocument(160, 1);
      const layout = createLayouter().layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

      expect(layout.list).toEqual(buildDisplayList(textdraws, TEST_FONT_DATA, SCREEN));
    });

    it("should give each TextDraw the layout the game gives it in its turn, from the font buffer the ones before it left", () => {
      const textdraws = makeDocument(160, 2);
      const layout = createLayouter().layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

      expect(new Map(layout.layouts)).toEqual(layoutInTurn(textdraws));
    });

    it("should say what it was laid out with", () => {
      const layout = createLayouter().layout([], NONE, TEST_FONT_DATA, SCREEN);

      expect(layout.data).toBe(TEST_FONT_DATA);
      expect(layout.screen).toEqual(SCREEN);
      expect(layout.list).toEqual({ commands: [], flushes: [], textdraws: [] });
    });

    it("should lay a text out with the widths it is given", () => {
      const textdraws = [createTextDraw({ id: "a", name: "a", text: "Hello world" })];
      const layouter = createLayouter();

      expect(layouter.layout(textdraws, NONE, APPROXIMATE_FONT_DATA, SCREEN).list).toEqual(buildDisplayList(textdraws, APPROXIMATE_FONT_DATA, SCREEN));
      expect(layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN).list).toEqual(buildDisplayList(textdraws, TEST_FONT_DATA, SCREEN));
    });

    it("should lay a TextDraw out for the screen it is given", () => {
      const textdraws = makeDocument(40, 3);
      const layouter = createLayouter();
      const small = { width: 640, height: 480 };

      layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

      expect(layouter.layout(textdraws, NONE, TEST_FONT_DATA, small).list).toEqual(buildDisplayList(textdraws, TEST_FONT_DATA, small));
    });
  });

  describe("a text with spaces at its end", () => {
    const ALIGNMENTS = [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT];

    /**
     * @description
     * Lay a text out in every alignment, with a box and without one, with room for all of it on a line and with room for one word
     *
     * @param text - The text
     * @returns The layout of each
     */
    const layOutEach = (text: string): Array<ITextLayout> => ALIGNMENTS.flatMap(alignment => [true, false].flatMap(useBox => [600, 40].map((room) => {
      const textdraw = createTextDraw({ id: "a", name: "a", text, alignment, useBox, position: { x: alignment === EAlignment.RIGHT ? room : 100, y: 100 }, textSize: { x: 100 + room, y: room } });
      const layout = createLayouter().layout([textdraw], NONE, TEST_FONT_DATA, SCREEN).layouts.get("a");

      return layout?.kind === ELayoutKind.TEXT ? layout : expect.unreachable();
    })));

    it("should be laid out as it is without them, in every alignment, with a box and without one, wrapped or not", () => {
      expect(layOutEach("Hello ")).toEqual(layOutEach("Hello"));
      expect(layOutEach("Hello World   ")).toEqual(layOutEach("Hello World"));
      expect(layOutEach("One ~n~Two ")).toEqual(layOutEach("One ~n~Two"));
      expect(layOutEach("~r~Hello~w~ ")).toEqual(layOutEach("~r~Hello~w~"));
      expect(layOutEach("Hello \u200B ")).toEqual(layOutEach("Hello"));
    });

    it("should be laid out as a blank line when there is nothing else in it", () => {
      expect(layOutEach(" ")).toEqual(layOutEach("_"));
      expect(layOutEach("")).toEqual(layOutEach("_"));
      expect(layOutEach(" ").every(layout => layout.lines.length === 1)).toBe(true);
    });

    it("should have every one of its lines", () => {
      for (const layout of [...layOutEach("Hello "), ...layOutEach("Hello ~n~ "), ...layOutEach(" "), ...layOutEach("~n~ ")]) {
        expect(layout.lines).toHaveLength(1);
      }
    });

    it("should be laid out by itself the same way while it is hidden, and leave the texts after it alone", () => {
      const [hello, after] = [createTextDraw({ id: "a", name: "a", text: "Hello " }), createTextDraw({ id: "b", name: "b", text: "World" })];
      const plain = { ...hello, text: "Hello" };

      expect(createLayouter().layout([hello, after], new Set(["a"]), TEST_FONT_DATA, SCREEN).layouts).toEqual(createLayouter().layout([plain, after], new Set(["a"]), TEST_FONT_DATA, SCREEN).layouts);
      expect(createLayouter().layout([hello, after], NONE, TEST_FONT_DATA, SCREEN).list).toEqual(buildDisplayList([plain, after], TEST_FONT_DATA, SCREEN));
    });

    it("should stay where it is while a word is ended with a space, whatever is typed next", () => {
      const layouter = createLayouter();
      const type = (text: string): unknown => layouter.layout([createTextDraw({ id: "a", name: "a", text, useBox: true })], NONE, TEST_FONT_DATA, SCREEN).list.commands;

      const before = type("Hello");

      expect(type("Hello ")).toEqual(before);
      expect(type("Hello  ")).toEqual(before);
      expect(type("Hello")).toEqual(before);
    });

    it("should leave the spaces the game loses no line for where they are, as both servers send them", () => {
      const at = (text: string, alignment: TAlignment): number => {
        const textdraw = createTextDraw({ id: "a", name: "a", text, alignment, position: { x: 320, y: 100 }, textSize: { x: 1280, y: 400 } });
        const layout = createLayouter().layout([textdraw], NONE, TEST_FONT_DATA, SCREEN).layouts.get("a");

        return layout?.kind === ELayoutKind.TEXT ? layout.extent.lines[0]?.left ?? Number.NaN : Number.NaN;
      };

      // An indent, a centered line moved over by half a space, and what the game does to a line of a right aligned text a ~n~ ends.
      expect(at(" Hello", EAlignment.LEFT)).toBeGreaterThan(at("Hello", EAlignment.LEFT));
      expect(at("Hello ~n~World", EAlignment.CENTER)).toBeLessThan(at("Hello~n~World", EAlignment.CENTER));
      expect(at("Hello~n~", EAlignment.RIGHT)).toBeGreaterThan(at("Hello", EAlignment.RIGHT));
      expect(at("Hello ~n~", EAlignment.RIGHT)).toBeCloseTo(at("Hello", EAlignment.RIGHT), 3);
      expect(at("Hello ~w~", EAlignment.RIGHT)).toBeLessThan(at("Hello", EAlignment.RIGHT));
    });
  });

  describe("after an edit", () => {
    it("should go on giving what the layout package builds, whatever is edited or hidden", () => {
      const random = createRandom(4);
      const layouter = createLayouter();
      let textdraws = makeDocument(36, 5);

      for (let step = 0; step < 40; step++) {
        const index = Math.floor(random() * textdraws.length);
        const target = textdraws[index] as ITextDraw;
        const hidden = new Set(textdraws.filter(() => random() < 0.1).map(textdraw => textdraw.id));
        const choice = random();

        if (choice < 0.4) {
          textdraws = textdraws.map(textdraw => moveTextDraw(textdraw, { x: 13.7, y: -9.1 }));
        }
        else if (choice < 0.7) {
          textdraws = textdraws.with(index, { ...target, text: `${target.text}${step % 3 === 0 ? "~r~!" : "?"}` });
        }
        else {
          textdraws = random() < 0.5 ? textdraws.toSpliced(index, 1) : textdraws.toSpliced(index, 0, make(`n${step}`, random));
        }

        const layout = layouter.layout(textdraws, hidden, TEST_FONT_DATA, SCREEN);
        const shown = textdraws.filter(textdraw => !hidden.has(textdraw.id));

        expect(layout.list).toEqual(buildDisplayList(shown, TEST_FONT_DATA, SCREEN));
        expect(layout.layouts.size).toBe(textdraws.length);

        for (const textdraw of textdraws.filter(({ id }) => hidden.has(id))) {
          expect(layout.layouts.get(textdraw.id)).toEqual(layoutTextDraw(textdraw, TEST_FONT_DATA, SCREEN));
        }
      }
    });

    it("should keep the layout of every TextDraw that was not edited, hidden or not", () => {
      const textdraws = makeDocument(120, 7);
      const layouter = createLayouter();
      const hidden = new Set(["t5"]);
      const first = layouter.layout(textdraws, hidden, TEST_FONT_DATA, SCREEN);
      const second = layouter.layout(textdraws.with(40, { ...textdraws[40] as ITextDraw, color: 0x112233FF }), hidden, TEST_FONT_DATA, SCREEN);

      expect(Array.from(first.layouts.keys()).filter(id => second.layouts.get(id) !== first.layouts.get(id))).toEqual(["t40"]);
    });
  });

  describe("the model previews", () => {
    it("should be listed as the display list has them, without the ones that are hidden or have no slot", () => {
      const previews = Array.from({ length: MAX_TEXTURES + 5 }, (_, index) => createTextDraw({ id: `p${index}`, name: `p${index}`, font: EFont.PREVIEW, scope: index === 0 ? EScope.PLAYER : EScope.GLOBAL, textSize: { x: 10, y: 10 } }));
      const layout = createLayouter().layout(previews, new Set(["p2"]), TEST_FONT_DATA, SCREEN);

      expect(layout.previews).toEqual(listPreviews(layout.list));
      expect(layout.previews).toHaveLength(MAX_TEXTURES);
    });
  });

  describe("what is hidden", () => {
    it("should leave a hidden TextDraw out of what the game paints, as if it were not shown", () => {
      const textdraws = makeDocument(60, 9);
      const hidden = new Set(["t3", "t10", "t11", "t40"]);
      const layout = createLayouter().layout(textdraws, hidden, TEST_FONT_DATA, SCREEN);

      expect(layout.list).toEqual(buildDisplayList(textdraws.filter(textdraw => !hidden.has(textdraw.id)), TEST_FONT_DATA, SCREEN));
    });

    it("should still say where a hidden TextDraw would be, laid out by itself", () => {
      const textdraws = makeDocument(60, 10);
      const layout = createLayouter().layout(textdraws, new Set(["t7"]), TEST_FONT_DATA, SCREEN);

      expect(layout.layouts.get("t7")).toEqual(layoutTextDraw(textdraws[7] as ITextDraw, TEST_FONT_DATA, SCREEN));
      expect(layout.layouts.size).toBe(60);
    });
  });

  describe("texture slots", () => {
    const sprites = Array.from({ length: MAX_TEXTURES + 2 }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: index % 2 === 0 ? EFont.SPRITE : EFont.PREVIEW, text: "hud:radardisc", textSize: { x: 10, y: 10 } }));

    it("should count a slot for each sprite and each model preview that is shown", () => {
      const layouter = createLayouter();

      expect(layouter.layout([...sprites.slice(0, 12), createTextDraw({ id: "a", name: "a", text: "Text" })], NONE, TEST_FONT_DATA, SCREEN).slots).toBe(12);
      expect(layouter.layout(sprites.slice(0, 12), new Set(["s0", "s1"]), TEST_FONT_DATA, SCREEN).slots).toBe(10);
    });

    it("should tell which the client has no slot left for, and lay them out as the text the game draws in their place", () => {
      const layout = createLayouter().layout(sprites, NONE, TEST_FONT_DATA, SCREEN);

      expect(layout.slots).toBe(MAX_TEXTURES);
      expect(layout.slotless.size).toBe(2);
      expect(layout.list).toEqual(buildDisplayList(sprites, TEST_FONT_DATA, SCREEN));

      for (const id of layout.slotless) {
        expect(layout.layouts.get(id)?.kind).toBe(ELayoutKind.TEXT);
      }
    });

    it("should give a slot back to one that was left without when another is hidden", () => {
      const layouter = createLayouter();

      layouter.layout(sprites, NONE, TEST_FONT_DATA, SCREEN);

      const layout = layouter.layout(sprites, new Set(["s0", "s1"]), TEST_FONT_DATA, SCREEN);

      expect(layout.slotless.size).toBe(0);
      expect(layout.slots).toBe(MAX_TEXTURES);
    });

    it("should take no slot for a sprite the client creates nothing for", () => {
      const long = createTextDraw({ id: "long", name: "long", font: EFont.SPRITE, text: `hud:${"x".repeat(900)}` });
      const layout = createLayouter().layout([long], NONE, TEST_FONT_DATA, SCREEN);

      expect(layout.slots).toBe(0);
      expect(layout.layouts.get("long")).toBeNull();
    });
  });
});
