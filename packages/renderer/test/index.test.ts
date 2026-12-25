import type {
  IBatch,
  IBlock,
  IBlockStore,
  ICardState,
  ICheckerboard,
  IEncoding,
  IFrame,
  IFrameWriter,
  ILayer,
  ILimits,
  IPainting,
  IPaintingChange,
  IPixelGrid,
  IPlacement,
  IRenderer,
  IResources,
  IScreen,
  IScreenTarget,
  ITexture,
  ITextureTable,
  IView,
  IViewUniforms,
  IWrittenRun,
  TPaintAttribute,
  TRendererErrorCode,
  TRunMode,
  TSampling,
  TSource,
} from "../src/index.ts";
import type { IScene } from "./builders/scene.builder.ts";

import { invariant, isDefined, isObject } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, ECommandKind } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { createSurface, ESkipReason, paintDisplayList, toSpriteKey } from "@satd/raster";
import { describe, expect, it } from "vitest";

import * as renderer from "../src/index.ts";
import { sceneOf } from "./builders/scene.builder.ts";
import { holdTextures } from "./builders/texture.builder.ts";
import { callsOf, createContextDouble } from "./doubles/context.double.ts";
import { paintFrame } from "./doubles/shader.double.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws.
 * The bytes of a typed array cannot be frozen, and are left as they are.
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (ArrayBuffer.isView(value) || value instanceof Map) {
    return value;
  }

  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * A screen of TextDraws as a script makes them: a box with no text, a line of text over it, a sprite and a model preview
 */
const TEXTDRAWS = [
  createTextDraw({ id: "panel", name: "gPanel", text: "_", position: { x: 20, y: 20 }, letterSize: { x: 0.5, y: 4 }, textSize: { x: 300, y: 0 }, useBox: true, boxColor: 0x000000FF }),
  createTextDraw({ id: "title", name: "gTitle", text: "Hello", position: { x: 30, y: 24 }, color: 0xFF0000FF, shadow: 0 }),
  createTextDraw({ id: "icon", name: "gIcon", text: "hud:radar_impound", font: EFont.SPRITE, position: { x: 320, y: 20 }, textSize: { x: 16, y: 16 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "car", name: "gCar", font: EFont.PREVIEW, position: { x: 400, y: 20 }, textSize: { x: 32, y: 32 }, color: 0xFFFFFFFF }),
];

/**
 * @description
 * Make the scene of that screen at 640 by 448, with a sheet, the texture of its sprite and the render of its preview
 *
 * @returns The scene
 */
function makeScene(): IScene {
  const list = buildDisplayList(TEXTDRAWS, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
  const [sprite] = list.commands.filter(command => command.kind === ECommandKind.SPRITE);

  invariant(isDefined(sprite), "the screen has a sprite");

  return sceneOf(640, 448, list, {
    sheets: new Map([[EFontSheet.FONT1, { width: 4, height: 4, alpha: new Uint8Array(16).fill(255), pixels: null }]]),
    sprites: new Map([[toSpriteKey(sprite.name), { width: 1, height: 1, pixels: Uint8Array.from([0, 255, 0, 255]), hasAlpha: true }]]),
    previews: new Map([["car", { width: 1, height: 1, pixels: Uint8Array.from([0, 0, 255, 255]) }]]),
  });
}

describe("the renderer", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(renderer).sort()).toEqual([
      "ACROSS_OFFSET",
      "AREA_COUNT",
      "AREA_SLACK",
      "BELOW_ONE",
      "BLOCK_GROWTH",
      "BLOCK_QUADS",
      "BLOCK_SPARE",
      "COARSE_BITS",
      "CORNERS",
      "DOWN_OFFSET",
      "DRAW_GAP",
      "EPaintAttribute",
      "ERendererErrorCode",
      "ERunMode",
      "ESampling",
      "ESource",
      "FRAME_CAPACITY",
      "FRAME_GROWTH",
      "MODE_OFFSET",
      "PAINT_FRAGMENT_SHADER",
      "PAINT_VERTEX_SHADER",
      "QUAD_BYTES",
      "QUAD_FLOATS",
      "RendererError",
      "SAMPLER_NAMES",
      "SLANT_OFFSET",
      "SPAN_OFFSET",
      "TEXTURE_UNITS",
      "TINT_OFFSET",
      "VIEW_CORNER_ATTRIBUTE",
      "VIEW_FRAGMENT_SHADER",
      "VIEW_VERTEX_SHADER",
      "WHOLE_RUNS",
      "WHOLE_TOLERANCE",
      "addArea",
      "assignGroups",
      "checkScreenSize",
      "checkTexture",
      "closeBatch",
      "createFrame",
      "createPainting",
      "createProgram",
      "createRenderer",
      "createResources",
      "createScreen",
      "createTarget",
      "cutByWeight",
      "deleteResources",
      "deleteTarget",
      "describePainting",
      "disposeRenderer",
      "disposeScreen",
      "drawBlocks",
      "drawView",
      "dropBlock",
      "dropButton",
      "dropPreview",
      "dropSheet",
      "dropSprite",
      "encodeDisplayList",
      "findNearestTexel",
      "findTexture",
      "followRuns",
      "getRunMode",
      "getSpanEnd",
      "getSpanStart",
      "growCapacity",
      "listDraws",
      "matchItems",
      "openBatch",
      "openWriter",
      "paintScreen",
      "pickIncreasing",
      "placeLayer",
      "prepareTexture",
      "readScreen",
      "reserveQuads",
      "resizeScreen",
      "restoreRenderer",
      "sendBlock",
      "takeResources",
      "takeUnit",
      "toCanvasColor",
      "toCoarse",
      "toLimits",
      "toPixel",
      "toSkips",
      "toWholeScale",
      "updatePainting",
      "uploadButton",
      "uploadPreview",
      "uploadSheet",
      "uploadSprite",
      "writeAxis",
      "writePlace",
      "writeRun",
      "writeSlant",
    ]);
  });

  it("should export its types", () => {
    expectType<IBatch>();
    expectType<IBlock>();
    expectType<IBlockStore>();
    expectType<ICardState>();
    expectType<ICheckerboard>();
    expectType<IEncoding>();
    expectType<IFrame>();
    expectType<IFrameWriter>();
    expectType<ILayer>();
    expectType<ILimits>();
    expectType<IPainting>();
    expectType<IPaintingChange>();
    expectType<IPixelGrid>();
    expectType<IPlacement>();
    expectType<IRenderer>();
    expectType<IResources>();
    expectType<IScreen>();
    expectType<IScreenTarget>();
    expectType<ITexture>();
    expectType<ITextureTable>();
    expectType<IView>();
    expectType<IViewUniforms>();
    expectType<IWrittenRun>();
    expectType<TPaintAttribute>();
    expectType<TRendererErrorCode>();
    expectType<TRunMode>();
    expectType<TSampling>();
    expectType<TSource>();
  });

  it("should take a screen from its textures to the canvas: upload, paint, show, read back, dispose", () => {
    const double = createContextDouble();
    const scene = makeScene();
    const [error, made] = renderer.createRenderer(double.gl);

    invariant(isDefined(made), `the renderer is created: ${error?.message}`);

    scene.textures.sheets.forEach((sheet, name) => expect(renderer.uploadSheet(made, name, sheet)).toBeNull());
    scene.textures.sprites.forEach((picture, key) => expect(renderer.uploadSprite(made, key, picture)).toBeNull());
    scene.textures.previews.forEach((picture, textdrawId) => expect(renderer.uploadPreview(made, textdrawId, picture)).toBeNull());

    const [, screen] = renderer.createScreen(made, scene.width, scene.height);

    invariant(isDefined(screen), "the screen is created");

    const [, encoding] = renderer.paintScreen(made, screen, scene.list);
    const view: IView = { camera: { x: 0, y: 0, zoom: 1 }, viewport: { width: 300, height: 150 }, background: 0x101418FF, layers: [{ screen, rect: { x: 0, y: 0, width: 640, height: 448 } }], checkerboard: null, grid: null };

    // The box, five glyphs, the sprite and the preview, which read from three textures: one draw call.
    expect(encoding).toEqual({ quads: 8, batches: 1, skipped: [], unpainted: new Set() });
    expect(renderer.drawView(made, view)).toBeNull();
    expect(renderer.readScreen(made, screen)[1]?.pixels).toHaveLength(640 * 448 * 4);
    expect(callsOf(double, "drawArraysInstanced")).toHaveLength(1);
    expect(callsOf(double, "drawArrays")).toHaveLength(1);

    renderer.disposeRenderer(made);

    expect(double.live.size).toBe(0);
  });

  it("should write the display list the layout builds for a screen into quads that paint what the software paint paints", () => {
    const scene = makeScene();
    const [, surface] = createSurface(scene.width, scene.height);

    invariant(isDefined(surface), "the surface is created");

    const [, painting] = paintDisplayList(surface, scene.list, scene.textures);
    const held = holdTextures(scene.textures);
    const frame = renderer.createFrame();
    const encoding = renderer.encodeDisplayList(frame, scene.list, held.table, scene.width, scene.height);

    const painted = paintFrame(frame, encoding.batches, surface, held.sources).pixels;

    expect(painted.some(value => value !== 0)).toBe(true);
    expect(painted.every((value, offset) => value === painting?.surface.pixels.at(offset))).toBe(true);
  });

  it("should report what it holds no texture for, and paint the rest", () => {
    const double = createContextDouble();
    const scene = makeScene();
    const [, made] = renderer.createRenderer(double.gl);

    invariant(isDefined(made), "the renderer is created");

    const [, screen] = renderer.createScreen(made, scene.width, scene.height);

    invariant(isDefined(screen), "the screen is created");

    const [, encoding] = renderer.paintScreen(made, screen, scene.list);

    // The sprite and the preview are painted in their turn, and the text when the game empties its font buffer.
    expect(encoding?.quads).toBe(1);
    expect(encoding?.skipped.map(skip => scene.list.commands.at(skip.index)?.kind)).toEqual([ECommandKind.SPRITE, ECommandKind.PREVIEW, ...Array.from<number>({ length: 5 }).fill(ECommandKind.GLYPH)]);
    expect(encoding?.skipped.every(skip => skip.reason === ESkipReason.MISSING_TEXTURE)).toBe(true);
  });

  it("should change nothing of what it is given", () => {
    const double = createContextDouble();
    const scene = freeze(makeScene());
    const [, made] = renderer.createRenderer(double.gl);

    invariant(isDefined(made), "the renderer is created");

    scene.textures.sheets.forEach((sheet, name) => renderer.uploadSheet(made, name, sheet));

    const [, screen] = renderer.createScreen(made, scene.width, scene.height);

    invariant(isDefined(screen), "the screen is created");

    // The screen itself is the renderer's to change, and is left out of what is frozen.
    const rect = freeze({ x: 0, y: 0, width: 640, height: 448 });
    const view = Object.freeze<IView>({ camera: freeze({ x: 0, y: 0, zoom: 2 }), viewport: freeze({ width: 300, height: 150 }), background: 0x101418FF, layers: Object.freeze([Object.freeze({ screen, rect })]), checkerboard: freeze({ light: 0xFFFFFFFF, dark: 0xCCCCCCFF, size: 8 }), grid: freeze({ color: 0xFFFFFF40, from: 8 }) });

    expect(renderer.paintScreen(made, screen, scene.list, scene.clear, freeze({ ...scene.state }))[0]).toBeNull();
    expect(renderer.drawView(made, view)).toBeNull();
    expect([...scene.textures.sheets.get(EFontSheet.FONT1)?.alpha ?? []]).toEqual(Array.from<number>({ length: 16 }).fill(255));
  });
});
