import type { ITextDraw } from "@satd/model";

import type { TRun } from "../../src/types/glyph-run.type.ts";
import type { IScreenLayout } from "../../src/types/screen-layout.type.ts";

import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { createTextDraw, EFont, EScope, MAX_TEXTURES } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { countCommands, getRuns } from "../../src/helpers/run.helper.ts";
import { layoutScreenFrom } from "../../src/helpers/screen-layout.helper.ts";
import { findDifference } from "../builders/difference.builder.ts";
import { layoutScreenPlainly, listPlainly } from "../builders/plain.builder.ts";
import { createRandom, FONT_DATA, MADE_UP_FONT_DATA, moveTextDraw, pick, randomText, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



/**
 * @description
 * How many screens are edited at random, twenty times each
 */
const ROUNDS = 260;

const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * Make TextDraws of every kind at random
 *
 * @param count - How many
 * @param seed - What they are picked from
 * @returns The TextDraws
 */
function makeDocument(count: number, seed: number): Array<ITextDraw> {
  const random = createRandom(seed);

  return Array.from({ length: count }, (_, index) => randomTextDraw(random, `t${index}`));
}

/**
 * @description
 * Edit a document at random, in one of the ways an editor does: some TextDraws are moved, one is retyped, changed, put
 * somewhere else in the order, added or removed, or an earlier document comes back
 *
 * @param random - The source of random numbers
 * @param textdraws - The TextDraws of the document
 * @param past - The documents before it
 * @param id - The id a TextDraw is given that is added
 * @returns The TextDraws of the document after the edit
 */
function edit(random: () => number, textdraws: ReadonlyArray<ITextDraw>, past: ReadonlyArray<ReadonlyArray<ITextDraw>>, id: string): ReadonlyArray<ITextDraw> {
  const index = Math.floor(random() * textdraws.length);
  const target = textdraws[index];
  const choice = random();

  if (target === undefined || choice < 0.1) {
    return textdraws.toSpliced(index, 0, randomTextDraw(random, id));
  }

  if (choice < 0.4) {
    const by = { x: (random() - 0.5) * (random() < 0.3 ? 400 : 8), y: (random() - 0.5) * 8 };
    const share = pick(random, [0, 0.3, 1]);

    return textdraws.map((textdraw, place) => place === index || random() < share ? moveTextDraw(random, textdraw, by) : textdraw);
  }

  if (choice < 0.6) {
    return textdraws.with(index, { ...target, text: random() < 0.5 ? `${target.text}${pick(random, ["a", " ", "~r~", "~u~", "_"])}` : randomText(random) });
  }

  if (choice < 0.7) {
    const others: ReadonlyArray<Partial<ITextDraw>> = [{ outline: 1 }, { shadow: 0 }, { useBox: true }, { color: 0x12345678 }, { name: "z" }, { selectable: true }, { font: EFont.MENU }, { font: EFont.SPRITE }, { scope: EScope.PLAYER }, { scope: EScope.GLOBAL }];

    return textdraws.with(index, { ...target, ...pick(random, others) });
  }

  if (choice < 0.8) {
    return textdraws.toSpliced(index, 1).toSpliced(Math.floor(random() * textdraws.length), 0, target);
  }

  return choice < 0.9 ? textdraws.toSpliced(index, 1) : pick(random, past);
}

describe("layoutScreenFrom", () => {
  it("should give through any edits what laying the screen out the plain way gives, print by print", () => {
    const random = createRandom(4);
    let lists = 0;
    let kept = 0;
    let runs = 0;

    for (let round = 0; round < ROUNDS; round++) {
      // Now and then a screen has more pictures than there are texture slots, and some of them are drawn as text.
      const isFull = random() < 0.04;
      let textdraws: ReadonlyArray<ITextDraw> = Array.from({ length: isFull ? MAX_TEXTURES + 30 : Math.floor(random() * 30) }, (_, index) => {
        return randomTextDraw(random, `t${index}`, isFull && random() < 0.95 ? { font: pick(random, [EFont.SPRITE, EFont.PREVIEW]), text: pick(random, ["hud:radardisc", "~u~", "x ", "ab~d~"]) } : {});
      });
      let data = pick(random, FONT_DATA);
      let screen = pick(random, SCREENS);
      let layout: IScreenLayout | null = null;
      let before: ReadonlySet<TRun> = new Set();
      const past = [textdraws];

      for (let step = 0; step < 20; step++) {
        layout = layoutScreenFrom(layout, textdraws, data, screen);

        // What nobody reads the list of is laid out all the same, and the next list is made from what is kept.
        if (random() < 0.8) {
          const parts = getRuns(layout.list);

          expect(findDifference({ commands: layout.list.commands, flushes: layout.list.flushes, textdraws: layout.list.textdraws }, listPlainly(textdraws, data, screen))).toBeNull();
          expect(parts.reduce((count, run) => count + countCommands(run), 0)).toBe(layout.list.commands.length);
          lists++;
          runs += parts.length;
          kept += parts.filter(run => before.has(run)).length;
          before = new Set(parts);
        }

        textdraws = edit(random, textdraws, past, `n${step}`);
        past.push(textdraws);
        data = random() < 0.03 ? pick(random, FONT_DATA) : data;
        screen = random() < 0.03 ? pick(random, SCREENS) : screen;
      }
    }

    expect(lists).toBeGreaterThan(4000);

    // Nearly everything a list paints is what the list before it painted, though a third of the edits move many at once.
    expect(kept / runs).toBeGreaterThan(0.5);
  }, 120_000);

  it("should lay each TextDraw out in its turn, from the font buffer the ones before it left", () => {
    for (const seed of [1, 2, 3]) {
      const textdraws = makeDocument(160, seed);
      const { layouts } = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);

      expect(layouts.size).toBe(160);

      for (const [{ id }, plain] of layoutScreenPlainly(textdraws, MADE_UP_FONT_DATA, SCREEN)) {
        const layout = layouts.get(id);

        expect(findDifference(layout?.kind === ELayoutKind.TEXT ? Object.fromEntries(Object.entries(layout).filter(([key]) => key !== "extent")) : layout, plain)).toBeNull();
      }
    }
  });

  it("should tell the TextDraws in the order the game draws them, and what it was laid out with", () => {
    const [first, second] = [createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER }), createTextDraw({ id: "g", name: "g" })];
    const layout = layoutScreenFrom(null, [first, second], MADE_UP_FONT_DATA, SCREEN);

    expect(layout.textdraws.map(laid => laid.textdraw)).toEqual([second, first]);
    expect(layout.data).toBe(MADE_UP_FONT_DATA);
    expect(layout.screen).toBe(SCREEN);
    expect(layoutScreenFrom(null, [], MADE_UP_FONT_DATA, SCREEN).list).toEqual({ commands: [], flushes: [], textdraws: [] });
  });

  it("should put the list together once", () => {
    const layout = layoutScreenFrom(null, makeDocument(5, 1), MADE_UP_FONT_DATA, SCREEN);

    expect(layout.list).toBe(layout.list);
  });

  describe("after an edit", () => {
    it("should keep everything of the TextDraws that were not edited", () => {
      const textdraws = makeDocument(300, 6);
      const target = textdraws[40]!;
      const first = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);
      const painted = new Set(getRuns(first.list));
      const second = layoutScreenFrom(first, textdraws.with(40, { ...target, color: 0x112233FF }), MADE_UP_FONT_DATA, SCREEN);

      expect(second.textdraws.filter((laid, index) => laid !== first.textdraws[index]).map(laid => laid.textdraw.id)).toEqual([target.id]);

      // Only the runs of the one that was edited are others, and those of a button in the font buffer beside it.
      expect(getRuns(second.list).filter(run => !painted.has(run) && run.textdrawId !== target.id).length).toBeLessThan(200);
    });

    it("should be the very same when nothing was edited", () => {
      const textdraws = makeDocument(120, 7);
      const first = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);
      const second = layoutScreenFrom(first, [...textdraws], MADE_UP_FONT_DATA, { ...SCREEN });

      expect(second.textdraws.every((laid, index) => laid === first.textdraws[index])).toBe(true);
      expect(getRuns(second.list).every((run, index) => run === getRuns(first.list)[index])).toBe(true);
    });

    it.each([{ shadow: 0 }, { shadow: 2 }, { outline: 1 }, { shadow: 2, text: "~g~A line ~w~of plain text" }])("should keep every run of the texts after one that is typed in, though the game cuts them elsewhere, for %o", (init) => {
      const textdraws = Array.from({ length: 400 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: "A line of plain text", shadow: 0, position: { x: index, y: index }, ...init }));
      const cuts = new Set<string>();
      let layout = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);

      // Four letters take the text over a multiple of four bytes, which moves every print after it in the font buffer.
      for (let letters = 4; letters <= 96; letters += 4) {
        const painted = new Set(getRuns(layout.list));

        layout = layoutScreenFrom(layout, textdraws.with(0, { ...textdraws[0]!, text: `${textdraws[0]!.text}${"x".repeat(letters)}` }), MADE_UP_FONT_DATA, SCREEN);

        const others = new Set(getRuns(layout.list).filter(run => !painted.has(run)).map(run => run.textdrawId));

        // The text the game is in the middle of when the frame ends is painted under two settings, and is cut there.
        expect(others.delete("t0")).toBe(true);
        expect(others.size).toBeLessThanOrEqual(2);
        cuts.add(JSON.stringify(layout.textdraws.slice(1).map(laid => laid.pieces?.map(piece => [piece.emptiesBuffer, piece.to]))));
      }

      expect(cuts.size).toBeGreaterThan(1);
    });

    it("should keep the boxes of the texts after one that is typed in", () => {
      const textdraws = Array.from({ length: 100 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: "A line in a box", useBox: true, position: { x: index, y: index } }));
      const first = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);
      const painted = new Set(getRuns(first.list));
      const second = layoutScreenFrom(first, textdraws.with(0, { ...textdraws[0]!, text: "A line in a box, and" }), MADE_UP_FONT_DATA, SCREEN);

      expect(getRuns(second.list).filter(run => run.kind === ECommandKind.RECTANGLE && !painted.has(run)).map(run => run.textdrawId)).toEqual(["t0"]);
    });

    it("should tell the glyphs of a text in one run unless something is painted between them, or the frame ends there", () => {
      const text = createTextDraw({ id: "a", name: "a", text: "ABCDEFGH", shadow: 0, outline: 1, position: { x: 50, y: 50 } });
      const box = createTextDraw({ id: "x", name: "x", text: "_", useBox: true, position: { x: 300, y: 10 }, textSize: { x: 340, y: 0 } });
      const tell = (...textdraws: ReadonlyArray<ITextDraw>): unknown => {
        const { list } = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);

        return [getRuns(list).map(run => [run.textdrawId, countCommands(run)]), list.flushes.map(({ start, end }) => [start, end])];
      };

      // The game empties the buffer before the line itself, whose copies fill it.
      expect(tell(text)).toEqual([[["a", 64], ["a", 8]], [[0, 64], [64, 72]]]);
      expect(tell(text, { ...text, id: "b" })).toEqual([[["a", 72], ["b", 56], ["b", 16]], [[0, 64], [64, 128], [128, 144]]]);
      expect(tell(text, box, { ...text, id: "b" })).toEqual([[["a", 64], ["x", 1], ["a", 8], ["b", 40], ["b", 32]], [[0, 64], [65, 113], [113, 145]]]);
    });

    it("should keep what is painted for a font buffer with a button in it, which is told command by command", () => {
      const button = createTextDraw({ id: "b", name: "b", text: "Press ~u~ now", position: { x: 10, y: 10 } });
      const box = createTextDraw({ id: "x", name: "x", text: "_", useBox: true, position: { x: 300, y: 10 }, textSize: { x: 340, y: 0 } });
      const first = layoutScreenFrom(null, [button, box], MADE_UP_FONT_DATA, SCREEN);
      const second = layoutScreenFrom(first, [button, { ...box, position: { x: 310, y: 20 } }], MADE_UP_FONT_DATA, SCREEN);
      const [one, two] = [first, second].map(({ list }) => getRuns(list).filter(run => run.textdrawId === "b"));

      expect(one?.some(run => run.kind === ECommandKind.BUTTON)).toBe(true);
      expect(two?.every((run, index) => run === one?.[index])).toBe(true);
    });

    it("should find a TextDraw again by its id that has another place in the order", () => {
      const textdraws = Array.from({ length: 50 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: `Text ${index}` }));
      const first = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);
      const second = layoutScreenFrom(first, textdraws.slice(1), MADE_UP_FONT_DATA, SCREEN);

      // Each finds another font buffer than before, and stands where it stood.
      expect(second.textdraws).toHaveLength(49);
      expect(second.textdraws.every((laid, index) => laid.place === first.textdraws[index + 1]?.place)).toBe(true);
    });

    it("should hold on to nothing of the layouts before it", async () => {
      setFlagsFromString("--expose-gc");

      const collect = runInNewContext("gc") as () => void;
      const gone: Array<WeakRef<IScreenLayout>> = [];
      let textdraws = makeDocument(20, 9);
      let layout = layoutScreenFrom(null, textdraws, MADE_UP_FONT_DATA, SCREEN);

      for (let step = 0; step < 20; step++) {
        expect(layout.list.commands.length).toBeGreaterThan(0);
        gone.push(new WeakRef(layout));
        textdraws = textdraws.map(textdraw => ({ ...textdraw, position: { x: textdraw.position.x + 1, y: textdraw.position.y } }));
        layout = layoutScreenFrom(layout, textdraws, MADE_UP_FONT_DATA, SCREEN);
      }

      await vi.waitFor(() => {
        collect();

        expect(gone.filter(reference => reference.deref() !== undefined)).toEqual([]);
      });

      expect(layout.textdraws).toHaveLength(20);
    });
  });

  describe("the pictures", () => {
    const pictures = Array.from({ length: MAX_TEXTURES + 2 }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: index % 2 === 0 ? EFont.SPRITE : EFont.PREVIEW, text: "hud:radardisc", textSize: { x: 10, y: 10 } }));

    it("should list what the game paints for each model preview, in the order it paints them, and count the slots", () => {
      const text = createTextDraw({ id: "a", name: "a", text: "Text" });
      const layout = layoutScreenFrom(null, [text, ...pictures.slice(0, 12)], MADE_UP_FONT_DATA, SCREEN);

      expect(layout.previews).toEqual(layout.list.commands.filter(command => command.kind === ECommandKind.PREVIEW));
      expect(layout.previews).toHaveLength(6);
      expect(layout.slots).toBe(12);
    });

    it("should lay the ones the client has no slot left for out as text, until another gives its slot up", () => {
      const full = layoutScreenFrom(null, pictures, MADE_UP_FONT_DATA, SCREEN);
      const slotless = full.textdraws.filter(laid => laid.drawn.slotless).map(laid => laid.textdraw.id);

      expect(full.slots).toBe(MAX_TEXTURES);
      expect(slotless).toHaveLength(2);
      expect(slotless.map(id => full.layouts.get(id)?.kind)).toEqual([ELayoutKind.TEXT, ELayoutKind.TEXT]);

      const freed = layoutScreenFrom(full, pictures.slice(2), MADE_UP_FONT_DATA, SCREEN);

      expect(freed.textdraws.some(laid => laid.drawn.slotless)).toBe(false);
      expect(freed.slots).toBe(MAX_TEXTURES);
    });

    it("should take no slot for a sprite the client creates nothing for", () => {
      const layout = layoutScreenFrom(null, [createTextDraw({ id: "long", name: "long", font: EFont.SPRITE, text: `hud:${"x".repeat(900)}` })], MADE_UP_FONT_DATA, SCREEN);

      expect(layout.slots).toBe(0);
      expect(layout.layouts.get("long")).toBeNull();
    });
  });

  it("should lay a screen of one TextDraw out as that TextDraw is by itself", () => {
    for (const textdraw of makeDocument(30, 10)) {
      expect(layoutScreenFrom(null, [textdraw], MADE_UP_FONT_DATA, SCREEN).layouts.get(textdraw.id)).toEqual(layoutTextDraw(textdraw, MADE_UP_FONT_DATA, SCREEN));
    }
  });
});
