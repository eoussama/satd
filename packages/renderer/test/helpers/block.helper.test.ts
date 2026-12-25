import type { IDisplayList } from "@satd/layout";

import type { IPainting } from "../../src/types/painting.type.ts";
import type { IResources } from "../../src/types/resources.type.ts";
import type { ITextureTable } from "../../src/types/texture.type.ts";
import type { IContextDouble } from "../doubles/context.double.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { describe, expect, it } from "vitest";

import { DRAW_GAP, QUAD_BYTES, TEXTURE_UNITS } from "../../src/consts/index.ts";
import { EPaintAttribute } from "../../src/enums/paint-attribute.enum.ts";
import { drawBlocks, dropBlock, listDraws, sendBlock } from "../../src/helpers/block.helper.ts";
import { createFrame } from "../../src/helpers/frame.helper.ts";
import { createPainting, updatePainting } from "../../src/helpers/painting.helper.ts";
import { createResources } from "../../src/helpers/resources.helper.ts";
import { boxOf, glyphOf, listOf, rectangleOf, spriteOf, WHITE } from "../builders/command.builder.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



/**
 * @description
 * A rectangle that covers 4 by 4 pixels from the top left corner of the screen
 */
const SQUARE = rectangleOf(0, 0, 4, 4);

/**
 * @description
 * What a test sends and draws the blocks of a list with
 */
interface IBench {

  /**
   * @description
   * The context
   */
  readonly double: IContextDouble;

  /**
   * @description
   * What the renderer keeps on it
   */
  readonly resources: IResources;

  /**
   * @description
   * The textures it holds
   */
  readonly textures: ITextureTable;

  /**
   * @description
   * The painting
   */
  readonly painting: IPainting;

  /**
   * @description
   * Bring the painting up to a list and hand its blocks to the context, and forget the calls before that
   */
  readonly send: (list: IDisplayList) => void;
}

/**
 * @description
 * Make a context that stands in for a real one with twelve sprites and a sheet on it, and a painting of a screen of 640 by 448
 *
 * @returns What to send and to draw blocks with
 */
function setUp(): IBench {
  const double = createContextDouble();
  const [, resources] = createResources(double.gl);
  const make = (): NonNullable<ReturnType<ITextureTable["sprites"]["get"]>> => ({ handle: double.gl.createTexture(), width: 1, height: 1, isAlphaMap: false, hasAlpha: true });
  const textures: ITextureTable = { sheets: new Map([[EFontSheet.FONT1, make()]]), sprites: new Map(Array.from({ length: 12 }, (_, index) => [`test:picture${index}`, make()])), previews: new Map(), buttons: new Map() };
  const painting = createPainting();
  let spare = createFrame();

  invariant(isDefined(resources), "the resources are made");

  return {
    double,
    resources,
    textures,
    painting,
    send: (list) => {
      ({ spare } = updatePainting(painting, spare, list, textures, 640, 448));
      double.calls.length = 0;
      painting.blocks.forEach(block => sendBlock(double.gl, resources, block));
    },
  };
}

describe("sendBlock", () => {
  it("should make a buffer for a block with room for its quads, and hand it all of them", () => {
    const { double, painting, send } = setUp();
    const { gl } = double;

    send(listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE)]));

    const [block] = painting.blocks;

    expect(callsOf(double, "bufferData")).toEqual([[gl.ARRAY_BUFFER, block?.frame.data.byteLength, gl.DYNAMIC_DRAW]]);
    expect(callsOf(double, "bufferSubData")).toEqual([[gl.ARRAY_BUFFER, 0, block?.frame.bytes, 0, 2 * QUAD_BYTES]]);
  });

  it("should read what is the same for the four corners of a quad once for each quad, its color as four bytes and how it is painted as whole numbers", () => {
    const { double, resources, send } = setUp();
    const { gl } = double;

    send(listOf([boxOf(SQUARE, WHITE)]));

    const divisors = callsOf(double, "vertexAttribDivisor");

    expect(callsOf(double, "bindBuffer").at(0)).toEqual([gl.ARRAY_BUFFER, resources.corners]);
    expect(divisors).toEqual([EPaintAttribute.SPAN, EPaintAttribute.ACROSS, EPaintAttribute.DOWN, EPaintAttribute.SLANT, EPaintAttribute.TINT, EPaintAttribute.MODE].map(attribute => [attribute, 1]));
    expect(callsOf(double, "enableVertexAttribArray").map(([attribute]) => attribute)).toEqual([EPaintAttribute.CORNER, ...divisors.map(([attribute]) => attribute)]);
    expect(callsOf(double, "vertexAttribPointer").at(-1)).toEqual([EPaintAttribute.TINT, 4, gl.UNSIGNED_BYTE, false, QUAD_BYTES, 64]);
    expect(callsOf(double, "vertexAttribIPointer")).toEqual([[EPaintAttribute.MODE, 4, gl.BYTE, QUAD_BYTES, 68]]);
  });

  it("should hand over the quads that changed and no others, and nothing when none did", () => {
    const { double, painting, send } = setUp();
    const boxes = Array.from({ length: 10 }, (_, index) => boxOf(rectangleOf(index, 0, index + 4, 4), WHITE));

    send(listOf(boxes));
    send(listOf(boxes.with(6, boxOf(rectangleOf(50, 0, 54, 4), WHITE))));

    expect(callsOf(double, "bufferSubData")).toEqual([[double.gl.ARRAY_BUFFER, 6 * QUAD_BYTES, painting.blocks[0]?.frame.bytes, 6 * QUAD_BYTES, QUAD_BYTES]]);
    expect(callsOf(double, "bufferData")).toEqual([]);

    send(listOf(painting.runs.flatMap(run => "rectangle" in run ? [run] : [])));

    expect(double.calls).toEqual([]);
  });

  it("should give a buffer more room only when its quads outgrow it, and hand it all of them then", () => {
    const { double, painting, send } = setUp();
    const boxes = Array.from({ length: 10 }, () => boxOf(SQUARE, WHITE));

    send(listOf(boxes));
    send(listOf([...boxes, boxOf(SQUARE, WHITE)]));

    const [block] = painting.blocks;

    expect(callsOf(double, "bufferData")).toEqual([[double.gl.ARRAY_BUFFER, block?.frame.data.byteLength, double.gl.DYNAMIC_DRAW]]);
    expect(callsOf(double, "bufferSubData").at(0)?.slice(-2)).toEqual([0, 11 * QUAD_BYTES]);

    send(listOf([...boxes, boxOf(SQUARE, WHITE)]));

    expect(callsOf(double, "bufferData")).toEqual([]);
  });
});

describe("dropBlock", () => {
  it("should take the buffer of a block off the graphics card with how it is read, and mind a block that has none", () => {
    const { double, painting, resources, send } = setUp();

    send(listOf([boxOf(SQUARE, WHITE)]));

    const before = double.live.size;
    const [block] = painting.blocks;

    invariant(isDefined(block), "the list has a block");
    dropBlock(double.gl, block);
    dropBlock(double.gl, block);

    expect(double.live.size).toBe(before - 2);
    expect(double.live.has(resources.corners)).toBe(true);
  });
});

describe("listDraws", () => {
  const far = (index: number): ReturnType<typeof boxOf> => boxOf(rectangleOf(300, 300, 304, 304 + index % 2), WHITE);

  it("should leave out the quads that do not reach into any of the parts", () => {
    const { painting, send } = setUp();

    send(listOf([boxOf(SQUARE, WHITE), far(0), boxOf(rectangleOf(100, 100, 110, 110), WHITE), far(1)]));

    const [block] = painting.blocks;

    invariant(isDefined(block), "the list has a block");

    expect(listDraws(block, [rectangleOf(105, 105, 106, 106)])).toEqual([{ first: 2, count: 1, textures: [] }]);
    expect(listDraws(block, [rectangleOf(4, 0, 100, 448)])).toEqual([]);
    expect(listDraws(block, [])).toEqual([]);
  });

  it("should take a few quads along that lie between two that do, and start another draw call past many", () => {
    const { painting, send } = setUp();
    const between = (count: number): Array<ReturnType<typeof boxOf>> => Array.from({ length: count }, (_, index) => far(index));

    send(listOf([boxOf(SQUARE, WHITE), ...between(DRAW_GAP), boxOf(SQUARE, WHITE), ...between(DRAW_GAP + 1), boxOf(SQUARE, WHITE)]));

    const [block] = painting.blocks;

    invariant(isDefined(block), "the list has a block");

    expect(listDraws(block, [SQUARE]).map(({ first, count }) => [first, count])).toEqual([[0, DRAW_GAP + 2], [DRAW_GAP * 2 + 3, 1]]);
  });

  it("should not lose count over a run that covers no pixel, once the quads before it have moved", () => {
    const { painting, send } = setUp();
    const nowhere = boxOf(rectangleOf(900, 0, 910, 10), WHITE);
    const sprites = Array.from({ length: 12 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index}`));
    const boxes = Array.from({ length: 6 }, (_, index) => far(index));

    // The run that covers nothing stands at the end of the first draw call, and the boxes before it go.
    send(listOf([...boxes, ...sprites.slice(0, 8), nowhere, ...sprites.slice(8)]));
    send(listOf([...sprites.slice(0, 8), nowhere, ...sprites.slice(8)]));

    const [block] = painting.blocks;

    invariant(isDefined(block), "the list has a block");

    expect(block.runs.map(run => run.first)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 11]);
    expect(listDraws(block, [SQUARE])).toEqual(block.frame.batches.slice(0, 2));
  });

  it("should never draw quads of two draw calls in one, which read other textures from the same units", () => {
    const { painting, send } = setUp();

    send(listOf(Array.from({ length: 12 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index}`))));

    const [block] = painting.blocks;

    invariant(isDefined(block), "the list has a block");

    expect(listDraws(block, [SQUARE])).toEqual(block.frame.batches.slice(0, 2));
  });
});

describe("drawBlocks", () => {
  it("should draw every quad of every block, each block in as few draw calls as its textures take", () => {
    const { double, painting, resources, send } = setUp();
    const { gl } = double;

    send(listOf([boxOf(SQUARE, WHITE), ...Array.from({ length: 12 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index}`))]));
    double.calls.length = 0;
    drawBlocks(gl, resources, painting.blocks, null);

    expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 9], [gl.TRIANGLE_STRIP, 0, 4, 4]]);
    expect(callsOf(double, "vertexAttribPointer").filter(([attribute]) => attribute === EPaintAttribute.SPAN).map(call => call.at(-1))).toEqual([9 * QUAD_BYTES]);
    expect(callsOf(double, "bindVertexArray")).toEqual([[painting.blocks[0]?.store?.array], [null]]);
  });

  it("should bind a texture that is bound to its unit already no second time", () => {
    const { double, painting, resources, textures, send } = setUp();
    const { gl } = double;

    // More glyphs than a block holds, all from one sheet.
    send(listOf(Array.from({ length: 5000 }, () => glyphOf(SQUARE))));
    double.calls.length = 0;
    drawBlocks(gl, resources, painting.blocks, null);

    expect(painting.blocks).toHaveLength(2);
    expect(callsOf(double, "bindTexture")).toEqual([...Array.from({ length: TEXTURE_UNITS }, () => [gl.TEXTURE_2D, resources.blank]), [gl.TEXTURE_2D, textures.sheets.get(EFontSheet.FONT1)?.handle]]);
    expect(callsOf(double, "drawArraysInstanced")).toHaveLength(2);
  });

  it("should leave a block alone that does not reach into any of the parts", () => {
    const { double, painting, resources, send } = setUp();

    send(listOf([boxOf(SQUARE, WHITE)]));
    double.calls.length = 0;
    drawBlocks(double.gl, resources, painting.blocks, [rectangleOf(100, 100, 200, 200)]);

    expect(callsOf(double, "drawArraysInstanced")).toEqual([]);
    expect(callsOf(double, "bindVertexArray")).toEqual([[null]]);
  });
});
