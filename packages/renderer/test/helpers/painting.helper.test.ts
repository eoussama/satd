import type { IDisplayList, IRectangle } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IFrameState } from "@satd/raster";

import type { IFrame } from "../../src/types/frame.type.ts";
import type { IBlock, IPainting, IPaintingChange } from "../../src/types/painting.type.ts";
import type { ITexture, ITextureTable } from "../../src/types/texture.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, EButton, EFlushCause, layoutScreenFrom } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { DEFAULT_FRAME_STATE, ESkipReason, ETextureAddress } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { BLOCK_QUADS } from "../../src/consts/block.const.ts";
import { MODE_OFFSET, QUAD_BYTES } from "../../src/consts/instance.const.ts";
import { listDraws } from "../../src/helpers/block.helper.ts";
import { encodeDisplayList } from "../../src/helpers/encode.helper.ts";
import { createFrame } from "../../src/helpers/frame.helper.ts";
import { createPainting, describePainting, updatePainting } from "../../src/helpers/painting.helper.ts";
import { boxOf, buttonOf, flushOf, glyphOf, listOf, rectangleOf, spriteOf, WHITE } from "../builders/command.builder.ts";
import { editDocument, randomTextDraw, SPRITE_NAMES } from "../builders/document.builder.ts";
import { createRandom, pick } from "../builders/scene.builder.ts";



const WIDTH = 640;
const HEIGHT = 448;

/**
 * @description
 * A quad as it is held to another: the pixels it covers, everything its bytes say but for the unit, and the texture at that unit
 */
interface IReadQuad {

  /**
   * @description
   * The pixels it covers
   */
  readonly span: IRectangle;

  /**
   * @description
   * Its bytes, with nothing for the unit
   */
  readonly bytes: string;

  /**
   * @description
   * The texture it reads, or nothing for a flat color
   */
  readonly texture: ITexture | undefined;
}

/**
 * @description
 * Read the quads of some draw calls
 *
 * @param frame - The buffers they are in
 * @param batches - How many draw calls they are drawn in
 * @returns The quads, in the order they are painted
 */
function readQuads(frame: IFrame, batches: number): Array<IReadQuad> {
  return frame.batches.slice(0, batches).flatMap(({ first, count, textures }) => Array.from({ length: count }, (_, index): IReadQuad => {
    const start = (first + index) * QUAD_BYTES;
    const bytes = frame.bytes.slice(start, start + QUAD_BYTES);
    const [left = 0, top = 0, right = 0, bottom = 0] = new Float32Array(bytes.buffer, 0, 4);
    const texture = bytes[MODE_OFFSET + 1] === 0 ? undefined : textures[bytes[MODE_OFFSET] ?? 0];

    bytes[MODE_OFFSET] = 0;

    return { span: rectangleOf(left, top, right, bottom), bytes: bytes.join(" "), texture };
  }));
}

/**
 * @description
 * Read the quads of a painting
 *
 * @param painting - The painting
 * @returns The quads, in the order they are painted
 */
function readPainting(painting: IPainting): Array<IReadQuad> {
  return painting.blocks.flatMap(block => readQuads(block.frame, block.batches));
}

/**
 * @description
 * Make the textures a random document reads, as the graphics card would hold them
 *
 * @returns The textures
 */
function makeTextures(): ITextureTable {
  const make = (size: number, isAlphaMap: boolean, hasAlpha: boolean): ITexture => ({ handle: {}, width: size, height: size, isAlphaMap, hasAlpha });

  return {
    sheets: new Map([[EFontSheet.FONT1, make(512, true, true)], [EFontSheet.FONT2, make(256, false, true)]]),
    sprites: new Map(SPRITE_NAMES.slice(0, -1).map((name, index) => [name, make(8 << (index % 3), false, index % 2 === 0)])),
    previews: new Map(),
    buttons: new Map([[EButton.UP, make(4, false, true)], [EButton.DOWN, make(2, false, true)]]),
  };
}

/**
 * @description
 * A painting that is brought up to one list after another, with the buffers that are spare in between
 */
interface IBench {

  /**
   * @description
   * The painting
   */
  readonly painting: IPainting;

  /**
   * @description
   * Bring it up to another list
   */
  readonly update: (list: IDisplayList, textures?: ITextureTable, state?: IFrameState) => IPaintingChange;
}

/**
 * @description
 * Start a painting on a screen the size of the canvas
 *
 * @param held - The textures it reads unless told otherwise
 * @returns The painting
 */
function start(held: ITextureTable = makeTextures()): IBench {
  const painting = createPainting();
  let spare = createFrame();

  return {
    painting,
    update: (list, textures = held, state = DEFAULT_FRAME_STATE) => {
      const change = updatePainting(painting, spare, list, textures, WIDTH, HEIGHT, state);

      ({ spare } = change);

      return change;
    },
  };
}

/**
 * @description
 * Make a document of texts that are alike
 *
 * @param count - How many
 * @param shadow - How large the shadow of each is, which is as large as that of a new TextDraw if not given
 * @returns The TextDraws
 */
function makeTexts(count: number, shadow: number = 2): Array<ITextDraw> {
  return Array.from({ length: count }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: "Twelve glyphs", shadow, position: { x: (index * 7) % 500, y: (index * 13) % 400 }, letterSize: { x: 0.2, y: 1 } }));
}

describe("updatePainting", () => {
  it("should come to the quads the whole list is written as, through any edits, textures that come and go, and other settings of the frame", () => {
    const random = createRandom(41);
    let steps = 0;
    let kept = 0;
    let total = 0;

    for (let round = 0; round < 14; round++) {
      const textures = makeTextures();
      const { painting, update } = start(textures);
      const store = new Map<IBlock, Uint8Array>();
      const frame = createFrame();
      let textdraws: ReadonlyArray<ITextDraw> = Array.from({ length: round === 0 ? 230 : Math.floor(random() * 40) }, (_, index) => randomTextDraw(random, `t${index}`, round === 0 ? { font: EFont.SPRITE } : {}));
      let state = DEFAULT_FRAME_STATE;
      let layout = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });
      let before: Array<IReadQuad> = [];
      const past = [textdraws];

      for (let step = 0; step < 30; step++) {
        const { areas } = update(layout.list, textures, state);
        const encoding = encodeDisplayList(frame, layout.list, textures, WIDTH, HEIGHT, state);
        const after = readPainting(painting);
        const { quads, skipped, unpainted } = describePainting(painting);

        expect(after).toEqual(readQuads(frame, encoding.batches));
        expect({ quads, skipped, unpainted }).toEqual({ quads: encoding.quads, skipped: encoding.skipped, unpainted: encoding.unpainted });

        // What the graphics card is handed of each block makes what it holds of the block what the block is.
        for (const block of painting.blocks) {
          const known = store.get(block) ?? new Uint8Array();
          const holds = new Uint8Array(Math.max(known.length, block.quads * QUAD_BYTES));

          holds.set(known);
          holds.set(block.frame.bytes.subarray(block.staleFrom * QUAD_BYTES, Math.max(block.staleTo, block.staleFrom) * QUAD_BYTES), Math.min(block.staleFrom, block.quads) * QUAD_BYTES);
          store.set(block, holds);
          block.staleFrom = Infinity;
          block.staleTo = 0;

          expect(holds.subarray(0, block.quads * QUAD_BYTES)).toEqual(block.frame.bytes.subarray(0, block.quads * QUAD_BYTES));
        }

        // Outside of the parts that change, a pixel is covered by the same quads in the same order as before.
        for (let probe = areas === null ? 60 : 0; probe < 60; probe++) {
          const [x, y] = [Math.floor(random() * WIDTH), Math.floor(random() * HEIGHT)];
          const holds = ({ left, top, right, bottom }: IRectangle): boolean => left <= x && x < right && top <= y && y < bottom;

          if (areas?.some(holds) === false) {
            const [one, other] = [before, after].map(all => all.filter(quad => holds(quad.span)));

            expect(one?.length === other?.length && one?.every((quad, index) => quad.bytes === other?.[index]?.bytes && quad.texture === other[index]?.texture)).toBe(true);
          }
        }

        // Painting those parts draws every quad that reaches into them, in order, none of it in a draw call that reads other textures.
        for (const block of areas === null ? [] : painting.blocks) {
          const batches = block.frame.batches.slice(0, block.batches);
          const draws = listDraws(block, areas ?? []);
          const drawn = draws.flatMap(({ first, count: size }) => Array.from({ length: size }, (_, index) => first + index));
          const reaching = readQuads(block.frame, block.batches).flatMap(({ span }, index) => areas?.some(part => span.left < part.right && part.left < span.right && span.top < part.bottom && part.top < span.bottom) === true ? [index] : []);
          const holding = new Set(drawn);

          expect(drawn.every((quad, index) => index === 0 || quad > (drawn[index - 1] ?? 0))).toBe(true);
          expect(reaching.every(quad => holding.has(quad))).toBe(true);
          expect(draws.every(draw => batches.some(batch => batch.textures === draw.textures && draw.first >= batch.first && draw.first + draw.count <= batch.first + batch.count))).toBe(true);
        }

        kept += areas === null ? 0 : after.filter(quad => !areas.some(({ left, top, right, bottom }) => quad.span.left < right && left < quad.span.right && quad.span.top < bottom && top < quad.span.bottom)).length;
        total += after.length;
        steps++;
        before = after;
        textdraws = editDocument(random, textdraws, past, `n${step}`);
        past.push(textdraws);
        layout = layoutScreenFrom(layout, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

        const name = pick(random, SPRITE_NAMES);
        const held = textures.sprites.get(name);

        if (random() < 0.1) {
          textures.sprites.delete(name);
        }
        else if (random() < 0.2 && isDefined(held)) {
          textures.sprites.set(name, { ...held });
        }
        else if (random() < 0.2) {
          textures.sprites.set(name, { handle: {}, width: 16, height: 16, isAlphaMap: false, hasAlpha: random() < 0.5 });
        }

        state = random() < 0.1 ? { blending: random() < 0.5, address: pick(random, [ETextureAddress.CLAMP, ETextureAddress.WRAP]) } : state;
      }
    }

    expect(steps).toBe(420);
    expect(kept / total).toBeGreaterThan(0.3);
  }, 60_000);

  it("should change nothing, and find no part of the screen that does, for a list that paints the same", () => {
    const textdraws = makeTexts(40);
    const { painting, update } = start();
    const first = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    update(first.list);

    const runs = painting.blocks.map(block => block.runs);

    painting.blocks.forEach(block => Object.assign(block, { staleFrom: Infinity, staleTo: 0 }));

    expect(update(layoutScreenFrom(first, [...textdraws], APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT }).list).areas).toEqual([]);
    expect(painting.blocks.every((block, index) => block.staleFrom >= block.staleTo && block.runs.every((run, place) => run === runs[index]?.[place]))).toBe(true);
  });

  it("should cut a long list into blocks, and write the one a change is in alone", () => {
    const textdraws = makeTexts(1000);
    const { painting, update } = start();
    const first = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    // Twelve glyphs with a shadow, a thousand times.
    update(first.list);

    expect(describePainting(painting).quads).toBe(24_000);
    expect(painting.blocks).toHaveLength(12);
    expect(painting.blocks.slice(0, -1).every(block => block.quads >= BLOCK_QUADS && block.quads < BLOCK_QUADS + 100)).toBe(true);

    painting.blocks.forEach(block => Object.assign(block, { staleFrom: Infinity, staleTo: 0 }));

    const target = textdraws[500]!;
    const { areas, dropped } = update(layoutScreenFrom(first, textdraws.with(500, { ...target, position: { x: target.position.x + 5, y: target.position.y } }), APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT }).list);
    const written = painting.blocks.filter(block => block.staleFrom < block.staleTo);

    expect(written.reduce((sum, block) => sum + block.staleTo - block.staleFrom, 0)).toBe(24);
    expect(areas).toHaveLength(1);
    expect(dropped).toEqual([]);
  });

  it("should move the quads of one block alone when a text is added, and give the block room until it holds too much", () => {
    // Without a shadow each text is one print, which the font buffer is never emptied in the middle of.
    const textdraws = makeTexts(1000, 0);
    const { painting, update } = start();
    let layout = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    update(layout.list);

    const blocks = [...painting.blocks];

    painting.blocks.forEach(block => Object.assign(block, { staleFrom: Infinity, staleTo: 0 }));
    layout = layoutScreenFrom(layout, textdraws.toSpliced(300, 0, createTextDraw({ id: "new", name: "new", text: "New", shadow: 0 })), APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });
    update(layout.list);

    expect(painting.blocks).toEqual(blocks);
    expect(painting.blocks.filter(block => block.staleFrom < block.staleTo)).toHaveLength(1);

    const many = Array.from({ length: 300 }, (_, index) => createTextDraw({ id: `new${index}`, name: "new", text: "Twelve glyphs", shadow: 0 }));

    layout = layoutScreenFrom(layout, textdraws.toSpliced(300, 0, ...many), APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });
    update(layout.list);

    expect(painting.blocks.length).toBeGreaterThan(blocks.length);
    expect(Math.max(...painting.blocks.map(block => block.quads))).toBeLessThanOrEqual(BLOCK_QUADS * 2);
  });

  it("should give up the blocks nothing is left of, and write what is left anew once it is spread over too many", () => {
    const textdraws = makeTexts(1700);
    const { painting, update } = start();
    const screen = { width: WIDTH, height: HEIGHT };
    const first = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, screen);

    update(first.list);

    const count = painting.blocks.length;
    const half = layoutScreenFrom(first, textdraws.slice(0, 850), APPROXIMATE_FONT_DATA, screen);
    const { dropped } = update(half.list);

    expect(dropped.length).toBeGreaterThan(count / 2 - 2);
    expect(painting.blocks.length + dropped.length).toBe(count);

    // One text in a hundred: a few glyphs in every block.
    update(first.list);

    const sparse = layoutScreenFrom(first, textdraws.filter((_, index) => index % 100 === 0), APPROXIMATE_FONT_DATA, screen);

    update(sparse.list);

    expect(painting.blocks.length).toBeGreaterThan(8);

    const { areas } = update(layoutScreenFrom(sparse, [], APPROXIMATE_FONT_DATA, screen).list);

    expect(areas).toBeNull();
    expect(painting.blocks).toEqual([]);
  });

  it.each([
    ["whose sheet is not there", {}, { ...makeTextures(), sheets: new Map() }],
    ["too small to cover a pixel", { letterSize: { x: 0.0001, y: 0.0001 } }, makeTextures()],
  ])("should keep the blocks of thousands of texts %s, and look which pixels change beside them", (_, init, textures) => {
    const box = createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 20, y: 30 }, textSize: { x: 60, y: 0 } });
    const textdraws = [box, ...makeTexts(1700).map(textdraw => ({ ...textdraw, ...init }))];
    const { painting, update } = start(textures);
    const first = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    update(first.list);

    const blocks = [...painting.blocks];
    const { areas, dropped } = update(layoutScreenFrom(first, textdraws.with(0, { ...box, position: { x: 21, y: 30 } }), APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT }).list);

    expect(blocks.length).toBeGreaterThan(8);
    expect(painting.blocks).toEqual(blocks);
    expect(areas).toHaveLength(1);
    expect(dropped).toEqual([]);
  });

  it("should not look which pixels change when nearly every run does", () => {
    const textdraws = makeTexts(1200);
    const { update } = start();
    const first = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    update(first.list);

    expect(update(layoutScreenFrom(first, textdraws.map(textdraw => ({ ...textdraw, position: { x: 1, y: 1 } })), APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT }).list).areas).toBeNull();
  });

  it("should write a run again whose texture is another one now, or is there now or gone", () => {
    const textures = makeTextures();
    const { painting, update } = start(textures);
    const [name = ""] = SPRITE_NAMES;
    const list = listOf([boxOf(rectangleOf(0, 0, 9, 9), WHITE), spriteOf(rectangleOf(20, 30, 40, 50), WHITE, "picture0"), glyphOf(rectangleOf(60, 60, 70, 70))]);
    const held = textures.sprites.get(name);

    invariant(isDefined(held), "the sprite has a texture");
    update(list);

    textures.sprites.set(name, { ...held });

    expect(update(list).areas).toEqual([rectangleOf(20, 30, 40, 50)]);

    textures.sprites.delete(name);

    expect(update(list).areas).toEqual([rectangleOf(20, 30, 40, 50)]);
    expect(describePainting(painting)).toMatchObject({ quads: 2, skipped: [{ index: 1, reason: ESkipReason.MISSING_TEXTURE }], unpainted: new Set(["sprite"]) });

    textures.sprites.set(name, held);

    expect(update(list).areas).toEqual([rectangleOf(20, 30, 40, 50)]);
    expect(update(list).areas).toEqual([]);
  });

  it("should write a sprite again that is painted solid after a box and was blended without it, though it is the same command", () => {
    const { painting, update } = start();
    const sprite = spriteOf(rectangleOf(20, 30, 40, 50), WHITE, "picture1");
    const box = boxOf(rectangleOf(300, 300, 310, 310), WHITE);

    update(listOf([sprite]));

    expect(update(listOf([box, sprite])).areas).toEqual([rectangleOf(20, 30, 40, 50), rectangleOf(300, 300, 310, 310)]);
    expect(readPainting(painting).map(quad => quad.bytes.endsWith(" 1"))).toEqual([true, true]);
    expect(update(listOf([box, sprite], [flushOf(EFlushCause.FULL, 1)])).areas).toEqual([rectangleOf(20, 30, 40, 50)]);
  });

  it("should write a button again that is read from the nearest texel once the text it is in is left for the end of the frame", () => {
    const { painting, update } = start();
    const button = buttonOf(rectangleOf(0, 0, 16, 16), EButton.UP);

    update(listOf([button], [flushOf(EFlushCause.FULL, 0, 1)]));

    expect(describePainting(painting).quads).toBe(1);

    update(listOf([button], [flushOf(EFlushCause.END, 0, 1)]));

    expect(describePainting(painting).quads).toBe(16);
  });

  it("should paint a run in the order it has, and find the pixels of one that is put elsewhere", () => {
    const { update } = start();
    const [under, middle, over] = [boxOf(rectangleOf(0, 0, 9, 9), WHITE), boxOf(rectangleOf(100, 0, 109, 9), WHITE), boxOf(rectangleOf(200, 0, 209, 9), WHITE)];

    update(listOf([under, middle, over]));

    expect(update(listOf([middle, over, under])).areas).toEqual([rectangleOf(0, 0, 9, 9)]);
  });

  it("should leave nothing behind in a drag of thousands of moves", () => {
    const textdraws = makeTexts(60);
    const { painting, update } = start();
    const screen = { width: WIDTH, height: HEIGHT };
    let layout = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, screen);

    update(layout.list);

    const [{ frame }] = painting.blocks as [IBlock];
    const { capacity } = frame;

    for (let move = 0; move < 2000; move++) {
      layout = layoutScreenFrom(layout, textdraws.with(30, { ...textdraws[30]!, position: { x: (move % 700) - 30, y: 100 } }), APPROXIMATE_FONT_DATA, screen);
      update(layout.list);
    }

    expect(painting.blocks).toHaveLength(1);
    expect(painting.blocks[0]?.frame.capacity).toBeLessThanOrEqual(Math.max(capacity, 1024) * 2);
    expect(painting.blocks[0]?.frame.batches.length).toBeLessThanOrEqual(2);
  }, 30_000);
});

describe("describePainting", () => {
  it("should count nothing for a screen nothing was painted on", () => {
    expect(describePainting(createPainting())).toEqual({ quads: 0, batches: 0, skipped: [], unpainted: new Set() });
  });

  it("should tell every glyph of a text whose sheet is not there, by its place in the list", () => {
    const { painting, update } = start({ ...makeTextures(), sheets: new Map() });
    const list = buildDisplayList([createTextDraw({ id: "box", name: "box", text: "_", useBox: true }), createTextDraw({ id: "text", name: "text", text: "ABC", shadow: 0 })], APPROXIMATE_FONT_DATA, { width: WIDTH, height: HEIGHT });

    update(list);

    const encoding = describePainting(painting);

    expect(encoding.skipped).toEqual([1, 2, 3].map(index => ({ index, reason: ESkipReason.MISSING_TEXTURE })));
    expect(encoding.skipped).toBe(encoding.skipped);
    expect(encoding.unpainted).toEqual(new Set(["text"]));
  });
});
