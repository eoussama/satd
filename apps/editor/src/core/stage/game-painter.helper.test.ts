import type { ITextDraw } from "@satd/model";

import type { IFakeGl } from "../../test/webgl.ts";
import type { IContentFrame } from "../types/frame.type.ts";
import type { IGamePainter } from "../types/painter.type.ts";

import { EFontSheet } from "@satd/fonts";
import { EHudPart } from "@satd/hud";
import { createDocument, createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveWebgl } from "../../test/context.ts";
import { layOut } from "../../test/layout.ts";
import { createFakeGl } from "../../test/webgl.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { requestTextures, TEXTURES } from "../game/textures.helper.ts";
import { createGamePainter } from "./game-painter.helper.ts";



// The textures the page holds are put there by the test, and nothing is asked of a worker.
vi.mock("../game/textures.helper.ts", () => ({
  TEXTURES: { sheets: new Map(), sprites: new Map(), previews: new Map(), buttons: new Map() },
  requestTextures: vi.fn(),
}));

const SHEET = { width: 4, height: 4, alpha: new Uint8Array(16), pixels: null };
const PICTURE = { width: 2, height: 2, pixels: new Uint8Array(16), hasAlpha: true };
const TEXT = createTextDraw({ id: "t", name: "Title", text: "Hello", position: { x: 100, y: 100 } });
const SPRITE = createTextDraw({ id: "s", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } });
const PREVIEW = createTextDraw({ id: "p", name: "Car", font: EFont.PREVIEW, position: { x: 50, y: 50 }, textSize: { x: 20, y: 20 } });

// The page's textures are read-only to what paints with them, and the test is what puts them there.
const SHEETS = TEXTURES.sheets as Map<string, typeof SHEET>;
const SPRITES = TEXTURES.sprites as Map<string, typeof PICTURE>;
const PREVIEWS = TEXTURES.previews as Map<string, typeof PICTURE>;

let fake: IFakeGl;
let canvas: HTMLCanvasElement;
let onChange: ReturnType<typeof vi.fn<() => void>>;

/**
 * @description
 * Make a frame of the game view on a screen of 640 by 448, looked at from its corner
 *
 * @param textdraws - The TextDraws of its document
 * @param change - What differs from that frame
 * @returns The frame
 */
function frame(textdraws: ReadonlyArray<ITextDraw> = [], change: Partial<IContentFrame> = {}): IContentFrame {
  const base = {
    document: createDocument({ name: "Untitled", textdraws }),
    hidden: new Set<string>(),
    mode: EViewMode.GAME,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: [],
    camera: { x: 0, y: 0, zoom: 1 },
    screen: { width: 640, height: 448 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    ...change,
  };

  return { layout: layOut(textdraws, { screen: base.screen }), ...base };
}

/**
 * @description
 * Create the painter on a canvas that gives the stand-in context
 *
 * @returns The painter
 */
function create(): IGamePainter {
  const painter = createGamePainter(canvas, onChange);

  if (painter === null) {
    throw new Error("The painter was not created");
  }

  return painter;
}

/**
 * @description
 * Count the calls of one function the context was made so far
 *
 * @param name - The function
 * @returns How many times it was called
 */
function count(name: string): number {
  return fake.calls.filter(call => call.name === name).length;
}

describe("the painter of the game view", () => {
  beforeEach(() => {
    fake = createFakeGl();
    giveWebgl(fake.gl);
    canvas = document.createElement("canvas");
    onChange = vi.fn<() => void>();
    SHEETS.set(EFontSheet.FONT1, SHEET);
    SHEETS.set(EFontSheet.FONT2, SHEET);
    SPRITES.set("hud:radardisc", PICTURE);
  });

  afterEach(() => {
    SHEETS.clear();
    SPRITES.clear();
    PREVIEWS.clear();
    vi.mocked(requestTextures).mockClear();
  });

  describe("creating", () => {
    it("should be none in a browser that gives no WebGL2", () => {
      giveWebgl(null);

      expect(createGamePainter(canvas, onChange)).toBeNull();
    });

    it("should be none on a context that is lost before anything is drawn", () => {
      fake.lost = true;

      expect(createGamePainter(canvas, onChange)).toBeNull();
    });

    it("should ask the canvas for a context that is see-through around the game's screen", () => {
      const getContext = vi.spyOn(canvas, "getContext");

      create();

      expect(getContext).toHaveBeenCalledWith("webgl2", expect.objectContaining({ alpha: true, antialias: false }));
    });
  });

  describe("painting", () => {
    it("should paint the game's screen, then show it through the camera, and tell that nothing was left out", () => {
      const painter = create();

      fake.calls.length = 0;

      expect(painter.paint(frame([TEXT, SPRITE]))).toEqual(new Set());
      expect(count("drawArraysInstanced")).toBeGreaterThan(0);
      expect(count("drawArrays")).toBe(1);
      expect(fake.calls.findLastIndex(call => call.name === "drawArraysInstanced")).toBeLessThan(fake.calls.findIndex(call => call.name === "drawArrays"));
    });

    it("should paint the screen once for a display list, and only show it again as the camera moves", () => {
      const painter = create();
      const first = frame([TEXT]);

      painter.paint(first);

      const painted = count("drawArraysInstanced");

      painter.paint({ ...first, camera: { x: 40, y: 10, zoom: 2 } });
      painter.paint({ ...first, camera: { x: 80, y: 10, zoom: 4 } });

      expect(count("drawArraysInstanced")).toBe(painted);
      expect(count("drawArrays")).toBe(3);
    });

    it("should start the screen from black, which hides all of what lies behind it", () => {
      const painter = create();

      fake.calls.length = 0;
      painter.paint(frame([TEXT]));

      expect(fake.calls.find(call => call.name === "clearColor")?.args).toEqual([0, 0, 0, 1]);
    });

    it("should start the screen from the color the project shows behind its TextDraws", () => {
      const painter = create();

      fake.calls.length = 0;
      painter.paint(frame([TEXT], { background: { kind: EBackground.COLOR, color: 0xFF0000FF } }));

      expect(fake.calls.find(call => call.name === "clearColor")?.args).toEqual([1, 0, 0, 1]);
    });

    it("should start the screen with nothing over a checkerboard or a picture, which show through from under the canvas", () => {
      const painter = create();

      fake.calls.length = 0;
      painter.paint(frame([TEXT], { background: { kind: EBackground.CHECKERBOARD, color: 0xFF0000FF } }));

      expect(fake.calls.find(call => call.name === "clearColor")?.args).toEqual([0, 0, 0, 0]);
    });

    it("should start the screen with nothing while something of the HUD of the game shows under it, and not for what SA-MP shows over it", () => {
      const painter = create();
      const first = frame([TEXT]);
      const image = { rect: { x: 0, y: 0, width: 1, height: 1 }, image: document.createElement("canvas") };

      painter.paint(first);

      const painted = count("drawArraysInstanced");

      painter.paint({ ...first, hud: [{ ...image, part: EHudPart.CHAT, isOver: true }] });

      expect(count("drawArraysInstanced")).toBe(painted);

      fake.calls.length = 0;
      painter.paint({ ...first, hud: [{ ...image, part: EHudPart.MAP, isOver: false }] });

      expect(count("drawArraysInstanced")).toBeGreaterThan(0);
      expect(fake.calls.find(call => call.name === "clearColor")?.args).toEqual([0, 0, 0, 0]);
    });

    it("should paint the screen again when it starts from another color, and not for a color that is only kept", () => {
      const painter = create();
      const first = frame([TEXT]);

      painter.paint(first);

      const painted = count("drawArraysInstanced");

      painter.paint({ ...first, background: { kind: EBackground.BLACK, color: 0x112233FF } });

      expect(count("drawArraysInstanced")).toBe(painted);

      painter.paint({ ...first, background: { kind: EBackground.COLOR, color: 0x112233FF } });

      expect(count("drawArraysInstanced")).toBeGreaterThan(painted);
    });

    it("should paint the screen again for another display list", () => {
      const painter = create();

      painter.paint(frame([TEXT]));

      const painted = count("drawArraysInstanced");

      painter.paint(frame([TEXT, SPRITE]));

      expect(count("drawArraysInstanced")).toBeGreaterThan(painted);
    });

    it("should paint the screen again once a texture it reads has arrived, and touch no pixel when none has", () => {
      const painter = create();
      const first = frame([TEXT, SPRITE]);

      SPRITES.clear();
      painter.paint(first);

      const painted = count("drawArraysInstanced");

      painter.paint({ ...first, revision: 1 });

      expect(count("drawArraysInstanced")).toBe(painted);

      SPRITES.set("hud:radardisc", PICTURE);
      painter.paint({ ...first, revision: 2 });

      expect(count("drawArraysInstanced")).toBeGreaterThan(painted);
    });

    it("should keep the screen at the resolution of the target screen, and paint it again when that changes", () => {
      const painter = create();
      const textdraws = [TEXT];

      painter.paint(frame(textdraws));

      const painted = count("drawArraysInstanced");
      const sized = count("texImage2D");

      painter.paint(frame(textdraws, { screen: { width: 1280, height: 720 } }));

      expect(count("drawArraysInstanced")).toBeGreaterThan(painted);
      expect(count("texImage2D")).toBeGreaterThan(sized);
    });

    it("should paint nothing, and say so, when the screen is larger than the graphics card holds", () => {
      fake.size = 512;

      expect(create().paint(frame([TEXT]))).toBeNull();
    });
  });

  describe("textures", () => {
    it("should ask the game for what the display list reads", () => {
      create().paint(frame([TEXT, SPRITE]));

      expect(requestTextures).toHaveBeenCalledOnce();
      expect(vi.mocked(requestTextures).mock.calls[0]?.[0]).toMatchObject({ sheets: [EFontSheet.FONT1], sprites: [{ library: "hud", texture: "radardisc" }] });
    });

    it("should hand a texture to the graphics card the first time a display list needs it, and not again", () => {
      const painter = create();
      const first = frame([TEXT]);

      painter.paint(first);

      const uploaded = count("texImage2D");

      painter.paint({ ...first, revision: 1 });

      expect(count("texImage2D")).toBe(uploaded);

      painter.paint(frame([TEXT, SPRITE], { revision: 1 }));

      expect(count("texImage2D")).toBe(uploaded + 1);
    });

    it("should tell which TextDraws were left out for want of a texture: a sprite and a model preview the page does not hold", () => {
      SPRITES.clear();

      expect(create().paint(frame([TEXT, SPRITE, PREVIEW]))).toEqual(new Set(["s", "p"]));
    });

    it("should never have a command made for each glyph of the screen, not even to tell what was left out", () => {
      const painter = create();
      const first = frame([TEXT, SPRITE, PREVIEW]);
      const commands = vi.spyOn(first.layout.list, "commands", "get");

      SHEETS.clear();

      expect(painter.paint(first)).toEqual(new Set(["t", "p"]));
      expect(commands).not.toHaveBeenCalled();
    });

    it("should tell that a text was left out while its font sheet has not arrived", () => {
      SHEETS.clear();

      expect(create().paint(frame([TEXT]))).toEqual(new Set(["t"]));
    });

    it("should paint a texture that arrived, and no longer tell that its TextDraw was left out", () => {
      const painter = create();

      SPRITES.clear();

      expect(painter.paint(frame([SPRITE]))).toEqual(new Set(["s"]));

      SPRITES.set("hud:radardisc", PICTURE);

      expect(painter.paint(frame([SPRITE], { revision: 1 }))).toEqual(new Set());
    });

    it("should hand the graphics card the picture the page holds now, when the game's files changed", () => {
      const painter = create();

      painter.paint(frame([SPRITE]));

      // A picture as large as the one it takes the place of is written over it, and any other is made anew.
      const uploaded = count("texImage2D") + count("texSubImage2D");

      SPRITES.set("hud:radardisc", { ...PICTURE });
      painter.paint(frame([SPRITE], { revision: 1 }));

      expect(count("texImage2D") + count("texSubImage2D")).toBe(uploaded + 1);
    });

    it("should paint a model preview once its picture is there, and each picture that follows", () => {
      const painter = create();

      expect(painter.paint(frame([PREVIEW]))).toEqual(new Set(["p"]));

      const uploaded = count("texImage2D") + count("texSubImage2D");

      PREVIEWS.set("p", PICTURE);
      expect(painter.paint(frame([PREVIEW], { revision: 1 }))).toEqual(new Set());

      PREVIEWS.set("p", { ...PICTURE });
      expect(painter.paint(frame([PREVIEW], { revision: 2 }))).toEqual(new Set());
      expect(count("texImage2D") + count("texSubImage2D")).toBe(uploaded + 2);
    });

    it("should take the picture of a model preview off the graphics card once its TextDraw is gone, though the page may hold it", () => {
      const painter = create();

      PREVIEWS.set("p", PICTURE);
      painter.paint(frame([PREVIEW]));
      painter.paint(frame([TEXT]));

      expect(count("deleteTexture")).toBe(1);
      expect(painter.paint(frame([PREVIEW]))).toEqual(new Set());
    });

    it("should take a texture off the graphics card once the page no longer holds it", () => {
      const painter = create();

      painter.paint(frame([SPRITE]));
      SPRITES.clear();

      expect(painter.paint(frame([SPRITE], { revision: 1 }))).toEqual(new Set(["s"]));
      expect(count("deleteTexture")).toBe(1);
    });
  });

  describe("a lost context", () => {
    it("should keep the browser from giving the context up for good, and have the stage draw anew", () => {
      create();

      const event = new Event("webglcontextlost", { cancelable: true });

      canvas.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(onChange).toHaveBeenCalledOnce();
    });

    it("should paint nothing while the context is lost", () => {
      const painter = create();

      fake.lost = true;
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));

      expect(painter.paint(frame([TEXT]))).toBeNull();
    });

    it("should make the screen and the textures again once the browser brings the context back, and paint", () => {
      const painter = create();
      const first = frame([TEXT, SPRITE]);

      painter.paint(first);
      fake.lost = true;
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
      fake.lost = false;
      fake.calls.length = 0;
      canvas.dispatchEvent(new Event("webglcontextrestored"));

      expect(onChange).toHaveBeenCalledTimes(2);
      expect(painter.paint(first)).toEqual(new Set());
      expect(count("texImage2D")).toBeGreaterThanOrEqual(3);
      expect(count("drawArraysInstanced")).toBeGreaterThan(0);
    });

    it("should go on painting nothing when the context is said to be back and is not", () => {
      const painter = create();

      fake.lost = true;
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
      canvas.dispatchEvent(new Event("webglcontextrestored"));

      expect(painter.paint(frame([TEXT]))).toBeNull();
    });
  });

  describe("disposing", () => {
    it("should stop listening to the canvas", () => {
      create().dispose();
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));

      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
