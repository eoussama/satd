import type { IDocument, INamedColor, IPalette, ITextDraw } from "@satd/model";

import type { IPrefab } from "../src/index.ts";

import { dropLooseColors, EColorField, getNamedColor, settleColors, withNamedColor, withPalette, withPaletteColor } from "@satd/model";
import { describe, expect, it } from "vitest";

import { countVersion, createCopyContent, createMark, createPrefab, followPrefab, listChanges, putBack, readParts, trackCopies, updateCopies } from "../src/index.ts";
import { draw, edit, hold, listUnlike, nameIn, put, revise } from "./fixtures/prefab.fixture.ts";



const [GOLD, INK, RED] = [0xF2C14EFF, 0x10141FFF, 0xFF0000FF];
const SHOP: IPalette = { id: "shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: GOLD }, { id: "ink", name: "ink", color: INK }] };
const UNUSED: IPalette = { id: "unused", name: "Unused", colors: [] };

/**
 * @description
 * A card whose name is gold and whose back is ink with an alpha of its own, made in a document with one palette more
 */
const CARD: IPrefab = createPrefab(settleColors(draw(), {
  ...draw(hold("card", { id: "back", name: "back", named: { boxColor: follow("ink", 0x80) } }, { id: "name", name: "name", position: { x: 20, y: 9 }, named: { color: follow("gold") } }, { id: "price", name: "price", position: { x: 20, y: 30 } })),
  palettes: [UNUSED, SHOP],
}), "card", { id: "p", name: "Card", now: 1000 });

const SCREEN = put(draw(), CARD, { x: 100, y: 50 });

/**
 * @description
 * Follow a color of the palette of the tests
 *
 * @param color - The id of the color
 * @param alpha - The alpha of its own, none unless given
 * @returns What is followed
 */
function follow(color: string, alpha?: number): INamedColor {
  return { palette: "shop", color, ...alpha === undefined ? null : { alpha } };
}

/**
 * @description
 * Give a color of the palette of the tests another number in a document
 *
 * @param document - The document
 * @param id - The id of the color
 * @param color - The number
 * @returns The document, with what follows the color as that has it
 */
function repaint(document: IDocument, id: string, color: number): IDocument {
  const palettes = document.palettes.map(palette => palette.id === "shop" ? withPaletteColor(palette, { id, name: id, color }) : palette);

  return settleColors(document, { ...document, palettes });
}

/**
 * @description
 * Take a color out of the palette of the tests in a document, or all of the palette
 *
 * @param document - The document
 * @param id - The id of the color, or null for the palette
 * @returns The document, with what followed it free
 */
function strip(document: IDocument, id: string | null): IDocument {
  const palettes = id === null ? [] : document.palettes.map(palette => ({ ...palette, colors: palette.colors.filter(color => color.id !== id) }));

  return settleColors(document, { ...document, palettes });
}

/**
 * @description
 * Change a TextDraw of a document the way the editor does, which notes what is a copy's own of that
 *
 * @param document - The document
 * @param id - The id of the TextDraw
 * @param change - What is other about it
 * @returns The document
 */
function touch(document: IDocument, id: string, change: Partial<ITextDraw>): IDocument {
  return trackCopies(document, settleColors(document, edit(document, id, change)));
}

/**
 * @description
 * Find a TextDraw of a document
 *
 * @param document - The document
 * @param id - Its id
 * @returns The TextDraw
 */
function find(document: IDocument, id: string): ITextDraw {
  return document.textdraws.find(textdraw => textdraw.id === id)!;
}

describe("a prefab whose colors follow a palette", () => {
  it("should have the palettes it uses and no others, and hand them on to what is made of it", () => {
    expect(CARD.document.palettes).toEqual([SHOP]);
    expect(createCopyContent(CARD).palettes).toEqual([SHOP]);
    expect(SCREEN.palettes).toEqual([SHOP]);
    expect(find(SCREEN, "name")).toMatchObject({ color: GOLD, named: { color: follow("gold") }, part: "name" });
  });

  it("should be in the version it was whatever the palette becomes, but not once a color is let go of or follows another", () => {
    const count = (change: (document: IDocument) => IDocument): number => countVersion(createMark(CARD.document, 1000), CARD.document, change(CARD.document), 2000).version;

    expect(count(document => repaint(document, "gold", RED))).toBe(1000);
    expect(count(document => strip(document, "gold"))).toBe(1000);
    expect(count(document => ({ ...document, palettes: [{ ...SHOP, name: "Bank" }] }))).toBe(1000);
    expect(count(document => ({ ...document, textdraws: document.textdraws.map(textdraw => withNamedColor(textdraw, EColorField.COLOR, undefined)) }))).toBe(2000);
    expect(count(document => settleColors(document, edit(document, "name", { named: { color: follow("ink") } })))).toBe(2000);
    // The palette goes with the last thing that follows it, which says nothing of why.
    expect(count(document => ({ ...document, palettes: [], textdraws: document.textdraws.map(({ named: _named, ...textdraw }) => textdraw) }))).toBe(2000);
  });
});

describe("a copy of such a prefab", () => {
  it("should have nothing of its own and not be unlike, whatever the palette becomes in the one, in the other or in both", () => {
    const changes = [(document: IDocument) => repaint(document, "gold", RED), (document: IDocument) => strip(document, "gold"), (document: IDocument) => strip(document, null)];

    for (const change of changes) {
      const changed = change(SCREEN);

      expect(trackCopies(SCREEN, changed)).toBe(changed);
      expect([...listUnlike(changed, revise(CARD, change))]).toEqual([]);
    }

    expect([...listUnlike(repaint(SCREEN, "gold", RED), revise(CARD, document => document))]).toEqual([]);
    expect([...listUnlike(SCREEN, revise(CARD, document => repaint(document, "gold", RED)))]).toEqual([]);
  });

  it("should have a color as its own once it is let go of, is another, or has an alpha of its own", () => {
    const own = (change: Partial<ITextDraw>) => find(touch(SCREEN, "name", change), "name").own;

    expect(own({ color: RED })).toEqual(["color"]);
    expect(own({ color: 0xF2C14E40 })).toEqual(["color"]);
    expect(own({ named: undefined })).toEqual(["color"]);
    expect(own({ named: { color: follow("ink") } })).toEqual(["color"]);
    expect(find(touch(SCREEN, "price", { named: { color: follow("gold") } }), "price").own).toEqual(["color"]);
    expect(own({ text: "Rifle" })).toEqual(["text"]);
  });

  it("should have it as its own though the palette loses the color in the same step, where it was given a number", () => {
    const stripped = { ...SCREEN, palettes: [{ ...SHOP, colors: SHOP.colors.slice(1) }] };

    expect(find(trackCopies(SCREEN, settleColors(SCREEN, edit(stripped, "name", { color: RED }))), "name").own).toEqual(["color"]);
  });

  it("should follow the prefab from a number to a color of a palette and back, and bring the palette along", () => {
    const plain = createPrefab(draw(hold("card", { id: "name", name: "name" })), "card", { id: "p", name: "Card", now: 1000 });
    const gilded = revise(plain, () => CARD.document);
    const screen = put(draw(), plain);
    const followed = updateCopies(screen, gilded, nameIn(screen));
    const back = updateCopies(followed, { ...gilded, document: plain.document, version: 3000 }, nameIn(followed));

    expect(followed.palettes).toEqual([SHOP]);
    expect(find(followed, "name")).toMatchObject({ color: GOLD, named: { color: follow("gold") } });
    expect(find(back, "name")).not.toHaveProperty("named");
  });

  it("should have the palette the document takes before that of the prefab, and the colors of the one it has already", () => {
    const own = withPaletteColor(SHOP, { id: "gold", name: "gold", color: RED });
    const plain = put(draw(), createPrefab(draw(hold("card", { id: "name", name: "name" })), "card", { id: "p", name: "Card", now: 1 }));
    const [given, had] = [updateCopies(plain, CARD, { ...nameIn(plain), palettes: [own] }), updateCopies({ ...plain, palettes: [own] }, CARD, nameIn(plain))];

    for (const followed of [given, had]) {
      expect(followed.palettes).toEqual([own]);
      expect(find(followed, "name")).toMatchObject({ color: RED, named: { color: follow("gold") } });
    }
  });

  it("should be brought up to date in a project with other colors, and go on following those", () => {
    const other = repaint(SCREEN, "gold", RED);
    const next = revise(CARD, document => edit(document, "name", { text: "Rifle" }));
    const followed = updateCopies(other, next, nameIn(other));

    expect(find(followed, "name")).toMatchObject({ text: "Rifle", color: RED, named: { color: follow("gold") } });
    expect(find(repaint(followed, "gold", INK), "name").color).toBe(INK);
    expect(trackCopies(other, followed)).toBe(followed);
  });

  it("should keep a color of its own as the prefab goes from one to another, with what that follows and with its number", () => {
    const own = touch(repaint(SCREEN, "ink", RED), "name", { named: { color: follow("ink") } });
    const followed = followPrefab(own, revise(CARD, document => edit(document, "name", { text: "Rifle" })), nameIn(own), copy => copy);

    expect(find(followed, "name")).toMatchObject({ text: "Rifle", color: RED, named: { color: follow("ink") }, own: ["color"] });
  });

  it("should follow the color again once that is put back, with the number the project has for it", () => {
    const other = repaint(SCREEN, "gold", INK);

    for (const change of [{ color: RED }, { named: undefined }, { color: 0x10141F40 }]) {
      const own = touch(other, "name", change);
      const back = putBack(own, "Card", CARD, nameIn(own), listChanges(own, "Card"));

      expect(listChanges(own, "Card")).toHaveLength(1);
      expect(find(back, "name")).toEqual(find(other, "name"));
      expect(listChanges(trackCopies(own, back), "Card")).toEqual([]);
    }
  });
});

/**
 * @description
 * Make what draws numbers by chance, the same ones each time for the same seed
 *
 * @param seed - Where it begins
 * @returns Gives a whole number from 0 to below the one it is given
 */
function createBelow(seed: number): (limit: number) => number {
  let state = seed + 1;

  return (limit) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

    return Math.floor(state / 2_147_483_648 * limit);
  };
}

/**
 * @description
 * Change a color of a document by chance: its number, its alpha, or what it follows
 *
 * @param document - The document
 * @param below - Draws the numbers
 * @returns The document after that, with its colors as its palettes have them
 */
function recolor(document: IDocument, below: (limit: number) => number): IDocument {
  const target = document.textdraws[below(document.textdraws.length)]!;
  const field = Object.values(EColorField)[below(3)]!;
  const named = [undefined, follow("gold"), follow("ink"), follow("ink", below(3)), { palette: "gone", color: "gold" }][below(5)];
  const next = below(2) === 0 ? { ...target, [field]: below(4) * 0x01010101 } : withNamedColor(target, field, named);

  return settleColors(document, { ...document, textdraws: document.textdraws.map(textdraw => textdraw === target ? next : textdraw) });
}

/**
 * @description
 * Change the palette of a document by chance, or do nothing to it
 *
 * @param document - The document
 * @param below - Draws the numbers
 * @returns The document after that
 */
function repalette(document: IDocument, below: (limit: number) => number): IDocument {
  switch (below(6)) {
    case 0: return strip(document, ["gold", "ink"][below(2)]!);

    case 1: return settleColors(document, { ...document, palettes: withPalette(document.palettes, SHOP) });

    default: return repaint(document, ["gold", "ink"][below(2)]!, below(4) * 0x01010101);
  }
}

describe("a copy and its prefab whose colors follow palettes, each changed by chance", () => {
  it("should be alike in every color that is not the copy's own, keep those that are, and have each as the palettes of the document have it", () => {
    for (let seed = 0; seed < 150; seed++) {
      const below = createBelow(seed);
      let prefab = CARD;
      let screen = put(put({ ...draw({ id: "a", name: "a" }), palettes: [SHOP] }, prefab), prefab, { x: 200, y: 0 });

      for (let round = 0; round < 12; round++) {
        const repainted = repalette(screen, below);

        // What the palette does is nothing that was done to a copy.
        expect(trackCopies(screen, repainted), `${seed}`).toBe(repainted);
        screen = trackCopies(repainted, recolor(repainted, below));

        for (const document of [repalette(prefab.document, below), recolor(prefab.document, below)]) {
          prefab = { ...prefab, document, ...countVersion(prefab, prefab.document, document, round * 10 + 2000) };
        }

        const followed = updateCopies(screen, prefab, nameIn(screen));

        expect(dropLooseColors(followed), `${seed}`).toBe(followed);
        expect(trackCopies(screen, followed), `${seed}`).toBe(followed);
        expect(updateCopies(followed, prefab, nameIn(followed)), `${seed}`).toBe(followed);

        for (const { textdraws } of readParts(followed).values()) {
          for (const [part, textdraw] of textdraws) {
            const [from, before] = [find(prefab.document, part), find(screen, textdraw.id)];

            for (const field of Object.values(EColorField)) {
              const read = (of: ITextDraw) => of.named?.[field] ?? of[field];
              const link = from.named?.[field];

              if (textdraw.own?.includes(field) === true) {
                expect([read(textdraw), textdraw[field]], `${seed} ${part} ${field}`).toEqual([read(before), before[field]]);
              }
              else if (screen !== followed && link === undefined) {
                expect(read(textdraw), `${seed} ${part} ${field}`).toEqual(from[field]);
              }
              else if (screen !== followed && textdraw.named?.[field] !== undefined) {
                expect(textdraw.named[field], `${seed} ${part} ${field}`).toEqual(link);
              }
              else if (screen !== followed && link !== undefined) {
                // The palette of the document has no such color, or none of it at all.
                expect([getNamedColor(followed.palettes, link), textdraw[field]], `${seed} ${part} ${field}`).toEqual([null, from[field]]);
              }
            }
          }
        }

        screen = followed;
      }
    }
  });
});
