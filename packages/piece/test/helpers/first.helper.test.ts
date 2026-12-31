import type { IPieceShape, TPieceKind, TPieceValues } from "@satd/model";

import { readFileSync } from "node:fs";

import { DOT_STOPS, EFont, EPieceKind, formatFloat32, isSpriteFont, PIECE_SETTINGS } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layPiece } from "../../src/index.ts";
import { find, lay, readCover, SCREEN, SCREENS, toEdges, toPixels, toShape } from "../fixtures/piece.fixture.ts";



/**
 * @description
 * Makes numbers that look as if they were drawn at random, and are the same each time
 *
 * @param seed - Where it begins
 * @returns Gives the next number, from 0 up to 1
 */
function createRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state * 48_271) % 2_147_483_647;

    return state / 2_147_483_647;
  };
}

/**
 * @description
 * List places that fall on the pixels of a screen in every way
 *
 * @param count - How many
 * @returns The places, in canvas units
 */
function listPlaces(count: number): Array<readonly [x: number, y: number]> {
  return Array.from({ length: count }, (_, index) => [20 + index * 3.37, 31 + index * 2.13] as const);
}

/**
 * @description
 * Count how often each pixel of a frame is filled by plain rectangles
 *
 * @param shape - What is laid out
 * @param screen - The screen it is looked at on
 * @returns For each number of times how many pixels are filled as often, and how many are filled outside of the frame
 */
function countFilled(shape: IPieceShape, screen: IPieceShape["screen"]): { readonly counts: ReadonlyMap<number, number>; readonly outside: number } {
  const spans = layPiece(shape).filter(({ font }) => isSpriteFont(font)).map(part => toPixels(part, screen));
  const [left, top] = [Math.min(...spans.map(({ columns }) => columns.start)), Math.min(...spans.map(({ rows }) => rows.start))];
  const [right, bottom] = [Math.max(...spans.map(({ columns }) => columns.end)), Math.max(...spans.map(({ rows }) => rows.end))];
  const filled = new Uint8Array((right - left) * (bottom - top));
  const counts = new Map<number, number>();

  for (const { columns, rows } of spans) {
    for (let row = rows.start; row < rows.end; row++) {
      for (let column = columns.start; column < columns.end; column++) {
        filled[(row - top) * (right - left) + column - left]!++;
      }
    }
  }

  filled.forEach(times => counts.set(times, (counts.get(times) ?? 0) + 1));

  const unit = { x: screen.width / 640, y: screen.height / 448 };
  const isWithin = Math.abs(left - shape.place.x * unit.x) < 1.01 && Math.abs(right - (shape.place.x + shape.size.x) * unit.x) < 1.01
    && Math.abs(top - shape.place.y * unit.y) < 1.01 && Math.abs(bottom - (shape.place.y + shape.size.y) * unit.y) < 1.01;

  return { counts, outside: isWithin ? 0 : 1 };
}

/**
 * @description
 * Tell how much of a pixel at a round corner an ideal one covers
 *
 * @param x - The column, from the first the straight edge fills
 * @param y - The row, from the first the straight edge fills
 * @param radius - The radius of the corner, in pixels
 * @returns From 0 to 1
 */
function readIdeal(x: number, y: number, radius: number): number {
  const parts = 8;
  let covered = 0;

  for (let index = 0; index < parts * parts; index++) {
    const [across, down] = [x + (index % parts + 0.5) / parts, y + (Math.floor(index / parts) + 0.5) / parts];
    const isIn = across >= 0 && down >= 0 && (across >= radius || down >= radius || Math.hypot(radius - across, radius - down) <= radius);

    covered += isIn ? 1 : 0;
  }

  return covered / (parts * parts);
}

describe("how what is ready-made is made, version 1", () => {
  describe("its parts", () => {
    it.each<[TPieceKind, TPieceValues, ReadonlyArray<string>]>([
      [EPieceKind.PANEL, {}, ["panel_top_left", "panel_top_right", "panel_bottom_left", "panel_bottom_right", "panel_fill", "panel_sides"]],
      [EPieceKind.PANEL, { corner: 0 }, ["panel_fill"]],
      [EPieceKind.PANEL, { corner: 50 }, ["panel_top_left", "panel_top_right", "panel_fill"]],
      [EPieceKind.BUTTON, {}, ["button_top_left", "button_top_right", "button_bottom_left", "button_bottom_right", "button_fill", "button_sides", "button_label"]],
      [EPieceKind.BUTTON, { corner: 0 }, ["button_fill", "button_label"]],
      [EPieceKind.BUTTON, { corner: 224 }, ["button_top_left", "button_top_right", "button_fill", "button_label"]],
      [EPieceKind.FRAME, {}, ["frame_top", "frame_bottom", "frame_left", "frame_right"]],
      [EPieceKind.GRADIENT, { steps: 3 }, ["gradient_1", "gradient_2", "gradient_3"]],
      [EPieceKind.BAR, {}, ["bar_back", "bar_fill"]],
      [EPieceKind.BAR, { full: 0 }, ["bar_back", "bar_fill"]],
      [EPieceKind.WINDOW, {}, ["window_bar_left", "window_bar_right", "window_bar", "window_bar_sides", "window_bottom_left", "window_bottom_right", "window_body", "window_body_sides", "window_title"]],
      [EPieceKind.WINDOW, { corner: 0 }, ["window_bar", "window_body", "window_title"]],
    ])("should be those of a %s set to %o, in the order they are drawn", (kind, values, names) => {
      const parts = lay(kind, { values });

      expect(parts.map(({ id }) => id)).toEqual(names);
      expect(parts.every(({ group, id, name }) => name === id && group === null)).toBe(true);
    });

    it("should be as many as each kind starts with", () => {
      expect(Object.values(EPieceKind).map(kind => [kind, lay(kind).length])).toEqual([["panel", 6], ["button", 7], ["frame", 4], ["gradient", 12], ["bar", 2], ["radial", 26], ["window", 9]]);
    });

    it("should be one disc for what is as wide as it is high and as round as it can be", () => {
      expect(lay(EPieceKind.PANEL, { values: { corner: 50 }, size: [100 * 6750 / 8400, 100] }).map(({ id }) => id)).toEqual(["panel_top_left"]);
    });

    it("should take four decimals at most to write, but for a hair of cases, since all of it ends up in somebody's code", () => {
      const random = createRandom(3);
      const place = (from: number, to: number): number => from + Math.round(random() * (to - from) * 2) / 2;
      const numbers: Array<number> = [];

      for (let round = 0; round < 7000; round++) {
        const kind = Object.values(EPieceKind)[round % 7] ?? EPieceKind.PANEL;
        const parts = lay(kind, { screen: SCREENS[round % 5], at: [place(0, 500), place(0, 400)], size: [place(20, 200), place(10, 150)], values: { full: Math.round(random() * 100) } });

        numbers.push(...parts.flatMap(({ position, textSize }) => [position.x, position.y, textSize.x, textSize.y]));
      }

      expect(numbers.filter(value => (formatFloat32(value).split(".")[1] ?? "").length > 4).length / numbers.length).toBeLessThan(1 / 10_000);
    });

    it("should never be thinner than an eighth of a unit but where nothing else can be, nor reach out of its frame by more than half a pixel, however it is set", () => {
      const random = createRandom(7);
      const kinds = Object.values(EPieceKind).filter(kind => kind !== EPieceKind.RADIAL);

      for (let round = 0; round < 40_000; round++) {
        const kind = kinds[round % kinds.length] ?? EPieceKind.PANEL;
        const screen = SCREENS[Math.floor(random() * SCREENS.length)] ?? SCREEN;
        const pick = (most: number): number => random() ** 3 * most;
        const values = Object.fromEntries(PIECE_SETTINGS[kind].flatMap((setting) => {
          switch (setting.kind) {
            case "number": {
              const value = setting.least + pick(setting.most - setting.least);

              return [[setting.key, setting.isWhole ? Math.round(value) : value]];
            }

            case "choice":
              return [[setting.key, setting.choices[Math.floor(random() * setting.choices.length)]]];

            default:
              return [];
          }
        })) as TPieceValues;
        const shape = toShape(kind, { values, screen, at: [random() * 700 - 60, random() * 500 - 60], size: [0.2 + pick(600), 0.2 + pick(440)] });
        const half = { x: 320 / screen.width + 0.002, y: 224 / screen.height + 0.002 };

        for (const part of layPiece(shape).filter(({ font }) => isSpriteFont(font))) {
          const { bottom, left, right, top } = toEdges(part);
          const isIn = part.textSize.x >= 0 && part.textSize.y >= 0
            && left >= shape.place.x - half.x && top >= shape.place.y - half.y
            && right <= shape.place.x + shape.size.x + half.x && bottom <= shape.place.y + shape.size.y + half.y;
          const isMade = !/panel|button|window/.test(part.id) || part.id === "panel_fill" || part.id === "button_fill" || Math.min(right - left, bottom - top) > 0.06 || Math.min(shape.size.x, shape.size.y) < 0.25;

          if (!isIn || !isMade) {
            throw new Error(`${part.id} is off in ${JSON.stringify(shape)}: ${JSON.stringify(part)}`);
          }
        }
      }
    }, 60_000);
  });

  describe("what meets", () => {
    it("should fill each pixel of its frame once and once only where there are no corners, on every screen and wherever it is", () => {
      for (const screen of SCREENS) {
        for (const at of listPlaces(20)) {
          for (const shape of [
            toShape(EPieceKind.GRADIENT, { at, screen, size: [31.3, 44.7] }),
            toShape(EPieceKind.GRADIENT, { at, screen, size: [31.3, 44.7], values: { direction: "across", steps: 24 } }),
            toShape(EPieceKind.WINDOW, { at, screen, size: [47.9, 39.1], values: { "corner": 0, "bar-height": 9.3 } }),
          ]) {
            for (const seen of SCREENS) {
              const { counts, outside } = countFilled(shape, seen);

              expect([...counts.keys(), outside]).toEqual([1, 0]);
            }
          }
        }
      }
    }, 60_000);

    it("should never lie over one another at the corners of a frame", () => {
      for (const screen of SCREENS) {
        for (const at of listPlaces(20)) {
          const { counts, outside } = countFilled(toShape(EPieceKind.FRAME, { at, screen, size: [61.7, 48.3], values: { thickness: 2 } }), screen);

          expect([[...counts.keys()].toSorted(), outside]).toEqual([[0, 1], 0]);
        }
      }
    });
  });

  describe("a frame", () => {
    it("should be as thick on every side of the screen it is made for, wherever it is", () => {
      for (const screen of SCREENS) {
        for (const thickness of [0.5, 1, 2, 3, 7.5]) {
          const pixels = Math.max(1, Math.round(thickness * screen.height / 448));

          for (const at of listPlaces(24)) {
            const parts = lay(EPieceKind.FRAME, { at, screen, size: [101.3, 77.9], values: { thickness } });
            const [top, bottom, left, right] = ["top", "bottom", "left", "right"].map(side => toPixels(find(parts, `frame_${side}`), screen));

            expect([top!.rows.end - top!.rows.start, bottom!.rows.end - bottom!.rows.start, left!.columns.end - left!.columns.start, right!.columns.end - right!.columns.start]).toEqual([pixels, pixels, pixels, pixels]);
          }
        }
      }
    });

    it("should be no thicker than fits, and still there where it is very thin", () => {
      const [thick, thin] = [lay(EPieceKind.FRAME, { size: [20, 10], values: { thickness: 50 } }), lay(EPieceKind.FRAME, { screen: { width: 640, height: 480 }, values: { thickness: 0.5 } })];

      expect(toPixels(find(thick, "frame_top"), SCREEN).rows.end).toBeLessThanOrEqual(toPixels(find(thick, "frame_bottom"), SCREEN).rows.start);
      expect(find(thick, "frame_left").textSize.y).toBeGreaterThanOrEqual(0);
      expect(toPixels(find(thin, "frame_left"), { width: 640, height: 480 }).columns).toEqual({ start: 100, end: 101 });
    });
  });

  describe("a round corner", () => {
    it("should be as an ideal one with no step where it meets the straight edges, on every screen it is made for and wherever it is", () => {
      for (const screen of SCREENS) {
        const unit = { x: screen.width / 640, y: screen.height / 448 };

        for (const at of listPlaces(8)) {
          const parts = lay(EPieceKind.PANEL, { at, screen, size: [40, 40], values: { corner: 6 } });
          const [fill, sides] = [toPixels(find(parts, "panel_fill"), screen), toPixels(find(parts, "panel_sides"), screen)];
          const radius = 6 * unit.y;
          // The softness of the edge of the disc grows with the disc.
          const off = radius < 20 ? 0.32 : 0.45;

          for (let row = -2; row < radius; row++) {
            for (let column = -2; column < radius; column++) {
              const ideal = readIdeal(column, row, radius);
              const near = readCover(parts, screen, sides.columns.start + column, fill.rows.start + row);
              const far = readCover(parts, screen, sides.columns.end - 1 - column, fill.rows.end - 1 - row);

              expect(Math.abs(near - ideal)).toBeLessThan(off);
              expect(Math.abs(far - ideal)).toBeLessThan(off);
            }
          }
        }
      }
    }, 60_000);

    it("should be as high as it is told to be and as wide as that looks on the screen", () => {
      const parts = lay(EPieceKind.PANEL, { values: { corner: 8 } });
      const { bottom, left, right, top } = toEdges(find(parts, "panel_top_left"));

      expect(bottom - top).toBeCloseTo(16, 3);
      expect((right - left) * 3).toBeCloseTo(16 * 1080 / 448, 0);
    });

    it("should start and end right at the frame on a side that has no straight edge, so that the frame is that of what is seen", () => {
      const shape = toShape(EPieceKind.BUTTON, { at: [100.4, 103.7], values: { corner: 224 } });
      const parts = layPiece(shape);

      expect(toEdges(find(parts, "button_top_left")).left).toBeCloseTo(100.4, 3);
      expect(toEdges(find(parts, "button_top_right")).right).toBeCloseTo(180.4, 3);
    });

    it("should be no rounder than leaves the bar of a window free of the lower corners", () => {
      const parts = lay(EPieceKind.WINDOW, { size: [100, 40], values: { "corner": 40, "bar-height": 20 } });
      const line = find(parts, "window_body").position.y;

      expect(line).toBe(123);
      expect(toEdges(find(parts, "window_bottom_left")).top).toBeGreaterThanOrEqual(line - 0.3);
      expect(toEdges(find(parts, "window_bar_left")).bottom).toBeLessThanOrEqual(143 - 10 + 0.3);
    });
  });

  describe("a text", () => {
    it("should have the middle of its capitals in the middle of a button, whatever its letters are", () => {
      const shape = toShape(EPieceKind.BUTTON);
      const [label, large] = [find(layPiece(shape), "button_label"), find(layPiece(shape, { font: EFont.PRICEDOWN, letterSize: { x: 0.5, y: 2 } }), "button_label")];

      expect(label).toMatchObject({ font: EFont.SUBTITLES, alignment: 2, selectable: true, shadow: 0, color: 0xFFFFFFFF, text: "Button", position: { x: 140, y: 108.875 } });
      expect(label.position.y + 5.1 * 1.2).toBeCloseTo(115, 1);
      expect(large).toMatchObject({ font: EFont.PRICEDOWN, letterSize: { x: 0.5, y: 2 } });
      expect(large.position.y + 4.3 * 2).toBeCloseTo(115, 1);
    });

    it("should be clicked as wide as the button and down to its lower edge", () => {
      const { position, textSize } = find(lay(EPieceKind.BUTTON), "button_label");

      expect(textSize.y).toBe(80);
      // How high a click lands is scaled as what is across the screen is.
      expect(position.y * 1080 / 448 + textSize.x * 3).toBeCloseTo(127 * 1080 / 448, 0);
    });

    it("should stand in the bar of a window, and wrap before its other edge", () => {
      expect(find(lay(EPieceKind.WINDOW), "window_title")).toMatchObject({ text: "Window", alignment: 1, selectable: false, position: { x: 106.4375, y: 106.375 }, textSize: { x: Math.fround(293.5625), y: 0 } });
    });
  });

  describe("a gradient", () => {
    it("should go from the one color to the other, its alpha as well", () => {
      expect(lay(EPieceKind.GRADIENT, { values: { from: 0x00000000, to: 0xFF80407F, steps: 3 } }).map(({ color }) => color)).toEqual([0x00000000, 0x80402040, 0xFF80407F]);
    });
  });

  describe("a bar", () => {
    it.each([
      [0, 0],
      [50, 59.333],
      [100, 118.667],
    ])("should be %i percent full", (full, width) => {
      const fill = find(lay(EPieceKind.BAR, { values: { full } }), "bar_fill");

      expect(fill.position.x).toBeCloseTo(100.667, 2);
      expect(fill.textSize.x).toBeCloseTo(width, 2);
    });

    it("should grow from the bottom where it goes up", () => {
      const [half, whole] = [50, 100].map(full => find(lay(EPieceKind.BAR, { size: [10, 80], values: { full, direction: "up" } }), "bar_fill"));

      expect(half!.position.y + half!.textSize.y).toBeCloseTo(whole!.position.y + whole!.textSize.y, 3);
      expect(half!.textSize.y).toBeCloseTo(whole!.textSize.y / 2, 3);
      expect(half!.textSize.x).toBe(whole!.textSize.x);
    });

    it("should have as much of a border on every side, and none where that is 0", () => {
      const [back, fill] = lay(EPieceKind.BAR, { values: { full: 100, border: 1 } }).map(part => toPixels(part, SCREEN));
      const none = lay(EPieceKind.BAR, { values: { full: 100, border: 0 } });

      expect([fill!.columns.start - back!.columns.start, back!.columns.end - fill!.columns.end, fill!.rows.start - back!.rows.start, back!.rows.end - fill!.rows.end]).toEqual([2, 2, 2, 2]);
      expect(find(none, "bar_fill")).toMatchObject({ position: find(none, "bar_back").position, textSize: find(none, "bar_back").textSize });
    });
  });

  describe("a ring", () => {
    const steps = (values: TPieceValues, size?: readonly [number, number]): ReadonlyArray<number> => lay(EPieceKind.RADIAL, { values: { color: 1, background: 2, ...values }, ...size === undefined ? null : { size } }).filter(({ id }) => id.startsWith("radial_step_")).map(({ color }) => color);

    it("should have all its steps whatever it is full, from the last to the first, with what is lit over what is not", () => {
      for (const dots of DOT_STOPS) {
        const counts = [0, 1, 50, 99, 100].map(full => steps({ dots, full }));
        const [count] = counts.map(({ length }) => length);

        expect(new Set(counts.map(({ length }) => length)).size).toBe(1);
        expect(dots === "smooth" || dots === count).toBe(true);
        expect(counts.map(colors => colors.filter(color => color === 1).length)).toEqual([0, 1, (count ?? 0) / 2, (count ?? 0) - 1, count]);
        expect(counts.every(colors => colors.toSorted((first, second) => second - first).every((color, index) => color === colors[index]))).toBe(true);
      }

      expect(lay(EPieceKind.RADIAL).map(({ id }) => id).slice(0, 3)).toEqual(["radial_middle", "radial_step_24", "radial_step_23"]);
    });

    it("should start at the top and go around as a clock does", () => {
      const parts = lay(EPieceKind.RADIAL, { at: [0, 0], values: { dots: 8 } });
      const middle = (step: number): readonly [number, number] => {
        const { bottom, left, right, top } = toEdges(find(parts, `radial_step_${step}`));

        return [Math.round((left + right) / 2 - 25.7143), Math.round((top + bottom) / 2 - 32)];
      };

      expect([1, 3, 5, 7].map(middle)).toEqual([[0, -24], [20, 0], [0, 24], [-20, 0]]);
    });

    it("should have a gap between its dots at every stop, however thick it is asked to be", () => {
      for (const dots of DOT_STOPS.filter(stop => typeof stop === "number")) {
        for (const middle of [0x101820FF, 0]) {
          const [first, second] = [1, 2].map(step => toEdges(find(lay(EPieceKind.RADIAL, { values: { dots, middle, thickness: 224 } }), `radial_step_${step}`)));
          const way = Math.hypot((first!.left - second!.left) * 3, (first!.top - second!.top) * 1080 / 448);

          expect((first!.bottom - first!.top) * 1080 / 448 / way).toBeLessThan(0.75);
        }
      }
    });

    it("should have no gap where it is smooth, thick or thin, small or large, on every screen", () => {
      for (const screen of SCREENS) {
        for (const size of [16, 64, 200, 400]) {
          for (const thickness of [1, 4, 8, 60]) {
            for (const middle of [0x101820FF, 0]) {
              const shape = toShape(EPieceKind.RADIAL, { at: [20, 20], screen, size: [size * 2, size], values: { "dots": "smooth", "text-kind": "none", thickness, middle } });
              const discs = layPiece(shape).filter(({ id }) => id !== "radial_middle").map(toEdges);
              const [x, y, half] = [shape.place.x + shape.size.x / 2, shape.place.y + size / 2, (discs[0]!.bottom - discs[0]!.top) / 2];
              const across = shape.size.x / size;
              // Its edge is a third of a unit off a circle at most, and off by more only in a ring that is as large as the screen.
              const inward = Math.max(0.301, size * 0.007);

              expect(discs.length).toBeGreaterThanOrEqual(24);
              expect(discs.length).toBeLessThanOrEqual(80);

              for (const way of [size / 2 - inward, size / 2 - half, size / 2 - Math.max(inward, Math.min(thickness, size / 2) - inward)]) {
                for (let turn = 0; turn < 360; turn++) {
                  const angle = turn / 180 * Math.PI;
                  const [left, top] = [x + Math.sin(angle) * way * across, y - Math.cos(angle) * way];

                  expect(discs.some(disc => Math.hypot((left - (disc.left + disc.right) / 2) / across, top - (disc.top + disc.bottom) / 2) <= half)).toBe(true);
                }
              }
            }
          }
        }
      }
    }, 60_000);

    it("should leave nothing of what is behind it between the ring and the middle", () => {
      for (const screen of SCREENS) {
        for (const thickness of [1, 4, 8, 20]) {
          for (const size of [30, 64, 150]) {
            const shape = toShape(EPieceKind.RADIAL, { at: [20, 20], screen, size: [size * 2, size], values: { "dots": "smooth", "text-kind": "none", "thickness": Math.min(thickness, size / 4) } });
            const unit = { x: screen.width / 640, y: screen.height / 448 };
            const [x, y] = [(shape.place.x + shape.size.x / 2) * unit.x, (shape.place.y + shape.size.y / 2) * unit.y];
            const inner = (size / 2 - Math.min(thickness, size / 4)) * unit.y;

            for (let turn = 0; turn < 60; turn++) {
              const angle = turn / 60 * Math.PI * 2;

              for (const way of [-3, -2, -1, 0]) {
                expect(readCover(layPiece(shape), screen, Math.round(x + Math.cos(angle) * (inner + way)), Math.round(y + Math.sin(angle) * (inner + way)))).toBeGreaterThan(0.97);
              }
            }
          }
        }
      }
    }, 60_000);

    it("should have its middle under dots and over a smooth ring, and none for a color that is not there", () => {
      const names = (values: TPieceValues): ReadonlyArray<string> => lay(EPieceKind.RADIAL, { values: { "text-kind": "none", ...values } }).map(({ id }) => id);

      expect(names({}).at(0)).toBe("radial_middle");
      expect(names({ dots: "smooth" }).at(-1)).toBe("radial_middle");
      expect(names({ dots: "smooth", middle: 0xFFFFFF00 })).not.toContain("radial_middle");
      expect(names({ middle: 0xFFFFFF00 })).toHaveLength(24);
    });

    it("should say how full it is, a text of its own or nothing", () => {
      const label = (values: TPieceValues): unknown => lay(EPieceKind.RADIAL, { values }).find(({ id }) => id === "radial_label");

      expect(label({ full: 35 })).toMatchObject({ text: "35%", font: EFont.MENU, alignment: 2, selectable: false, letterSize: { x: Math.fround(0.338), y: Math.fround(1.408) } });
      expect(label({ "text-kind": "own", "text": "Fuel" })).toMatchObject({ text: "Fuel", font: EFont.SUBTITLES });
      expect(label({ "text-kind": "none" })).toBeUndefined();
    });

    it("should be as wide as it is high on the screen, and take a frame that is so as it is", () => {
      const shape = toShape(EPieceKind.RADIAL, { size: [200, 64] });

      expect(shape.size.x * 3).toBeCloseTo(64 * 1080 / 448, 2);
      expect(shape.place.x).toBeCloseTo(200 - shape.size.x / 2, 3);
      expect(shape.place.y).toBe(103);

      const edges = layPiece(shape).filter(({ id }) => id !== "radial_label").map(toEdges);

      expect(Math.min(...edges.map(({ left }) => left))).toBeCloseTo(shape.place.x, 3);
      expect(Math.max(...edges.map(({ right }) => right))).toBeCloseTo(shape.place.x + shape.size.x, 3);
      expect(Math.min(...edges.map(({ top }) => top))).toBeCloseTo(103, 3);
      expect(Math.max(...edges.map(({ bottom }) => bottom))).toBeCloseTo(167, 3);
    });
  });

  it("should give the colors of a palette it follows to its parts, and to none that lies between two", () => {
    const named = { color: { palette: "p", color: "sky" }, from: { palette: "p", color: "sky" } };
    const [button, gradient] = [EPieceKind.BUTTON, EPieceKind.GRADIENT].map(kind => layPiece({ ...toShape(kind), named }));

    expect(button!.map(part => part.named?.color?.color)).toEqual(["sky", "sky", "sky", "sky", "sky", "sky", undefined]);
    expect(gradient!.every(part => part.named === undefined)).toBe(true);
  });

  it("should never come out other than it did when it was released: what somebody made with it is laid out by it again", () => {
    const states: ReadonlyArray<readonly [TPieceKind, TPieceValues, readonly [number, number]]> = [
      [EPieceKind.PANEL, {}, [160, 100]],
      [EPieceKind.PANEL, { corner: 22.5 }, [70.3, 41.9]],
      [EPieceKind.BUTTON, {}, [80, 24]],
      [EPieceKind.BUTTON, { corner: 224, text: "Buy" }, [66, 22]],
      [EPieceKind.FRAME, { thickness: 2.5 }, [120, 80]],
      [EPieceKind.GRADIENT, {}, [120, 80]],
      [EPieceKind.GRADIENT, { direction: "across", steps: 5 }, [33.3, 80]],
      [EPieceKind.BAR, {}, [120, 10]],
      [EPieceKind.BAR, { direction: "up", full: 35, border: 0.5 }, [8, 64]],
      [EPieceKind.RADIAL, {}, [64, 64]],
      [EPieceKind.RADIAL, { "dots": "smooth", "thickness": 5, "full": 25, "text-kind": "own", "text": "Fuel" }, [40, 40]],
      [EPieceKind.RADIAL, { "dots": 8, "middle": 0, "text-kind": "none" }, [40, 40]],
      [EPieceKind.WINDOW, {}, [200, 140]],
      [EPieceKind.WINDOW, { "corner": 14, "bar-height": 16 }, [90, 48]],
    ];
    const say = (value: number): string => formatFloat32(value);
    const lines = SCREENS.flatMap(screen => states.flatMap(([kind, values, size]) => [
      `${kind} ${JSON.stringify(values)} ${size.join(" x ")} on ${screen.width} x ${screen.height}`,
      ...lay(kind, { values, size, screen, at: [100.3, 57.1] }).map(({ color, id, letterSize, position, text, textSize }) => `  ${[id, text, say(position.x), say(position.y), say(textSize.x), say(textSize.y), say(letterSize.y), color.toString(16).padStart(8, "0")].join(" ")}`),
    ]));

    expect(`${lines.join("\n")}\n`).toBe(readFileSync(new URL("../fixtures/first.txt", import.meta.url), "utf8"));
  });
});
