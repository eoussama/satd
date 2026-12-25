import type { IDisplayList, TRun } from "@satd/layout";
import type { IFrameState, ISheet, ISurface, ITextures } from "@satd/raster";

import type { IEncoding } from "../../src/types/encoding.type.ts";
import type { IFrame } from "../../src/types/frame.type.ts";
import type { ITextureTable } from "../../src/types/texture.type.ts";
import type { IScene } from "../builders/scene.builder.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { createDisplayList, EButton, EFlushCause, GLYPH_RUN } from "@satd/layout";
import { createSurface, DEFAULT_FRAME_STATE, ESkipReason, ETextureAddress, paintDisplayList } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { ACROSS_OFFSET, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, QUAD_FLOATS, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../../src/consts/index.ts";
import { ESampling, ESource } from "../../src/enums/index.ts";
import { encodeDisplayList } from "../../src/helpers/encode.helper.ts";
import { createFrame } from "../../src/helpers/frame.helper.ts";
import { boxOf, buttonOf, flushOf, glyphOf, listOf, previewOf, rectangleOf, spriteOf, WHITE } from "../builders/command.builder.ts";
import { createRandom, pick, randomColor, randomPart, randomScene, sceneOf, SLOTLESS_SOLID, slotlessScene } from "../builders/scene.builder.ts";
import { holdTextures, pictureOf, sheetOf } from "../builders/texture.builder.ts";
import { paintFrame } from "../doubles/shader.double.ts";



/**
 * @description
 * A quad as the buffers of a frame hold it
 */
interface IQuad {

  /**
   * @description
   * The pixels it covers: its first column, its first row, the column after its last and the row after its last
   */
  readonly span: ReadonlyArray<number>;

  /**
   * @description
   * How its columns read a texture
   */
  readonly across: ReadonlyArray<number>;

  /**
   * @description
   * How its rows read a texture
   */
  readonly down: ReadonlyArray<number>;

  /**
   * @description
   * How the bottom edge of what it reads slants
   */
  readonly slant: ReadonlyArray<number>;

  /**
   * @description
   * Its color: red, green, blue and alpha
   */
  readonly tint: ReadonlyArray<number>;

  /**
   * @description
   * The texture unit it reads
   */
  readonly unit: number;

  /**
   * @description
   * What it takes its texels from
   */
  readonly source: number;

  /**
   * @description
   * How it reads its texture
   */
  readonly sampling: number;

  /**
   * @description
   * Whether it replaces what lies behind it
   */
  readonly isSolid: boolean;
}

/**
 * @description
 * How long the test that paints twenty lists both ways may take, in milliseconds.
 * It takes a second or two on a machine with nothing else to do, and several times that on a busy one,
 * where the five seconds a test is given by default ran out now and then.
 */
const SLOW_TEST_TIMEOUT = 60_000;

/**
 * @description
 * A font sheet of 2 by 2, white throughout
 */
const SHEET = sheetOf(2, 2, [0, 85, 170, 255]);

/**
 * @description
 * A picture of 2 by 2 the game flags as having alpha
 */
const PICTURE = pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 255, 0]);

/**
 * @description
 * The same picture, which the game does not flag as having alpha
 */
const PLAIN = pictureOf(2, 2, [...PICTURE.pixels], false);

/**
 * @description
 * A rectangle that covers 4 by 4 pixels from the top left corner of the screen
 */
const SQUARE = rectangleOf(0, 0, 4, 4);

/**
 * @description
 * Make the textures of a screen as a software paint takes them
 *
 * @param textures - The ones the screen has, by kind
 * @returns The textures
 */
function texturesOf(textures: Partial<ITextures>): ITextures {
  return { sheets: new Map(), sprites: new Map(), previews: new Map(), buttons: new Map(), ...textures };
}

/**
 * @description
 * The textures most tests read: font1, the sprites test:picture and test:plain, the preview of preview and the picture of up
 */
const TEXTURES = texturesOf({
  sheets: new Map([[EFontSheet.FONT1, SHEET]]),
  sprites: new Map([["test:picture", PICTURE], ["test:plain", PLAIN]]),
  previews: new Map([["preview", PICTURE]]),
  buttons: new Map([[EButton.UP, PICTURE]]),
});

/**
 * @description
 * Read a quad from the buffers of a frame
 *
 * @param frame - The buffers
 * @param index - The number of the quad
 * @returns The quad
 */
function readQuad(frame: IFrame, index: number): IQuad {
  const floats = [...frame.floats.subarray(index * QUAD_FLOATS, (index + 1) * QUAD_FLOATS)];
  const bytes = [...frame.bytes.subarray(index * QUAD_BYTES, (index + 1) * QUAD_BYTES)];
  const [unit = 0, source = 0, sampling = 0, solid = 0] = bytes.slice(MODE_OFFSET, MODE_OFFSET + 4);

  return {
    span: floats.slice(SPAN_OFFSET, SPAN_OFFSET + 4),
    across: floats.slice(ACROSS_OFFSET, ACROSS_OFFSET + 4),
    down: floats.slice(DOWN_OFFSET, DOWN_OFFSET + 4),
    slant: floats.slice(SLANT_OFFSET, SLANT_OFFSET + 4),
    tint: bytes.slice(TINT_OFFSET, TINT_OFFSET + 4),
    unit,
    source,
    sampling,
    isSolid: solid !== 0,
  };
}

/**
 * @description
 * Write a display list into new buffers, on a screen of 16 by 16 with the textures most tests read
 *
 * @param list - The display list
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @param table - The textures the graphics card holds, which are the ones most tests read if not given
 * @returns The buffers, with what writing the list gave
 */
function encode(list: IDisplayList, state?: IFrameState, table: ITextureTable = holdTextures(TEXTURES).table): { frame: IFrame; encoding: IEncoding } {
  const frame = createFrame();

  return { frame, encoding: encodeDisplayList(frame, list, table, 16, 16, state) };
}

/**
 * @description
 * Read the draw calls from the buffers of a frame
 *
 * @param frame - The buffers
 * @param encoding - What writing the list gave
 * @returns The first quad, the number of quads and the number of textures of each draw call
 */
function readBatches(frame: IFrame, encoding: IEncoding): Array<Array<number>> {
  return frame.batches.slice(0, encoding.batches).map(batch => [batch.first, batch.count, batch.textures.length]);
}

/**
 * @description
 * Paint a scene twice: with the software paint, and by writing it into the buffers of a frame
 * and painting those with the arithmetic of the shader
 *
 * @param scene - The scene
 * @returns The two surfaces, the software one first, and what each skipped
 */
function paintBoth(scene: IScene): { software: ISurface; encoded: ISurface; skipped: ReadonlyArray<unknown>; reported: ReadonlyArray<unknown> } {
  const [, surface] = createSurface(scene.width, scene.height, scene.clear);

  invariant(isDefined(surface), "the surface is created");

  const [, painting] = paintDisplayList(surface, scene.list, scene.textures, scene.state);

  invariant(isDefined(painting), "the list is painted");

  const held = holdTextures(scene.textures);
  const frame = createFrame();
  const encoding = encodeDisplayList(frame, scene.list, held.table, scene.width, scene.height, scene.state);

  return { software: painting.surface, encoded: paintFrame(frame, encoding.batches, surface, held.sources), skipped: painting.skipped, reported: encoding.skipped };
}

/**
 * @description
 * Count the channels of two surfaces that differ, and find the most any does
 *
 * @param one - A surface
 * @param other - Another one of the same size
 * @returns How many channels differ, and by how much at most
 */
function compare(one: ISurface, other: ISurface): { differing: number; most: number } {
  let differing = 0;
  let most = 0;

  one.pixels.forEach((value, offset) => {
    const difference = Math.abs(value - (other.pixels.at(offset) ?? 0));

    differing += difference > 0 ? 1 : 0;
    most = Math.max(most, difference);
  });

  return { differing, most };
}

describe("encodeDisplayList", () => {
  describe("for an empty list", () => {
    it("should write no quad and no draw call, and skip nothing", () => {
      expect(encode(listOf([])).encoding).toEqual({ quads: 0, batches: 0, skipped: [], unpainted: new Set() });
    });

    it("should not mind that the font buffer is emptied where nothing is painted", () => {
      expect(encode(listOf([], [flushOf(EFlushCause.END, 0)])).encoding).toEqual({ quads: 0, batches: 0, skipped: [], unpainted: new Set() });
    });
  });

  describe("for the pixels a quad covers", () => {
    it("should write the first column and row a rectangle covers, and the ones after its last", () => {
      const { frame } = encode(listOf([boxOf(rectangleOf(2.3, 1, 5.3, 7.5), WHITE)]));

      expect(readQuad(frame, 0).span).toEqual([3, 1, 6, 8]);
    });

    it("should write the same pixels for a rectangle that is turned around", () => {
      const { frame } = encode(listOf([boxOf(rectangleOf(5.3, 7.5, 2.3, 1), WHITE)]));

      expect(readQuad(frame, 0).span).toEqual([3, 1, 6, 8]);
    });

    it("should cut a rectangle off at the edges of the screen", () => {
      const { frame } = encode(listOf([boxOf(rectangleOf(-10, -10, 100, 100), WHITE)]));

      expect(readQuad(frame, 0).span).toEqual([0, 0, 16, 16]);
    });

    it("should write no quad for a rectangle that covers no pixel", () => {
      const list = listOf([
        boxOf(rectangleOf(2.1, 2, 2.9, 8), WHITE),
        boxOf(rectangleOf(2, 4, 8, 4), WHITE),
        boxOf(rectangleOf(-9, 0, -1, 8), WHITE),
        boxOf(rectangleOf(0, 16, 8, 30), WHITE),
        boxOf(rectangleOf(Number.NaN, 0, 8, 8), WHITE),
        boxOf(rectangleOf(0, 0, 8, Number.POSITIVE_INFINITY), WHITE),
      ]);

      expect(encode(list).encoding).toEqual({ quads: 0, batches: 0, skipped: [], unpainted: new Set() });
    });

    it("should write the quads that are left one after the other", () => {
      const { frame, encoding } = encode(listOf([boxOf(SQUARE, 0x11223344), boxOf(rectangleOf(20, 20, 30, 30), WHITE), boxOf(SQUARE, 0x55667788)]));

      expect(encoding.quads).toBe(2);
      expect(readQuad(frame, 0).tint).toEqual([0x11, 0x22, 0x33, 0x44]);
      expect(readQuad(frame, 1).tint).toEqual([0x55, 0x66, 0x77, 0x88]);
    });
  });

  describe("for a box", () => {
    it("should write a quad of one flat color that reads no texture", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, 0xFF8000C0)]));
      const quad = readQuad(frame, 0);

      expect(quad.source).toBe(ESource.FLAT);
      expect(quad.tint).toEqual([255, 128, 0, 192]);
      expect([...quad.across, ...quad.down, ...quad.slant]).toEqual(Array.from<number>({ length: 12 }).fill(0));
    });

    it("should replace what lies behind a box with an alpha of 255, and blend any other", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, 0x000000FF), boxOf(SQUARE, 0x000000FE), boxOf(SQUARE, 0x00000000)]));

      expect([0, 1, 2].map(index => readQuad(frame, index).isSolid)).toEqual([true, false, false]);
    });

    it("should clear what an earlier frame left in the place of the quad", () => {
      const frame = createFrame();
      const { table } = holdTextures(TEXTURES);

      encodeDisplayList(frame, listOf([glyphOf(rectangleOf(0.5, 0.5, 9.5, 9.5), { left: 0, right: 1, top: 0, bottomLeft: 0.9, bottomRight: 1 })]), table, 16, 16);
      encodeDisplayList(frame, listOf([boxOf(SQUARE, WHITE)]), table, 16, 16);

      const quad = readQuad(frame, 0);

      expect([...quad.across, ...quad.down, ...quad.slant]).toEqual(Array.from<number>({ length: 12 }).fill(0));
    });
  });

  describe("for a glyph", () => {
    it("should read the sheet its command names, as an alpha map when the sheet is white throughout", () => {
      const { frame } = encode(listOf([glyphOf(SQUARE, undefined, 0xFF000080)]));
      const quad = readQuad(frame, 0);

      expect(quad.source).toBe(ESource.ALPHA_MAP);
      expect(quad.tint).toEqual([255, 0, 0, 128]);
      expect(quad.isSolid).toBe(false);
      expect(quad.sampling).toBe(0);
    });

    it("should read a sheet that is not white as a picture", () => {
      const sheets = new Map([[EFontSheet.FONT2, { ...SHEET, pixels: PICTURE.pixels }]]);
      const { frame } = encode(listOf([glyphOf(SQUARE, undefined, WHITE, EFontSheet.FONT2)]), undefined, holdTextures(texturesOf({ sheets })).table);

      expect(readQuad(frame, 0).source).toBe(ESource.PICTURE);
    });

    it("should say where its columns and its rows read the sheet", () => {
      const { frame } = encode(listOf([glyphOf(rectangleOf(0, 0, 4, 8))]));
      const quad = readQuad(frame, 0);

      // A sheet of 2 texels over 4 columns and 8 rows: half a texel a column, a quarter a row.
      expect(quad.across).toEqual([-1, 0.5, 0.5, 0]);
      expect(quad.down).toEqual([-1, 0.5, 0.25, 0]);
      expect(quad.slant).toEqual([0, 0, 0, 0]);
    });

    it("should say how the bottom edge of a short glyph slants, in texels of its sheet", () => {
      const { frame } = encode(listOf([glyphOf(rectangleOf(0, 0, 4, 4), { left: 0, right: 1, top: 0, bottomLeft: 0.5, bottomRight: 1 })]));
      const quad = readQuad(frame, 0);

      // The first pixel lies as far across as down, each column a quarter further across and each row a quarter further down.
      expect(quad.slant).toEqual([0, 0.25, 0.25, 1]);
      expect(quad.down).toEqual([-1, 0.5, 0.5, 0]);
    });

    it("should always blend a glyph, also after a box and on a frame that starts without blending", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE)]), { ...DEFAULT_FRAME_STATE, blending: false });

      expect(readQuad(frame, 1).isSolid).toBe(false);
    });
  });

  describe("for a sprite", () => {
    it("should read the whole picture shifted by 1/1024 of its size", () => {
      const { frame } = encode(listOf([spriteOf(rectangleOf(0, 0, 2, 2))]));
      const quad = readQuad(frame, 0);

      // A picture of 2 texels over 2 pixels: a texel a pixel, 2/1024 of a texel past the edge, half a texel before the first center.
      expect(quad.source).toBe(ESource.PICTURE);
      expect(quad.across).toEqual([-1, Math.fround(0.5 + 2 / 1024), 1, 0]);
      expect(quad.down).toEqual([-1, Math.fround(0.5 + 2 / 1024), 1, 0]);
    });

    it("should find its texture under its library, a colon and its texture", () => {
      const { encoding } = encode(listOf([spriteOf(SQUARE, WHITE, "picture"), spriteOf(SQUARE, WHITE, "other")]));

      expect(encoding.quads).toBe(1);
      expect(encoding.skipped).toEqual([{ index: 1, reason: ESkipReason.MISSING_TEXTURE }]);
    });

    it("should blend a sprite whose texture is not flagged on a frame that shows the HUD", () => {
      expect(readQuad(encode(listOf([spriteOf(SQUARE, WHITE, "plain")])).frame, 0).isSolid).toBe(false);
    });

    it("should paint such a sprite solid on a frame that starts without blending", () => {
      expect(readQuad(encode(listOf([spriteOf(SQUARE, WHITE, "plain")]), { ...DEFAULT_FRAME_STATE, blending: false }).frame, 0).isSolid).toBe(true);
    });

    it("should paint every such sprite solid after a box, whatever the alpha of the box", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, 0x00000080), spriteOf(SQUARE, WHITE, "plain"), spriteOf(SQUARE, WHITE, "plain")]));

      expect([1, 2].map(index => readQuad(frame, index).isSolid)).toEqual([true, true]);
    });

    it("should paint it solid after a box that covers no pixel, which the game draws all the same", () => {
      const { frame } = encode(listOf([boxOf(rectangleOf(40, 40, 50, 50), WHITE), spriteOf(SQUARE, WHITE, "plain")]));

      expect(readQuad(frame, 0).isSolid).toBe(true);
    });

    it("should always blend a sprite whose texture is flagged as having alpha", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE)]), { ...DEFAULT_FRAME_STATE, blending: false });

      expect(readQuad(frame, 1).isSolid).toBe(false);
    });

    it("should blend such a sprite again once the font buffer was emptied of text after the box", () => {
      const list = listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE), spriteOf(SQUARE, WHITE, "plain")], [flushOf(EFlushCause.FULL, 1, 2)]);

      expect(readQuad(encode(list).frame, 2).isSolid).toBe(false);
    });

    it("should blend it again when the text the buffer was emptied of drew nothing", () => {
      const list = listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "plain")], [flushOf(EFlushCause.SHEET, 1)]);

      expect(readQuad(encode(list).frame, 1).isSolid).toBe(false);
    });

    it("should paint it solid when the buffer was emptied before the box, not after it", () => {
      const list = listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "plain")], [flushOf(EFlushCause.SHEET, 0)]);

      expect(readQuad(encode(list).frame, 1).isSolid).toBe(true);
    });

    it("should not be changed by the buffer being emptied after everything is painted", () => {
      const list = listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "plain")], [flushOf(EFlushCause.END, 2)]);
      const quad = readQuad(encode(list, { ...DEFAULT_FRAME_STATE, address: ETextureAddress.WRAP }).frame, 1);

      expect(quad.isSolid).toBe(true);
      expect(quad.sampling).toBe(ESampling.WRAP);
    });
  });

  describe("for a model preview", () => {
    it("should read the render that is held for the TextDraw of the preview, and always blend it", () => {
      const { frame, encoding } = encode(listOf([boxOf(SQUARE, WHITE), previewOf(SQUARE, 0x80808080), previewOf(SQUARE, WHITE, "other")]), { ...DEFAULT_FRAME_STATE, blending: false });
      const quad = readQuad(frame, 1);

      expect(quad.source).toBe(ESource.PICTURE);
      expect(quad.tint).toEqual([128, 128, 128, 128]);
      expect(quad.isSolid).toBe(false);
      expect(encoding.skipped).toEqual([{ index: 2, reason: ESkipReason.MISSING_TEXTURE }]);
    });
  });

  describe("for a button", () => {
    it("should read the picture of a button the game has one of, and always blend it", () => {
      const { frame } = encode(listOf([boxOf(SQUARE, WHITE), buttonOf(SQUARE, EButton.UP, 0xFFFFFF80)]), { ...DEFAULT_FRAME_STATE, blending: false });
      const quad = readQuad(frame, 1);

      expect(quad.source).toBe(ESource.PICTURE);
      expect(quad.tint).toEqual([255, 255, 255, 128]);
      expect(quad.isSolid).toBe(false);
      expect(quad.sampling).toBe(0);
    });

    it("should write a button the game has no picture of as a quad of one flat color, blended", () => {
      const { frame, encoding } = encode(listOf([boxOf(SQUARE, WHITE), buttonOf(SQUARE, EButton.CROSS, 0xFFFFFFFF)]));
      const quad = readQuad(frame, 1);

      expect(encoding.skipped).toEqual([]);
      expect(quad.source).toBe(ESource.FLAT);
      expect(quad.isSolid).toBe(false);
    });

    it("should not use a picture that is held for a button the game has none of", () => {
      const buttons = new Map([[EButton.CROSS, PICTURE]]);
      const { frame } = encode(listOf([buttonOf(SQUARE, EButton.CROSS)]), undefined, holdTextures(texturesOf({ buttons })).table);

      expect(readQuad(frame, 0).source).toBe(ESource.FLAT);
    });

    it("should skip a button whose picture is not held", () => {
      expect(encode(listOf([buttonOf(SQUARE, EButton.DOWN)])).encoding).toEqual({ quads: 0, batches: 0, skipped: [{ index: 0, reason: ESkipReason.MISSING_TEXTURE }], unpainted: new Set(["text"]) });
    });
  });

  describe("for the text that is left when the last TextDraw is drawn", () => {
    it("should hold the read of a texture at its edge for that text, also on a frame that leaves it going around", () => {
      const list = listOf([glyphOf(SQUARE), glyphOf(SQUARE)], [flushOf(EFlushCause.FULL, 0, 1), flushOf(EFlushCause.END, 1, 2)]);
      const { frame } = encode(list, { ...DEFAULT_FRAME_STATE, address: ETextureAddress.WRAP });

      expect(readQuad(frame, 0).sampling).toBe(ESampling.WRAP);
      expect(readQuad(frame, 1).sampling).toBe(0);
    });

    it("should read the picture of a button from the nearest texel when it is painted before any glyph of that text", () => {
      const list = listOf([buttonOf(SQUARE, EButton.UP), buttonOf(SQUARE, EButton.UP), glyphOf(SQUARE), buttonOf(SQUARE, EButton.UP)], [flushOf(EFlushCause.END, 0, 4)]);
      const { frame, encoding } = encode(list);

      // Each of the first two shows the four texels of its picture, a quad each.
      expect(encoding.quads).toBe(10);
      expect(Array.from({ length: 10 }, (_, index) => readQuad(frame, index).sampling)).toEqual([...Array.from<number>({ length: 8 }).fill(ESampling.NEAREST), 0, 0]);
    });

    it("should write a quad for each texel such a picture shows, over the pixels that read the texel, and always blend it", () => {
      const { frame, encoding } = encode(listOf([boxOf(rectangleOf(20, 20, 30, 30), WHITE), buttonOf(rectangleOf(0, 0, 4, 4), EButton.UP, 0x80FF4020)], [flushOf(EFlushCause.END, 1, 2)]));
      const quads = [0, 1, 2, 3].map(index => readQuad(frame, index));

      // A picture of 2 texels over 4 pixels: two pixels a texel.
      expect(encoding).toEqual({ quads: 4, batches: 1, skipped: [], unpainted: new Set() });
      expect(quads.map(quad => quad.span)).toEqual([[0, 0, 2, 2], [2, 0, 4, 2], [0, 2, 2, 4], [2, 2, 4, 4]]);
      expect(quads.every(quad => quad.source === ESource.PICTURE && quad.unit === 0 && !quad.isSolid)).toBe(true);
      expect(quads.map(quad => quad.tint)).toEqual(Array.from({ length: 4 }, () => [0x80, 0xFF, 0x40, 0x20]));
    });

    it("should name the texel of each of those quads outright, with nothing left of its place and no step from it", () => {
      const { frame } = encode(listOf([buttonOf(rectangleOf(0, 0, 4, 4), EButton.UP)], [flushOf(EFlushCause.END, 0, 1)]));
      const quads = [0, 1, 2, 3].map(index => readQuad(frame, index));

      expect(quads.map(quad => quad.across)).toEqual([[0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]);
      expect(quads.map(quad => quad.down)).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]]);
      expect(quads.every(quad => quad.slant.every(value => value === 0))).toBe(true);
    });

    it("should write one quad for such a picture of one texel, however many pixels read it", () => {
      const { table } = holdTextures(texturesOf({ buttons: new Map([[EButton.UP, pictureOf(1, 1, [10, 20, 30, 255])]]) }));
      const { frame, encoding } = encode(listOf([buttonOf(rectangleOf(0, 0, 16, 9), EButton.UP)], [flushOf(EFlushCause.END, 0, 1)]), DEFAULT_FRAME_STATE, table);

      expect(encoding.quads).toBe(1);
      expect(readQuad(frame, 0).span).toEqual([0, 0, 16, 9]);
    });

    it("should write the texels of such a picture from the last to the first for a rectangle that is turned around, held at the edge", () => {
      const { table } = holdTextures(texturesOf({ buttons: new Map([[EButton.UP, pictureOf(4, 1, Array.from<number>({ length: 16 }).fill(255))]]) }));
      const list = listOf([buttonOf(rectangleOf(16, 0, 0, 1), EButton.UP)], [flushOf(EFlushCause.END, 0, 1)]);
      const { frame, encoding } = encode(list, { ...DEFAULT_FRAME_STATE, address: ETextureAddress.WRAP }, table);
      const quads = [0, 1, 2, 3].map(index => readQuad(frame, index));

      // The first pixel reads 1/1024 of the picture past its last texel, where the read is held for that text.
      expect(encoding.quads).toBe(4);
      expect(quads.map(quad => quad.across[0])).toEqual([3, 2, 1, 0]);
      expect(quads.map(quad => quad.span)).toEqual([[0, 0, 5, 1], [5, 0, 9, 1], [9, 0, 13, 1], [13, 0, 16, 1]]);
      expect(quads.every(quad => quad.sampling === ESampling.NEAREST)).toBe(true);
    });

    it("should write no quad for such a picture that covers no pixel, and skip one whose picture is not held", () => {
      const list = listOf([buttonOf(rectangleOf(2.1, 2.1, 2.9, 2.9), EButton.UP), buttonOf(SQUARE, EButton.DOWN)], [flushOf(EFlushCause.END, 0, 2)]);
      const { encoding } = encode(list);

      expect(encoding).toEqual({ quads: 0, batches: 0, skipped: [{ index: 1, reason: ESkipReason.MISSING_TEXTURE }], unpainted: new Set(["text"]) });
    });

    it("should make room for the quads of such a picture when it shows more texels than the buffers hold quads", () => {
      const frame = createFrame();
      const picture = pictureOf(40, 40, Array.from({ length: 40 * 40 * 4 }, (_, index) => index % 251));
      const { table } = holdTextures(texturesOf({ buttons: new Map([[EButton.UP, picture]]) }));
      const list = listOf([boxOf(rectangleOf(0, 0, 1, 1), 0x112233FF), buttonOf(rectangleOf(0, 0, 40, 40), EButton.UP)], [flushOf(EFlushCause.END, 1, 2)]);
      const encoding = encodeDisplayList(frame, list, table, 40, 40);

      expect(encoding.quads).toBe(1601);
      expect(frame.capacity).toBe(2048);
      expect(readQuad(frame, 0).tint).toEqual([0x11, 0x22, 0x33, 0xFF]);
      expect(readQuad(frame, 1).span).toEqual([0, 0, 1, 1]);
      expect(readQuad(frame, 1600).span).toEqual([39, 39, 40, 40]);
      expect([readQuad(frame, 1600).across[0], readQuad(frame, 1600).down[0]]).toEqual([39, 39]);
      expect(readBatches(frame, encoding)).toEqual([[0, 1601, 1]]);
    });

    it("should read it between its texels after a glyph whose sheet is not held, which the game draws all the same", () => {
      const list = listOf([glyphOf(SQUARE, undefined, WHITE, EFontSheet.FONT2), buttonOf(SQUARE, EButton.UP)], [flushOf(EFlushCause.END, 0, 2)]);
      const { frame, encoding } = encode(list);

      expect(encoding.skipped).toEqual([{ index: 0, reason: ESkipReason.MISSING_TEXTURE }]);
      expect(readQuad(frame, 0).sampling).toBe(0);
    });

    it("should read it between its texels when the buffer is emptied while the TextDraws are drawn", () => {
      const { frame } = encode(listOf([buttonOf(SQUARE, EButton.UP)], [flushOf(EFlushCause.FULL, 0, 1)]));

      expect(readQuad(frame, 0).sampling).toBe(0);
    });

    it("should keep that text marked where the buffer is also emptied for another reason", () => {
      const starts = [flushOf(EFlushCause.END, 1, 2), flushOf(EFlushCause.SHEET, 1)];
      const list = listOf([boxOf(SQUARE, WHITE), buttonOf(SQUARE, EButton.UP), spriteOf(SQUARE, WHITE, "plain")], starts);
      const { frame } = encode(list);

      // The button shows the four texels of its picture, a quad each, and the sprite comes after them.
      expect(readQuad(frame, 1).sampling).toBe(ESampling.NEAREST);
      expect(readQuad(frame, 5).source).toBe(ESource.PICTURE);
      expect(readQuad(frame, 5).sampling).toBe(0);
      expect(readQuad(frame, 5).isSolid).toBe(false);
    });

    it("should not carry the marks of a list over to the next one", () => {
      const frame = createFrame();
      const { table } = holdTextures(TEXTURES);

      encodeDisplayList(frame, listOf([buttonOf(SQUARE, EButton.UP)], [flushOf(EFlushCause.END, 0, 1), flushOf(EFlushCause.END, 3)]), table, 16, 16);
      encodeDisplayList(frame, listOf([buttonOf(SQUARE, EButton.UP), boxOf(SQUARE, WHITE), boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "plain")]), table, 16, 16);

      expect(readQuad(frame, 0).sampling).toBe(0);
      expect(readQuad(frame, 3).isSolid).toBe(true);
    });
  });

  describe("for the draw calls", () => {
    /**
     * @description
     * Twelve pictures of one texel, each under the name of a sprite of the library test
     */
    const MANY = texturesOf({
      sheets: new Map([[EFontSheet.FONT1, SHEET]]),
      sprites: new Map(Array.from({ length: 12 }, (_, index) => [`test:picture${index}`, pictureOf(1, 1, [index, 0, 0, 255])])),
    });

    it("should draw quads of one flat color in one draw call that reads no texture", () => {
      const { frame, encoding } = encode(listOf([boxOf(SQUARE, WHITE), boxOf(SQUARE, WHITE), buttonOf(SQUARE, EButton.CROSS)]));

      expect(readBatches(frame, encoding)).toEqual([[0, 3, 0]]);
    });

    it("should draw consecutive quads of one texture in one draw call", () => {
      const { frame, encoding } = encode(listOf(Array.from({ length: 500 }, () => glyphOf(SQUARE))));

      expect(readBatches(frame, encoding)).toEqual([[0, 500, 1]]);
      expect(readQuad(frame, 499).unit).toBe(0);
    });

    it("should not start a draw call for a quad of one flat color, nor for one that is not blended", () => {
      const list = listOf([glyphOf(SQUARE), boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "plain"), boxOf(SQUARE, 0x00000080), glyphOf(SQUARE)]);
      const { frame, encoding } = encode(list);

      expect(readBatches(frame, encoding)).toEqual([[0, 5, 2]]);
      expect([0, 1, 2, 3, 4].map(index => readQuad(frame, index).isSolid)).toEqual([false, true, true, false, false]);
    });

    it("should give each texture of a draw call a unit of its own, and the same one each time it comes back", () => {
      const { table } = holdTextures(MANY);
      const names = [0, 1, 0, 2, 1, 0, 3];
      const { frame, encoding } = encode(listOf(names.map(name => spriteOf(SQUARE, WHITE, `picture${name}`))), undefined, table);

      expect(readBatches(frame, encoding)).toEqual([[0, 7, 4]]);
      expect(names.map((_, index) => readQuad(frame, index).unit)).toEqual([0, 1, 0, 2, 1, 0, 3]);
      expect(frame.batches.at(0)?.textures).toEqual([0, 1, 2, 3].map(name => table.sprites.get(`test:picture${name}`)));
    });

    it("should read from as many textures as there are units in one draw call", () => {
      const { frame, encoding } = encode(listOf(Array.from({ length: TEXTURE_UNITS }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index}`))), undefined, holdTextures(MANY).table);

      expect(readBatches(frame, encoding)).toEqual([[0, 8, 8]]);
    });

    it("should start a new draw call when one more texture is read than there are units", () => {
      const { table } = holdTextures(MANY);
      const names = [0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 8];
      const { frame, encoding } = encode(listOf(names.map(name => spriteOf(SQUARE, WHITE, `picture${name}`))), undefined, table);

      expect(readBatches(frame, encoding)).toEqual([[0, 8, 8], [8, 3, 2]]);
      expect([8, 9, 10].map(index => readQuad(frame, index).unit)).toEqual([0, 1, 0]);
      expect(frame.batches.at(1)?.textures).toEqual([table.sprites.get("test:picture8"), table.sprites.get("test:picture0")]);
    });

    it("should keep the order of the list across draw calls, and never move a command to save one", () => {
      const { table } = holdTextures(MANY);
      const names = Array.from({ length: 40 }, (_, index) => index % 12);
      const { frame, encoding } = encode(listOf(names.map((name, index) => spriteOf(SQUARE, (index << 8 | 0xFF) >>> 0, `picture${name}`))), undefined, table);

      expect(encoding.batches).toBe(5);
      expect(names.map((_, index) => readQuad(frame, index).tint[2])).toEqual(names.map((_, index) => index));
      expect(readBatches(frame, encoding).map(([first = 0, count = 0]) => first + count)).toEqual([8, 16, 24, 32, 40]);
    });

    it("should close a draw call with the quads of one flat color that follow its last texture", () => {
      const { table } = holdTextures(MANY);
      const commands = [...Array.from({ length: 9 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index}`)), boxOf(SQUARE, WHITE)];
      const { frame, encoding } = encode(listOf([boxOf(SQUARE, WHITE), ...commands]), undefined, table);

      expect(readBatches(frame, encoding)).toEqual([[0, 9, 8], [9, 2, 1]]);
    });

    it("should not count a texture whose quad covers no pixel", () => {
      const { table } = holdTextures(MANY);
      const off = rectangleOf(50, 50, 60, 60);
      const commands = [...Array.from({ length: 11 }, (_, index) => spriteOf(index < 6 ? off : SQUARE, WHITE, `picture${index}`))];
      const { frame, encoding } = encode(listOf(commands), undefined, table);

      expect(readBatches(frame, encoding)).toEqual([[0, 5, 5]]);
    });

    it("should use only the draw calls a frame needs of those an earlier frame left", () => {
      const { table } = holdTextures(MANY);
      const frame = createFrame();

      encodeDisplayList(frame, listOf(Array.from({ length: 30 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index % 12}`))), table, 16, 16);

      const encoding = encodeDisplayList(frame, listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE)]), holdTextures(TEXTURES).table, 16, 16);

      expect(frame.batches.length).toBeGreaterThan(1);
      expect(readBatches(frame, encoding)).toEqual([[0, 2, 1]]);
    });
  });

  describe("for what it skips", () => {
    it("should skip a command whose texture is not held, and write the rest", () => {
      const list = listOf([glyphOf(SQUARE, undefined, WHITE, EFontSheet.FONT2), boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "nothing"), previewOf(SQUARE, WHITE, "nothing"), buttonOf(SQUARE, EButton.LEFT), glyphOf(SQUARE)]);
      const { encoding } = encode(list);

      expect(encoding.quads).toBe(2);
      expect(encoding.skipped).toEqual([0, 2, 3, 4].map(index => ({ index, reason: ESkipReason.MISSING_TEXTURE })));
    });

    it("should report a command whose texture is not held also when it covers no pixel", () => {
      expect(encode(listOf([spriteOf(rectangleOf(40, 40, 50, 50), WHITE, "nothing")])).encoding.skipped).toEqual([{ index: 0, reason: ESkipReason.MISSING_TEXTURE }]);
    });

    it("should still switch the blending off for a box and on for text when it skips what lies between", () => {
      const list = listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE, undefined, WHITE, EFontSheet.FONT2), spriteOf(SQUARE, WHITE, "plain")], [flushOf(EFlushCause.FULL, 1, 2)]);
      const { frame, encoding } = encode(list);

      expect(encoding.skipped).toEqual([{ index: 1, reason: ESkipReason.MISSING_TEXTURE }]);
      expect(readQuad(frame, 1).isSolid).toBe(false);
    });
  });

  describe("for a run of glyphs", () => {
    it("should write the very bytes the commands of the run are written as, whatever its rectangles, its sheet and how it is read", () => {
      const random = createRandom(29);
      const { width, height, pixels } = pictureOf(8, 8, Array.from({ length: 256 }, (_, index) => index));
      const colored: ISheet = { width, height, alpha: new Uint8Array(64), pixels };
      const { table } = holdTextures(texturesOf({ sheets: new Map([[EFontSheet.FONT1, sheetOf(16, 13, Array.from({ length: 208 }, (_, index) => index))], [EFontSheet.FONT2, colored]]) }));
      let quads = 0;

      for (let round = 0; round < 60; round++) {
        const count = 1 + Math.floor(random() * 40);
        const places = Float32Array.from({ length: count * 4 }, (_, index) => pick(random, [random() * 80 - 20, random() * 80 - 20, random() * 80 - 20, Math.floor(random() * 64), index % 4 < 2 ? 10.5 : 11.25, Infinity, Number.NaN].slice(0, random() < 0.05 ? 7 : 5)));
        const sheet = pick(random, [EFontSheet.FONT1, EFontSheet.FONT2]);
        const run: TRun = { kind: GLYPH_RUN, textdrawId: "text", sheet, first: 0, count, places, textures: Array.from({ length: count }, () => random() < 0.7 ? getGlyphQuad(Math.floor(random() * 240)) : randomPart(random)), colors: Array.from({ length: count }, () => randomColor(random)) };
        const state = pick(random, [DEFAULT_FRAME_STATE, { blending: false, address: ETextureAddress.WRAP }]);
        const list = createDisplayList([boxOf(SQUARE, WHITE), run], [], []);
        const [one, other] = [createFrame(), createFrame()];
        const encoding = encodeDisplayList(one, list, table, 64, 48, state);

        // A list that is put together by hand is written command by command.
        expect(encoding).toEqual(encodeDisplayList(other, listOf(list.commands), table, 64, 48, state));
        expect(one.bytes.subarray(0, encoding.quads * QUAD_BYTES)).toEqual(other.bytes.subarray(0, encoding.quads * QUAD_BYTES));
        quads += encoding.quads;
      }

      expect(quads).toBeGreaterThan(500);
    });
  });

  describe("for its buffers", () => {
    it("should write a list of the same length again without making anything", () => {
      const frame = createFrame();
      const { table } = holdTextures(TEXTURES);
      const list = listOf(Array.from({ length: 3000 }, () => glyphOf(SQUARE)));

      encodeDisplayList(frame, list, table, 16, 16);

      const { data, floats, bytes } = frame;
      const batches = [...frame.batches];
      const textures = frame.batches.map(batch => batch.textures);

      encodeDisplayList(frame, list, table, 16, 16);

      expect(frame.capacity).toBe(4096);
      expect(frame.data).toBe(data);
      expect(frame.floats).toBe(floats);
      expect(frame.bytes).toBe(bytes);
      expect(frame.batches).toHaveLength(batches.length);
      expect(frame.batches.every((batch, index) => batch === batches[index] && batch.textures === textures[index])).toBe(true);
    });

    it("should make room for a list that is longer than any before it, and write all of it", () => {
      const frame = createFrame();
      const list = listOf(Array.from({ length: 2500 }, (_, index) => boxOf(SQUARE, ((index % 256) << 8 | 0xFF) >>> 0)));
      const encoding = encodeDisplayList(frame, list, holdTextures(TEXTURES).table, 16, 16);

      expect(encoding.quads).toBe(2500);
      expect(frame.capacity).toBe(4096);
      expect(readQuad(frame, 2499).tint).toEqual([0, 0, 2499 % 256, 255]);
    });

    it("should change nothing of the list and the textures it is given", () => {
      const list = Object.freeze(listOf(Object.freeze([Object.freeze(boxOf(Object.freeze(SQUARE), WHITE)), Object.freeze(glyphOf(SQUARE))]), Object.freeze([Object.freeze(flushOf(EFlushCause.END, 1, 2))])));
      const { table } = holdTextures(TEXTURES);
      const before = [...table.sheets.values(), ...table.sprites.values()].map(texture => ({ ...texture }));

      expect(encode(list, Object.freeze({ ...DEFAULT_FRAME_STATE }), table).encoding.quads).toBe(2);
      expect([...table.sheets.values(), ...table.sprites.values()]).toEqual(before);
    });
  });

  describe("against the software paint", () => {
    it("should give the same pixels for boxes, on whole edges and between pixels, opaque and see-through", () => {
      const list = listOf([
        boxOf(rectangleOf(0, 0, 16, 16), 0x3A506BFF),
        boxOf(rectangleOf(2.3, 1.7, 9.5, 12.5), 0xFF000080),
        boxOf(rectangleOf(9.5, 3, 14, 12.5), 0x00FF0001),
        boxOf(rectangleOf(12, 12, 4, 4), 0x0000FFFE),
        boxOf(rectangleOf(0, 0, 16, 16), 0xFFFFFF00),
      ]);
      const { software, encoded } = paintBoth(sceneOf(16, 16, list));

      expect([...encoded.pixels]).toEqual([...software.pixels]);
    });

    it("should give the same pixels for a texture that is magnified, squeezed, mirrored and read past its edge", () => {
      const list = listOf([
        spriteOf(rectangleOf(0.4, 0.6, 13.1, 11.9)),
        spriteOf(rectangleOf(15.5, 15.2, 8.2, 9.7), 0x80FF80C0),
        spriteOf(rectangleOf(1.5, 12.5, 2.6, 13.6), WHITE, "plain"),
        glyphOf(rectangleOf(3.3, 2.2, 12.9, 14.4), { left: -0.4, right: 1.6, top: 0.2, bottomLeft: 2.2, bottomRight: 2.2 }, 0xFFFF00E0),
      ]);

      for (const address of [ETextureAddress.CLAMP, ETextureAddress.WRAP]) {
        const { software, encoded } = paintBoth(sceneOf(16, 16, list, TEXTURES, { blending: true, address }));

        expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });
      }
    });

    it("should give the same pixels for a short glyph, whose two triangles read differently, also turned around", () => {
      const sheet = sheetOf(4, 4, Array.from({ length: 16 }, (_, index) => index * 17));
      const part = { left: 0.1, right: 0.9, top: 0.05, bottomLeft: 0.6, bottomRight: 0.95 };
      const list = listOf([glyphOf(rectangleOf(0.5, 0.25, 15.25, 7.75), part), glyphOf(rectangleOf(15.5, 15.5, 1.5, 8.5), part, 0xFF8040C0)]);
      const { software, encoded } = paintBoth(sceneOf(16, 16, list, { sheets: new Map([[EFontSheet.FONT1, sheet]]) }));

      expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });
    });

    it("should give the same pixels for the picture of a button that is read from the nearest texel", () => {
      const list = listOf([buttonOf(rectangleOf(0.3, 0.7, 15.6, 15.1), EButton.UP, 0xFFFFFFC0), glyphOf(rectangleOf(4, 4, 12, 12)), buttonOf(rectangleOf(8.5, 0.5, 15.5, 7.5), EButton.UP)], [flushOf(EFlushCause.END, 0, 3)]);
      const { software, encoded } = paintBoth(sceneOf(16, 16, list, TEXTURES, { blending: true, address: ETextureAddress.WRAP }));

      expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });
    });

    it("should give the same pixels for such a picture where the edges of its texels fall on the centers of pixels", () => {
      // A picture of 3 by 5 texels, each of a color of its own, over a whole number of pixels a texel and a third
      // of one. Shifted by what the game shifts a picture, every edge of a texel lies on the center of a pixel.
      const picture = pictureOf(3, 5, Array.from({ length: 15 }, (_, texel) => [texel * 17, 255 - texel * 17, texel * 5, 255]).flat());
      const sizes = [[3, 5], [9, 15], [21, 10], [1, 35], [36, 25]] as const;

      for (const address of [ETextureAddress.CLAMP, ETextureAddress.WRAP]) {
        for (const [width, height] of sizes) {
          const left = 2 + width / 1024;
          const top = 1 + height / 1024;
          const list = listOf([buttonOf(rectangleOf(left, top, left + width, top + height), EButton.UP), buttonOf(rectangleOf(left + width, top + height, left, top), EButton.LEFT)], [flushOf(EFlushCause.END, 0, 2)]);
          const { software, encoded } = paintBoth(sceneOf(40, 40, list, { buttons: new Map([[EButton.UP, picture], [EButton.LEFT, picture]]) }, { blending: true, address }, 0x000000FF));

          expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });
        }
      }
    });

    it("should give the same pixels for a part of a sheet that is painted before the screen fade and after it, on a frame that reads around", () => {
      // A sheet with alpha in its third row and in its last one, and a part that lies below its bottom edge:
      // read around, the part shows the third row, and held at the edge it shows the last one.
      const sheet = sheetOf(8, 8, [0, 0, 200, 0, 0, 0, 0, 255].flatMap(alpha => Array.from<number>({ length: 8 }).fill(alpha)));
      const below = { left: 0, right: 1, top: 1.2, bottomLeft: 1.6, bottomRight: 1.6 };
      const list = listOf([glyphOf(rectangleOf(0, 0, 8, 8), below), glyphOf(rectangleOf(8, 0, 16, 8), below)], [flushOf(EFlushCause.FULL, 0, 1), flushOf(EFlushCause.END, 1, 2)]);
      const { software, encoded } = paintBoth(sceneOf(16, 16, list, { sheets: new Map([[EFontSheet.FONT1, sheet]]) }, { blending: true, address: ETextureAddress.WRAP }));

      expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });
      expect([...encoded.pixels.subarray(0, 4)]).toEqual([20, 20, 20, 20]);
      expect([...encoded.pixels.subarray(8 * 4, 9 * 4)]).toEqual([255, 255, 255, 255]);
    });

    it("should give the same pixels for a screen of TextDraws without a texture slot, and blend each plain sprite as their boxes and their text leave it", () => {
      const scene = slotlessScene(160, 112, {
        sheets: new Map([[EFontSheet.FONT1, SHEET]]),
        sprites: new Map([["test:plain", pictureOf(1, 1, [255, 0, 0, 255], false)]]),
        buttons: new Map([[EButton.UP, PICTURE], [EButton.DOWN, PICTURE]]),
      }, 0x0000FFFF);
      const { software, encoded, skipped, reported } = paintBoth(scene);
      const probes = scene.list.commands.filter(command => command.textdrawId.startsWith("probe")).map(({ rectangle }) => {
        const offset = (Math.floor((rectangle.top + rectangle.bottom) / 2) * scene.width + Math.floor((rectangle.left + rectangle.right) / 2)) * 4;

        return [...encoded.pixels.subarray(offset, offset + 4)];
      });

      expect(skipped).toEqual([]);
      expect(reported).toEqual([]);
      expect(compare(software, encoded)).toEqual({ differing: 0, most: 0 });

      // Solid, a plain sprite is red. Blended by half over the blue of the screen, it is as much blue as red.
      expect(probes).toEqual(SLOTLESS_SOLID.map(isSolid => isSolid ? [255, 0, 0, 255] : [128, 0, 127, 255]));
    });

    it("should give the same pixels and skip the same commands for lists made at random, to within a level where a blend lands on a half", () => {
      let channels = 0;
      let differing = 0;

      for (let seed = 1; seed <= 20; seed++) {
        const scene = randomScene(seed, 48, 40, 100, 30);
        const { software, encoded, skipped, reported } = paintBoth(scene);
        const difference = compare(software, encoded);

        expect(reported).toEqual(skipped);
        expect(difference.most).toBeLessThanOrEqual(1);

        channels += software.pixels.length;
        differing += difference.differing;
      }

      // Both compute in doubles, and take the same steps in another order: they part only where a blend lands
      // within a hair of halfway between two whole numbers.
      expect(differing / channels).toBeLessThan(1e-5);
    }, SLOW_TEST_TIMEOUT);
  });
});
