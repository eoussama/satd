import type { IFontBuffer, TLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { listPreviews } from "@satd/game";
import { buildDisplayList, ELayoutKind, EMPTY_FONT_BUFFER, findSlotless, layoutTextDraw, toDrawOrder } from "@satd/layout";
import { createTextDraw, EAlignment, EFont, EScope, MAX_TEXTURES } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createRandom } from "../../test/random.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { createLayouter } from "./layouter.helper.ts";



// The layout package is used as it is, with one function watched: the one that lays a TextDraw out, to count how often it is asked.
const { layoutSpy } = vi.hoisted(() => ({ layoutSpy: vi.fn() }));

vi.mock("@satd/layout", async (original) => {
  const actual = await original<typeof import("@satd/layout")>();

  layoutSpy.mockImplementation(actual.layoutTextDraw);

  return { ...actual, layoutTextDraw: layoutSpy };
});

const SCREEN = { width: 1920, height: 1080 };
const NONE: ReadonlySet<string> = new Set();

const TEXTS = [
  "Hello world",
  "~r~Red ~g~green ~b~blue and a line that goes on for long enough to wrap at its edge",
  "One~n~Two~n~~y~Three",
  "_",
  "",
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

afterEach(() => {
  layoutSpy.mockClear();
});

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

  describe("after an edit", () => {
    it("should go on giving what the layout package builds, whatever is edited", () => {
      const random = createRandom(4);
      const layouter = createLayouter();
      let textdraws = makeDocument(36, 5);

      for (let step = 0; step < 40; step++) {
        const index = Math.floor(random() * textdraws.length);
        const target = textdraws[index] as ITextDraw;
        const choice = random();

        if (choice < 0.3) {
          textdraws = textdraws.with(index, { ...target, position: { x: target.position.x + 3, y: target.position.y - 2 } });
        }
        else if (choice < 0.6) {
          textdraws = textdraws.with(index, { ...target, text: `${target.text}${step % 3 === 0 ? "~r~!" : "?"}` });
        }
        else if (choice < 0.7) {
          textdraws = textdraws.toSpliced(index, 1);
        }
        else if (choice < 0.8) {
          textdraws = textdraws.toSpliced(index, 0, make(`n${step}`, random));
        }
        else if (choice < 0.9) {
          textdraws = [...textdraws.toSpliced(index, 1), target];
        }
        else {
          textdraws = textdraws.with(index, { ...target, outline: target.outline === 0 ? 1 : 0, shadow: target.shadow + 1 });
        }

        const layout = layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

        expect(layout.list).toEqual(buildDisplayList(textdraws, TEST_FONT_DATA, SCREEN));
        expect(new Map(layout.layouts)).toEqual(layoutInTurn(textdraws));
      }
    });

    it("should lay out the one TextDraw that was changed, and none of the others", () => {
      const textdraws = makeDocument(300, 6);
      const layouter = createLayouter();

      layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);
      layoutSpy.mockClear();

      const target = textdraws[40] as ITextDraw;
      const changed = textdraws.with(40, { ...target, color: 0x112233FF });
      const layout = layouter.layout(changed, NONE, TEST_FONT_DATA, SCREEN);

      expect(layoutSpy).toHaveBeenCalledTimes(1);
      expect(layout.list).toEqual(buildDisplayList(changed, TEST_FONT_DATA, SCREEN));
    });

    it("should carry the layout of everything over that was moved, and lay none of it out anew", () => {
      const layouter = createLayouter();
      let textdraws = makeDocument(300, 6);

      layouter.layout(textdraws, new Set(["t5"]), TEST_FONT_DATA, SCREEN);
      layoutSpy.mockClear();

      for (let step = 0; step < 4; step++) {
        textdraws = textdraws.map(textdraw => moveTextDraw(textdraw, { x: 13.7, y: -9.1 }));

        const layout = layouter.layout(textdraws, new Set(["t5"]), TEST_FONT_DATA, SCREEN);

        expect(layoutSpy).not.toHaveBeenCalled();
        expect(layout.list).toEqual(buildDisplayList(textdraws.filter(textdraw => textdraw.id !== "t5"), TEST_FONT_DATA, SCREEN));
        expect(layout.layouts.get("t5")).toEqual(layoutTextDraw(textdraws[5] as ITextDraw, TEST_FONT_DATA, SCREEN));
        layoutSpy.mockClear();
      }
    });

    it("should lay a TextDraw out anew that has the id of another and is not the same moved", () => {
      const layouter = createLayouter();

      for (const textdraw of [makeDocument(1, 1), makeDocument(1, 2), makeDocument(1, 3)]) {
        expect(layouter.layout(textdraw, NONE, TEST_FONT_DATA, SCREEN).list).toEqual(buildDisplayList(textdraw, TEST_FONT_DATA, SCREEN));
      }

      expect(layoutSpy).toHaveBeenCalledTimes(3);
    });

    it("should lay nothing out when nothing changed", () => {
      const textdraws = makeDocument(120, 7);
      const layouter = createLayouter();
      const first = layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

      layoutSpy.mockClear();

      const second = layouter.layout([...textdraws], NONE, TEST_FONT_DATA, SCREEN);

      expect(layoutSpy).not.toHaveBeenCalled();
      expect(second.list).toEqual(first.list);

      for (const [id, layout] of first.layouts) {
        expect(second.layouts.get(id)).toBe(layout);
      }
    });

    it("should lay out one text when a letter is typed in the first of thousands that are alike, though each then finds a fuller font buffer", () => {
      const textdraws = Array.from({ length: 2304 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: "A line of plain text", position: { x: index % 600, y: index % 400 } }));
      const layouter = createLayouter();

      layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);
      layoutSpy.mockClear();

      // Four letters take the text over a multiple of four bytes, which moves every print after it in the font buffer.
      const typed = textdraws.with(0, { ...textdraws[0] as ITextDraw, text: "A line of plain text, and" });
      const layout = layouter.layout(typed, NONE, TEST_FONT_DATA, SCREEN);

      expect(layoutSpy).toHaveBeenCalledTimes(1);
      expect(layout.list).toEqual(buildDisplayList(typed, TEST_FONT_DATA, SCREEN));
    });

    it("should lay every TextDraw out again for other widths", () => {
      const textdraws = makeDocument(30, 8);
      const layouter = createLayouter();

      layouter.layout(textdraws, NONE, APPROXIMATE_FONT_DATA, SCREEN);
      layoutSpy.mockClear();
      layouter.layout(textdraws, NONE, TEST_FONT_DATA, SCREEN);

      expect(layoutSpy).toHaveBeenCalledTimes(30);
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
