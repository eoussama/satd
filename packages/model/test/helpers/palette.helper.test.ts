import type { IDocument } from "../../src/types/document.type.ts";
import type { INamedColor, IPalette } from "../../src/types/palette.type.ts";
import type { ITextDraw } from "../../src/types/textdraw.type.ts";
import type { TBelow } from "../fixtures/grouped.fixture.ts";

import { describe, expect, it } from "vitest";

import { MAX_NAME_LENGTH, MAX_PALETTE_COLORS, MAX_PALETTES } from "../../src/consts/limit.const.ts";
import { EColorField } from "../../src/enums/color-field.enum.ts";
import { withAlpha } from "../../src/helpers/color.helper.ts";
import { parseDocument, serializeDocument } from "../../src/helpers/document.helper.ts";
import { bringPalettes, dropLooseColors, dropUnusedPalettes, findFreeColorName, findPaletteColor, followAgain, getNamedColor, isColorName, isSameNamed, isSamePalette, keepNamedColor, listNamed, readUsedPalettes, settleColors, settleNamed, tidyColorName, toColorName, toNamedColor, withNamedColor, withPalette, withPaletteColor } from "../../src/helpers/palette.helper.ts";
import { withNamedSetting } from "../../src/helpers/piece.helper.ts";
import { createBelow } from "../fixtures/grouped.fixture.ts";
import { edit, follow, paint, SHOP, toPalette } from "../fixtures/palette.fixture.ts";
import { toButton, toButtonDocument } from "../fixtures/piece.fixture.ts";



const GOLD = 0xF2C14EFF;
const START = paint([SHOP], { id: "a", color: GOLD, named: { color: follow("gold") } }, { id: "b", boxColor: withAlpha(GOLD, 0x80), named: { boxColor: follow("gold", 0x80) } }, { id: "c", color: GOLD });

/**
 * @description
 * Give the palette of the tests another gold
 *
 * @param color - The color
 * @returns The palette
 */
function regild(color: number): IPalette {
  return withPaletteColor(SHOP, { id: "gold", name: "gold", color });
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

describe("the name of a color", () => {
  it("should be one word of letters, digits and underscores that does not start with a digit", () => {
    expect(["gold", "_", "Gold_2", "a".repeat(MAX_NAME_LENGTH)].map(isColorName)).toEqual([true, true, true, true]);
    expect(["", "2gold", "my gold", "my-gold", "doré", "a".repeat(MAX_NAME_LENGTH + 1), "\u212A"].map(isColorName)).toEqual([false, false, false, false, false, false, false]);
  });

  it("should be what was meant as it was typed", () => {
    expect(["Or foncé", " my - gold ", "gold", "go!ld", ""].map(tidyColorName)).toEqual(["Or_fonce", "my_gold", "gold", "go!ld", ""]);
  });

  it("should be made of any text, and be one whatever that is", () => {
    expect(["Or foncé", "9 mm", "", "!!", "золото", "a.b"].map(toColorName)).toEqual(["Or_fonce", "_9_mm", "color", "color", "color", "a_b"]);
    expect(isColorName(toColorName("very ".repeat(20)))).toBe(true);
  });

  it("should be free among the others, in capitals or not, and never too long", () => {
    expect(findFreeColorName("gold", [])).toBe("gold");
    expect(findFreeColorName("gold", ["Gold", "GOLD_2"])).toBe("gold_3");
    expect(findFreeColorName("a".repeat(MAX_NAME_LENGTH), ["a".repeat(MAX_NAME_LENGTH)])).toBe(`${"a".repeat(MAX_NAME_LENGTH - 2)}_2`);
  });
});

describe("a palette", () => {
  it("should be the same as another where all of it is, and as none where there is none", () => {
    expect(isSamePalette(SHOP, structuredClone(SHOP))).toBe(true);
    expect(isSamePalette(null, undefined)).toBe(true);
    expect([null, { ...SHOP, name: "x" }, { ...SHOP, id: "x" }, { ...SHOP, colors: SHOP.colors.toReversed() }, { ...SHOP, colors: SHOP.colors.slice(1) }, regild(1)].map(other => isSamePalette(SHOP, other))).toEqual([false, false, false, false, false, false]);
  });

  it("should take a color in the place of the one of its id, or behind all, up to as many as it holds", () => {
    const full = toPalette("p", Object.fromEntries(Array.from({ length: MAX_PALETTE_COLORS }, (_, index) => [`c${index}`, index])));

    expect(regild(1).colors.map(({ color, id }) => [id, color])).toEqual([["gold", 1], ["ink", 0x10141FFF]]);
    expect(withPaletteColor(SHOP, { id: "x", name: "x", color: 2 }).colors.map(({ id }) => id)).toEqual(["gold", "ink", "x"]);
    expect([Number.NaN, -1, 1.5].map(color => regild(color).colors[0]?.color)).toEqual([0, 0xFFFFFFFF, 1]);
    expect(withPaletteColor(full, { id: "x", name: "x", color: 2 })).toBe(full);
    expect(withPaletteColor(full, { id: "c0", name: "x", color: 2 }).colors[0]?.name).toBe("x");
  });

  it("should take its place in a list by its id", () => {
    const [other, next] = [toPalette("other", {}), regild(1)];

    expect(withPalette([SHOP, other], next)).toEqual([next, other]);
    expect(withPalette([other], SHOP)).toEqual([other, SHOP]);
  });

  it("should tell what follows one of its colors which number that has", () => {
    expect(findPaletteColor([SHOP], follow("gold"))?.color).toBe(GOLD);
    expect(getNamedColor([SHOP], follow("gold", 1))).toBe(0xF2C14E01);
    expect(getNamedColor([SHOP], follow("none"))).toBeNull();
    expect(getNamedColor([], follow("gold"))).toBeNull();
    expect(toNamedColor(SHOP, SHOP.colors[0]!, 0xFF)).toEqual(follow("gold"));
    expect(toNamedColor(SHOP, SHOP.colors[0]!, 0x80)).toEqual(follow("gold", 0x80));
    expect(isSameNamed(follow("gold"), follow("gold"))).toBe(true);
    expect([undefined, follow("ink"), follow("gold", 0xFF), { ...follow("gold"), palette: "x" }].map(other => isSameNamed(follow("gold"), other))).toEqual([false, false, false, false]);
  });
});

describe("a color that follows one of a palette", () => {
  it("should be left as it is where nothing has to do with it", () => {
    const moved = edit(START, "a", { text: "x" });

    expect(settleColors(START, START)).toBe(START);
    expect(settleColors(START, moved)).toBe(moved);
    expect(settleColors(START, { ...START, name: "x" })).toMatchObject({ textdraws: START.textdraws });
  });

  it("should be free once its number was changed by itself", () => {
    const after = settleColors(START, edit(START, "a", { color: 0x112233FF }));

    expect(find(after, "a").color).toBe(0x112233FF);
    expect(find(after, "a")).not.toHaveProperty("named");
    expect(find(after, "b")).toBe(find(START, "b"));
  });

  it("should go on with an alpha of its own where only that was changed, and with none where it is that of the palette again", () => {
    const faded = settleColors(START, edit(START, "a", { color: 0xF2C14E40 }));
    const back = settleColors(faded, edit(faded, "a", { color: GOLD }));

    expect(find(faded, "a")).toMatchObject({ color: 0xF2C14E40, named: { color: follow("gold", 0x40) } });
    expect(find(back, "a").named).toEqual({ color: follow("gold") });
  });

  it("should tell what it follows once it was given another number, by that alone", () => {
    expect(keepNamedColor([SHOP], follow("gold"), 0xF2C14E40)).toEqual(follow("gold", 0x40));
    expect(keepNamedColor([SHOP], follow("gold", 0x40), GOLD)).toEqual(follow("gold"));
    expect(keepNamedColor([SHOP], follow("gold"), 5)).toBeUndefined();
    expect(keepNamedColor([], follow("gold"), GOLD)).toBeUndefined();
  });

  it("should change with the palette, and keep an alpha of its own", () => {
    const after = settleColors(START, { ...START, palettes: [regild(0x11223344)] });

    expect(find(after, "a").color).toBe(0x11223344);
    expect(find(after, "b").boxColor).toBe(0x11223380);
    expect(find(after, "c")).toBe(find(START, "c"));
  });

  it("should keep an alpha of its own that the palette comes to have for a while", () => {
    const met = settleColors(START, { ...START, palettes: [regild(0xF2C14E80)] });

    expect(find(settleColors(met, { ...met, palettes: [SHOP] }), "b")).toEqual(find(START, "b"));
  });

  it("should have the number of what it is said to follow anew, whatever that was", () => {
    expect(find(settleColors(START, edit(START, "c", { named: { color: follow("ink") } })), "c").color).toBe(0x10141FFF);
    expect(find(settleColors(START, edit(START, "a", { named: { color: follow("ink", 1) } })), "a").color).toBe(0x10141F01);
    expect(find(settleColors(paint([SHOP]), paint([SHOP], { id: "n", color: 7, named: { color: follow("gold") } })), "n").color).toBe(GOLD);
  });

  it("should be free with the number it had once what it follows is gone", () => {
    const [without, none] = [[{ ...SHOP, colors: SHOP.colors.slice(1) }], []].map(palettes => settleColors(START, { ...START, palettes })) as [IDocument, IDocument];

    for (const after of [without, none]) {
      expect(after.textdraws.map(({ boxColor, color }) => [color, boxColor])).toEqual(START.textdraws.map(({ boxColor, color }) => [color, boxColor]));
      expect(after.textdraws.some(textdraw => "named" in textdraw)).toBe(false);
    }
  });

  it("should go on where the TextDraw goes by another id", () => {
    const renamed = { ...START, textdraws: START.textdraws.map(textdraw => ({ ...textdraw, id: `${textdraw.id}2` })) };

    expect(settleColors(START, renamed)).toBe(renamed);
  });

  it("should be told by what it says and not by which value says it", () => {
    const typed = edit(START, "a", { color: 5, named: { color: { ...follow("gold") } } });

    expect(find(settleColors(START, typed), "a")).toMatchObject({ color: 5 });
    expect(find(settleColors(START, typed), "a")).not.toHaveProperty("named");
  });

  it("should be brought together for anything that has a number and what it follows", () => {
    const now = { colors: { hover: GOLD, other: "text" }, named: { hover: follow("gold") } };

    expect(settleNamed(now, now, [SHOP])).toBeNull();
    expect(settleNamed(now, now, [regild(9)])).toEqual({ colors: { hover: 9 }, named: { hover: follow("gold") } });
    expect(settleNamed(now, now, [])).toEqual({ colors: {}, named: null });
  });

  it("should be set and let go of on a TextDraw, with the others as they are", () => {
    const both = withNamedColor(find(START, "a"), EColorField.BACKGROUND_COLOR, follow("ink"));

    expect(both.named).toEqual({ color: follow("gold"), backgroundColor: follow("ink") });
    expect(withNamedColor(both, EColorField.BACKGROUND_COLOR, follow("ink"))).toBe(both);
    expect(withNamedColor(both, EColorField.COLOR, undefined).named).toEqual({ backgroundColor: follow("ink") });
    expect(withNamedColor(find(START, "a"), EColorField.COLOR, undefined)).not.toHaveProperty("named");
  });

  it("should be left out where it is not so, with the number as it is", () => {
    const odd = edit(START, "a", { color: 3 });

    expect(find(dropLooseColors(odd), "a")).toMatchObject({ color: 3 });
    expect(find(dropLooseColors(odd), "a")).not.toHaveProperty("named");
    expect(dropLooseColors(START)).toBe(START);
  });
});

describe("what a document follows", () => {
  it("should be listed with where it is", () => {
    expect(listNamed(START)).toEqual([
      { holder: "a", field: "color", named: follow("gold"), color: GOLD },
      { holder: "b", field: "boxColor", named: follow("gold", 0x80), color: 0xF2C14E80 },
    ]);
    expect([...readUsedPalettes(START)]).toEqual(["shop"]);
    expect([...readUsedPalettes(paint([SHOP], { id: "a" }))]).toEqual([]);
  });

  it("should be followed again where it was gone, but by what is another color by now or follows something else", () => {
    const [other, places] = [toPalette("other", { gold: GOLD }), listNamed(START)];
    const free = settleColors(START, { ...START, palettes: [other] });

    expect(followAgain({ ...free, palettes: [SHOP] }, places).textdraws).toEqual(START.textdraws);
    expect(followAgain(free, places)).toBe(free);
    expect(find(followAgain({ ...edit(free, "a", { color: 1 }), palettes: [SHOP] }, places), "a")).not.toHaveProperty("named");
    expect(find(followAgain({ ...edit(free, "a", { named: { color: { palette: "other", color: "gold" } } }), palettes: [SHOP, other] }, places), "a").named?.color?.palette).toBe("other");
    expect(followAgain({ ...free, palettes: [regild(1)] }, places).textdraws).toEqual(free.textdraws);
  });

  it("should bring its palettes along, the first of an id, and only those that are used and not there", () => {
    const [own, given] = [paint([], { id: "a", named: { color: follow("gold") } }), regild(1)];

    expect(bringPalettes(own, [toPalette("unused", {}), given, SHOP]).palettes).toEqual([given]);
    expect(bringPalettes(START, [given])).toBe(START);
    expect(bringPalettes(own, [])).toBe(own);
    expect(bringPalettes({ ...own, palettes: Array.from({ length: MAX_PALETTES }, (_, index) => toPalette(`p${index}`, {})) }, [SHOP]).palettes).toHaveLength(MAX_PALETTES);
  });

  it("should be all that is left of the palettes where the rest is dropped", () => {
    expect(dropUnusedPalettes({ ...START, palettes: [toPalette("x", {}), SHOP] }).palettes).toEqual([SHOP]);
    expect(dropUnusedPalettes(START)).toBe(START);
  });
});

/**
 * @description
 * What a color is to be, as the simple model of the test has it: a number, and what it follows
 */
interface IMeant {

  /**
   * @description
   * The number
   */
  color: number;

  /**
   * @description
   * What it follows, or null where it is free
   */
  named: INamedColor | null;
}

/**
 * @description
 * Do something by chance to a document and to the simple model of it: give a color a number, an alpha or something to follow, change a palette or take from it
 *
 * @param document - The document
 * @param model - What each color is to be, by the TextDraw and the field, which is changed in place
 * @param below - The source of numbers
 * @returns The document as whoever changed it leaves it, with nothing brought together
 */
function disturb(document: IDocument, model: Map<string, IMeant>, below: TBelow): IDocument {
  const index = below(document.textdraws.length);
  const target = document.textdraws[index]!;
  const field = Object.values(EColorField)[below(3)]!;
  const meant = model.get(`${target.id} ${field}`)!;
  const palette = document.palettes[below(document.palettes.length)];
  const entry = palette?.colors[below(palette.colors.length)];
  const own = document.palettes.flatMap(({ colors, id }) => colors.map(color => ({ ...color, palette: id })));
  const see = (named: INamedColor) => own.find(({ id, palette: of }) => id === named.color && of === named.palette);
  const change = (value: Partial<ITextDraw>): IDocument => edit(document, target.id, value);
  const refresh = (next: IDocument): IDocument => {
    const colors = next.palettes.flatMap(({ colors: all, id }) => all.map(color => ({ ...color, palette: id })));

    for (const one of model.values()) {
      const found = colors.find(({ id, palette: of }) => id === one.named?.color && of === one.named.palette);

      if (one.named !== null) {
        one.color = found === undefined ? one.color : one.named.alpha === undefined ? found.color : withAlpha(found.color, one.named.alpha);
        one.named = found === undefined ? null : one.named;
      }
    }

    return next;
  };

  switch (below(6)) {
    case 0: {
      const color = below(5) * 0x01010101;
      const followed = meant.named === null ? undefined : see(meant.named);

      // Only what is another number than it was is a change of it.
      if (color !== meant.color) {
        meant.named = followed === undefined || withAlpha(followed.color, 0) !== withAlpha(color, 0) ? null : { palette: followed.palette, color: followed.id, ...(color & 0xFF) === (followed.color & 0xFF) ? null : { alpha: color & 0xFF } };
      }

      meant.color = color;

      return change({ [field]: color });
    }

    case 1: {
      const [color, followed] = [withAlpha(meant.color, below(256)), meant.named === null ? undefined : see(meant.named)];

      if (color !== meant.color && followed !== undefined) {
        meant.named = { palette: followed.palette, color: followed.id, ...(color & 0xFF) === (followed.color & 0xFF) ? null : { alpha: color & 0xFF } };
      }

      meant.color = color;

      return change({ [field]: color });
    }

    case 2: {
      if (palette === undefined || entry === undefined) {
        return document;
      }

      const named = { palette: palette.id, color: entry.id, ...below(2) === 0 ? null : { alpha: below(256) } };

      meant.named = named;
      meant.color = named.alpha === undefined ? entry.color : withAlpha(entry.color, named.alpha);

      return change({ named: { ...target.named, [field]: named } });
    }

    case 3:
      return palette === undefined || entry === undefined ? document : refresh({ ...document, palettes: withPalette(document.palettes, withPaletteColor(palette, { ...entry, color: below(5) * 0x01010101 })) });

    case 4:
      return palette === undefined || below(3) > 0 ? document : refresh({ ...document, palettes: withPalette(document.palettes, { ...palette, colors: palette.colors.filter(color => color !== entry) }) });

    default:
      return palette === undefined || below(6) > 0 ? document : refresh({ ...document, palettes: document.palettes.filter(other => other !== palette) });
  }
}

describe("a document whose colors and palettes are changed by chance", () => {
  it("should have each color as a simple model of it says, whatever was changed, and be written and read back as it is", () => {
    for (let seed = 0; seed < 300; seed++) {
      const below = createBelow(seed);
      let document = paint([toPalette("p", { a: 0x01010101, b: 0x020202FF }), toPalette("q", { a: 0x03030303 })], { id: "x" }, { id: "y" }, { id: "z" });
      const model = new Map(document.textdraws.flatMap(textdraw => Object.values(EColorField).map(field => [`${textdraw.id} ${field}`, { color: textdraw[field], named: null } as IMeant] as const)));

      for (let step = 0; step < 40; step++) {
        const changed = disturb(document, model, below);
        const settled = settleColors(document, changed);

        for (const [key, { color, named }] of model) {
          const [id = "", field = ""] = key.split(" ");
          const textdraw = find(settled, id);

          expect([textdraw[field as "color"], textdraw.named?.[field as "color"] ?? null], `${seed} ${step} ${key}`).toEqual([color, named]);
        }

        expect(settleColors(settled, settled)).toBe(settled);
        expect(dropLooseColors(settled)).toBe(settled);
        document = settled;
      }

      expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
    }
  });
});

describe("a color what is ready-made is set to", () => {
  const values = { ...toButton().values, color: GOLD };
  const button = toButtonDocument({ values, named: { color: follow("gold") } }, [SHOP]);

  it("should change with the palette it follows, and be free once that is gone", () => {
    const changed = settleColors(button, { ...button, palettes: [regild(0x112233FF)] });

    expect(changed.groups[0]?.piece).toEqual({ ...button.groups[0]!.piece, values: { ...values, color: 0x112233FF } });
    expect(changed.textdraws).toBe(button.textdraws);

    const free = settleColors(button, { ...button, palettes: [] });

    expect(free.groups[0]?.piece).toEqual(toButton({ values }));
    expect(followAgain({ ...free, palettes: [SHOP] }, listNamed(button)).groups).toEqual(button.groups);
  });

  it("should follow nothing once it is given another number, and count as a use of its palette", () => {
    const [group] = button.groups;
    const set = settleColors(button, { ...button, groups: [{ ...group!, piece: { ...group!.piece!, values: { ...values, color: 0x000000FF } } }] });

    expect(set.groups[0]?.piece?.named).toBeUndefined();
    expect([...readUsedPalettes(button)]).toEqual([SHOP.id]);
    expect(dropUnusedPalettes(set).palettes).toEqual([]);
    expect(listNamed(button)).toHaveLength(1);
    expect(dropLooseColors({ ...button, palettes: [regild(1)] }).groups[0]?.piece?.named).toBeUndefined();
  });

  it("should be the number of another color once it follows that, though nothing gave it one", () => {
    const [group] = button.groups;
    const set = settleColors(button, { ...button, groups: [{ ...group!, piece: withNamedSetting(group!.piece!, "color", follow("ink")) }] });

    expect(set.groups[0]?.piece).toEqual(toButton({ values: { ...values, color: 0x10141FFF }, named: { color: follow("ink") } }));
  });

  it("should not be taken for one of a TextDraw that goes by the same id", () => {
    const both = settleColors(button, { ...button, textdraws: button.textdraws.map((textdraw, index) => index === 0 ? { ...textdraw, id: "buy", color: GOLD, named: { color: follow("gold") } } : textdraw) });
    const changed = settleColors(both, { ...both, textdraws: both.textdraws.map(textdraw => textdraw.id === "buy" ? { ...textdraw, color: 0x000000FF } : textdraw) });

    expect(changed.textdraws[0]?.named).toBeUndefined();
    expect(changed.groups[0]?.piece?.named).toEqual({ color: follow("gold") });
  });
});
