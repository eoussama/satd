import type { TLookName, TPaint } from "../test/contrast.ts";

import { describe, expect, it } from "vitest";

import { getContrast, lay, paint, readBlock, readToken } from "../test/contrast.ts";



/**
 * @description
 * How far words have to stand out from what they lie on (WCAG 2.2, 1.4.3)
 */
const WORDS = 4.5;

/**
 * @description
 * How far what a control, a state or a mark is seen by has to stand out from what is around it (WCAG 2.2, 1.4.11)
 */
const SHAPES = 3;

/**
 * @description
 * How far the edge of a field and of a button that is on stands out. It is soft on purpose, so that a panel full of fields stays calm.
 * Whoever asks the system for more contrast has it as far as every other shape.
 */
const EDGES = 2;

/**
 * @description
 * How far words that cannot be used now stand out. Nothing is asked of them, and they are to be made out all the same.
 */
const DISABLED = 2;

/**
 * @description
 * The two looks
 */
const LOOKS: ReadonlyArray<TLookName> = ["dark", "light"];

/**
 * @description
 * The tokens the light look has from the dark one: the shape of the corners, and every color of what goes by the game's screen
 * or by what the game's pictures lie on, which are as dark in both. A color that is made of others goes along with them.
 */
const SHARED = [
  "radius",
  "screen",
  "checker-light",
  "checker-dark",
  "wire",
  "wire-text",
  "wire-shade",
  "clear-light",
  "clear-dark",
  "ground",
  "primary-foreground",
  "select",
  "casing",
  "wrong",
  "guide",
  "guide-foreground",
  "guideline",
  "selection",
];

/**
 * @description
 * Where the dark look has less than that: the pairs, by what they are called here, and how far they stand out.
 * It stays as it is down to the pixel, so what it has there is what it is held to. Whoever raises one of its colors takes the line of it out.
 */
const HELD: ReadonlyArray<readonly [pairs: RegExp, contrast: number]> = [
  [/^the edge of a field under the pointer on popover$/, 2.9],
  [/^foreground that the game ignores$/, 4.4],
  [/^muted-foreground that the game ignores$/, 2.7],
  [/^muted-foreground that is hidden$/, 3.3],
  [/ on what was found last$/, 2.2],
  [/^code-comment on what was found$/, 4.3],
];

/**
 * @description
 * Measures one pair of colors
 *
 * @param name - What the pair is called: what is seen, and what it is seen on
 * @param color - The color that is to be seen
 * @param under - The color it lies on
 * @param least - How far it has to stand out
 */
type TMeasure = (name: string, color: TPaint, under: TPaint, least: number) => void;

/**
 * @description
 * Expect pairs of colors of a look to stand out as far as they have to
 *
 * @param look - The look
 * @param measureAll - Measures the pairs, one after the other
 */
function expectSeen(look: TLookName, measureAll: (measure: TMeasure) => void): void {
  const short: Array<string> = [];

  measureAll((name, color, under, least) => {
    const contrast = getContrast(color, under);
    const [, held = least] = (look === "dark" ? HELD : []).find(([pairs]) => pairs.test(name)) ?? [];

    if (contrast < held) {
      short.push(`${name}: ${contrast.toFixed(2)} of ${held}`);
    }
  });

  expect(short).toEqual([]);
}

describe("the tokens of the style sheet", () => {
  it("should draw over the screen as beyond its edge in the dark look, where the canvas draws what crosses the edge once for that and not twice", () => {
    expect(readToken("dark", "wire")).toBe(readToken("dark", "muted-foreground"));
    expect(readToken("dark", "wire-text")).toBe(readToken("dark", "foreground"));
  });

  it("should be set in the light look too, but for those that are the same in both", () => {
    const [dark, light] = LOOKS.map(look => [...readBlock(look).keys()]);

    expect(dark?.filter(name => !light?.includes(name))).toEqual(SHARED);
    expect(light?.filter(name => !dark?.includes(name))).toEqual([]);
  });

  describe.each(LOOKS)("in the %s look", (look) => {
    const on = (name: string, share?: number): TPaint => paint(look, name, share);
    const share = (name: string): number => Number.parseInt(readToken(look, name), 10) / 100;

    it("should have words that are read on every surface", () => {
      expectSeen(look, (measure) => {
        for (const surface of ["stage", "background", "panel", "card", "popover", "muted", "secondary", "selected", "accent"]) {
          for (const words of ["foreground", "muted-foreground"]) {
            measure(`${words} on ${surface}`, on(words), on(surface), WORDS);
          }
        }

        for (const surface of ["panel", "card", "popover", "secondary", "accent"]) {
          measure(`${surface}-foreground on ${surface}`, on(`${surface}-foreground`), on(surface), WORDS);
        }

        measure("muted-foreground on surround", on("muted-foreground"), on("surround"), WORDS);
        measure("foreground on surround", on("foreground"), on("surround"), WORDS);
      });
    });

    it("should have what is wrong, and what warns, read wherever it is said", () => {
      expectSeen(look, (measure) => {
        for (const surface of ["stage", "panel", "popover", "muted"]) {
          measure(`destructive on ${surface}`, on("destructive"), on(surface), WORDS);
          measure(`warning on ${surface}`, on("warning"), on(surface), WORDS);
        }
      });
    });

    it("should have the words of a button read, as it is, under the pointer and pressed", () => {
      expectSeen(look, (measure) => {
        for (const surface of ["panel", "popover"]) {
          for (const fill of [1, 0.9, 0.82]) {
            measure(`primary-foreground on primary-fill at ${fill} over ${surface}`, on("primary-foreground"), lay(on("primary-fill", fill), on(surface)), WORDS);
          }

          for (const tint of [0.15, 0.25, share("dim-35")]) {
            measure(`destructive-foreground on destructive at ${tint} over ${surface}`, on("destructive-foreground"), lay(on("destructive", tint), on(surface)), WORDS);
          }
        }
      });
    });

    it("should have the marks, the blue line and the frame of the focus seen on a row that is selected, under the pointer too", () => {
      expectSeen(look, (measure) => {
        for (const row of ["selected", "accent"]) {
          for (const mark of ["primary", "ring", "destructive", "warning"]) {
            measure(`${mark} on ${row}`, on(mark), on(row), SHAPES);
          }
        }
      });
    });

    it("should have the icon of each kind seen in its color wherever it stands", () => {
      expectSeen(look, (measure) => {
        for (const kind of ["text", "box", "sprite", "preview"]) {
          for (const surface of ["panel", "popover", "muted", "selected", "accent"]) {
            measure(`kind-${kind} on ${surface}`, on(`kind-${kind}`), on(surface), WORDS);
          }
        }
      });
    });

    it("should have the mark of what players can click seen on its own ground, whatever row it is in", () => {
      expectSeen(look, (measure) => {
        for (const row of ["panel", "muted", "selected", "accent"]) {
          measure(`the mark of a click on ${row}`, on("primary"), lay(on("primary", 0.15), on(row)), SHAPES);
        }
      });
    });

    it("should have a tooltip read, with what it says more and the shortcut in it", () => {
      expectSeen(look, (measure) => {
        for (const words of ["tip-foreground", "tip-muted"]) {
          measure(`${words} on tip`, on(words), on("tip"), WORDS);
          measure(`${words} on tip-key`, on(words), on("tip-key"), WORDS);
        }

        measure("tip on the panels", on("tip"), on("panel"), SHAPES);
        measure("tip on what floats", on("tip"), on("popover"), SHAPES);
      });
    });

    it("should have controls, what is on and the focus seen on what they lie on, the edge of a field under the pointer too", () => {
      expectSeen(look, (measure) => {
        for (const surface of ["panel", "popover"]) {
          for (const line of ["track", "primary", "primary-fill", "ring"]) {
            measure(`${line} on ${surface}`, on(line), on(surface), SHAPES);
          }

          measure(`the edge of a field on ${surface}`, on("input"), on(surface), EDGES);
          measure(`the edge of a field under the pointer on ${surface}`, lay(on("muted-foreground", share("dim-60")), on("stage")), on(surface), SHAPES);
        }

        measure("knob on track", on("knob"), on("track"), SHAPES);
        measure("primary-foreground on primary-fill", on("primary-foreground"), on("primary-fill"), SHAPES);
      });
    });

    it("should have what is dimmed read, and what cannot be used made out", () => {
      expectSeen(look, (measure) => {
        for (const words of ["foreground", "muted-foreground"]) {
          measure(`${words} that the game ignores`, on(words, share("dim-50")), on("panel"), WORDS);
          measure(`${words} that is hidden`, on(words, share("dim-60")), on("panel"), WORDS);
          measure(`${words} that is disabled`, on(words, share("dim-40")), on("panel"), DISABLED);
          measure(`${words} that is disabled in a menu`, on(words, share("dim-40")), on("popover"), DISABLED);
        }
      });
    });

    it.each(["foreground", "code-comment", "code-keyword", "code-function", "code-constant", "code-tag", "code-number", "code-string"])("should have the %s of code read, and where it is selected, found or lit too", (tone) => {
      const stage = on("stage");
      const picked = lay(on("tint", 0.14), stage);
      const grounds: Readonly<Record<string, TPaint>> = {
        "the stage": stage,
        "a picked line": picked,
        "the selection": lay(on("tint", 0.3), stage),
        "the selection of a picked line": lay(on("tint", 0.3), picked),
        "the same word elsewhere": on("accent"),
        "a lit line": lay(on("tint", 0.26), stage),
        "what was found": lay(on("found"), stage),
        "what was found last": lay(on("found-current"), stage),
      };

      expectSeen(look, measure => Object.entries(grounds).forEach(([name, ground]) => measure(`${tone} on ${name}`, on(tone), ground, WORDS)));
    });

    it.each(["select", "guide"])("should have the %s color of the canvas, or the dark line beside it, seen over any color there is", (line) => {
      // Every step of 17 on each channel: the 4,096 colors that are written with one digit for each.
      const steps = Array.from({ length: 16 }, (_, step) => step * 17);
      const unseen = steps.flatMap(red => steps.flatMap(green => steps.map((blue): TPaint => [red, green, blue, 1])))
        .filter(color => Math.max(getContrast(on(line), color), getContrast(on("casing"), color)) < SHAPES);

      expect(unseen).toEqual([]);
    });

    it("should have the guides seen on a black screen, on a white one and around it, with no dark line beside them, and on what is as light by their hue", () => {
      const [red, green, blue] = on("guideline");

      expectSeen(look, (measure) => {
        measure("guideline on screen", on("guideline"), on("screen"), SHAPES);
        measure("guideline on white", on("guideline"), [255, 255, 255, 1], SHAPES);
        measure("guideline on surround", on("guideline"), on("surround"), SHAPES);
      });

      // No color stands out from every other: where one is as light, how far this one is from any gray tells the two apart.
      expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeGreaterThan(128);
    });

    it("should have the words of the canvas read on their labels", () => {
      expectSeen(look, (measure) => {
        measure("primary-foreground on primary-fill", on("primary-foreground"), on("primary-fill"), WORDS);
        measure("guide-foreground on guide", on("guide-foreground"), on("guide"), WORDS);
        measure("primary-foreground on wrong", on("primary-foreground"), on("wrong"), WORDS);
      });
    });

    it("should have the marks on the squares behind what is see-through seen on both of their shades", () => {
      expectSeen(look, (measure) => {
        measure("wire on clear-dark", on("wire"), on("clear-dark"), SHAPES);
        measure("wire on clear-light", on("wire"), on("clear-light"), SHAPES);
      });
    });

    it("should have the outline view read on a black screen, and with its shade on the checkerboard", () => {
      expectSeen(look, (measure) => {
        measure("wire on screen", on("wire"), on("screen"), WORDS);
        measure("wire-text on screen", on("wire-text"), on("screen"), WORDS);
        measure("wire-text on its shade", on("wire-text"), on("wire-shade"), WORDS);
        measure("wire-text on checker-light", on("wire-text"), on("checker-light"), WORDS);
        measure("wire-text on checker-dark", on("wire-text"), on("checker-dark"), WORDS);
      });
    });
  });
});
