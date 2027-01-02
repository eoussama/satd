import type { IShotBackdrop, IShotRequest } from "../types/shot.type.ts";

import { findGameFolder, loadTextures } from "@satd/game";
import { EHudPart } from "@satd/hud";
import { buildDisplayList } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { cutPicture } from "@satd/picture";
import { createSurface, ESkipReason, paintDisplayList, toPlainPixels } from "@satd/raster";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { buildGameFiles } from "../../test/game.ts";
import { inflate, readPng } from "../../test/png.ts";
import { EBackground } from "../enums/background.enum.ts";
import { paintShot } from "./paint.helper.ts";



const SCREEN = { width: 96, height: 64 };
const WHOLE = { x: 0, y: 0, ...SCREEN };
const BLACK: IShotBackdrop = { kind: EBackground.BLACK, color: 0x000000FF, squares: [0x101112FF, 0x202122FF], image: null, isCover: false };

const LIST = buildDisplayList([
  createTextDraw({ id: "box", name: "box", text: "_", useBox: true, boxColor: 0x20306080, position: { x: 100, y: 100 }, textSize: { x: 500, y: 0 }, letterSize: { x: 0, y: 20 } }),
  createTextDraw({ id: "text", name: "text", text: "Hi", position: { x: 120, y: 120 }, letterSize: { x: 3, y: 12 }, color: 0xFFFFFFC0 }),
  createTextDraw({ id: "sprite", name: "sprite", text: "LD_TEST:glow", font: EFont.SPRITE, position: { x: 400, y: 200 }, textSize: { x: 200, y: 200 }, color: 0xFFFFFFFF }),
], TEST_FONT_DATA, SCREEN);

let textures: Awaited<ReturnType<typeof loadTextures>>["textures"];

/**
 * @description
 * Ask for a picture of the screen of the tests
 *
 * @param init - What differs from the whole screen over black
 * @returns What it is painted from
 */
function request(init: Partial<IShotRequest> = {}): IShotRequest {
  return {
    list: LIST,
    screen: SCREEN,
    crop: WHOLE,
    textures: { sheets: [...textures.sheets], sprites: [...textures.sprites], buttons: [...textures.buttons] },
    previews: [],
    backdrop: BLACK,
    under: [],
    over: [],
    ...init,
  };
}

/**
 * @description
 * Paint the screen of the tests with the raster package itself, over a color
 *
 * @param color - The color the screen starts from
 * @returns The pixels
 */
function expected(color: number): Uint8Array {
  const [, surface] = createSurface(SCREEN.width, SCREEN.height, color);
  const [, painting] = paintDisplayList(surface!, LIST, textures);
  const [, pixels] = toPlainPixels(painting!.surface);

  return pixels!;
}

/**
 * @description
 * Give the test environment a canvas that is black once it is filled and white once a picture is drawn on it, for the length of a test
 *
 * @param give - What the browser makes of a pixel that is read back, which is nothing unless given
 * @returns What is drawn on it, as it is
 */
function giveCanvas(give: (color: Uint8ClampedArray) => Uint8ClampedArray = color => color): ReadonlyArray<ReadonlyArray<unknown>> {
  const drawn: Array<ReadonlyArray<unknown>> = [];

  vi.stubGlobal("OffscreenCanvas", class {
    public getContext(): object {
      return {
        fillRect: (...args: ReadonlyArray<unknown>) => drawn.push(["fill", ...args]),
        drawImage: (_: unknown, ...args: ReadonlyArray<unknown>) => drawn.push(["image", ...args]),
        getImageData: (_x: number, _y: number, width: number, height: number) => {
          const color = give(drawn.at(-1)?.[0] === "fill" ? Uint8ClampedArray.of(0, 0, 0, 255) : Uint8ClampedArray.of(255, 255, 255, 255));

          return { data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, index) => color[index % 4]!) };
        },
      };
    }
  });

  return drawn;
}

describe("the painting of a picture of the game's screen", () => {
  beforeAll(async () => {
    const files = [...buildGameFiles()].map(([path, bytes]) => ({ path: `GTA/${path}`, size: bytes.length, read: async (offset = 0, length = bytes.length - offset) => bytes.subarray(offset, offset + length) }));

    ({ textures } = await loadTextures(findGameFolder(files), LIST));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should give the pixels of the raster package, over the color the project shows", async () => {
    const { png, skipped } = await paintShot(request());

    expect((await readPng(png, inflate)).pixels).toEqual(expected(0x000000FF));
    expect(skipped).toEqual([]);

    const colored = await paintShot(request({ backdrop: { ...BLACK, kind: EBackground.COLOR, color: 0x2A3550FF } }));

    expect((await readPng(colored.png, inflate)).pixels).toEqual(expected(0x2A3550FF));
  });

  it("should be see-through where nothing is painted when nothing lies behind the TextDraws, and as see-through as they are elsewhere", async () => {
    const { pixels } = await readPng((await paintShot(request({ backdrop: null }))).png, inflate);

    expect(pixels).toEqual(expected(0));
    expect([...pixels.slice(0, 4)]).toEqual([0, 0, 0, 0]);

    // In the box, away from the text and the sprite.
    const at = (20 * SCREEN.width + 70) * 4;

    expect([...pixels.slice(at, at + 4)]).toEqual([0x20, 0x30, 0x60, 0x80]);
  });

  it("should paint over the squares of the checkerboard, counted from the corner", async () => {
    const { pixels } = await readPng((await paintShot(request({ backdrop: { ...BLACK, kind: EBackground.CHECKERBOARD } }))).png, inflate);
    const at = (x: number, y: number): Array<number> => [...pixels.slice((y * SCREEN.width + x) * 4, (y * SCREEN.width + x) * 4 + 4)];

    expect([at(0, 0), at(7, 7), at(8, 0), at(0, 8), at(8, 8)]).toEqual([[16, 17, 18, 255], [16, 17, 18, 255], [32, 33, 34, 255], [32, 33, 34, 255], [16, 17, 18, 255]]);
  });

  it("should stretch a picture over the screen, with black behind what of it is see-through, and paint on it", async () => {
    const drawn = giveCanvas();
    const { pixels } = await readPng((await paintShot(request({ backdrop: { ...BLACK, kind: EBackground.PICTURE, image: {} as ImageBitmap } }))).png, inflate);

    expect(drawn).toEqual([["fill", 0, 0, 96, 64], ["image", 0, 0, 96, 64]]);
    expect(pixels).toEqual(expected(0xFFFFFFFF));
  });

  it("should have the screen covered by the middle of a picture of San Andreas", async () => {
    const drawImage = vi.fn();
    const image = { width: 1920, height: 1080 } as ImageBitmap;

    vi.stubGlobal("OffscreenCanvas", class {
      public getContext(): object {
        return { fillRect: () => {}, drawImage, getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4).map((_, index) => index % 4 === 3 ? 255 : 0) }) };
      }
    });

    await paintShot(request({ backdrop: { ...BLACK, kind: EBackground.PICTURE, image, isCover: true } }));

    expect(drawImage.mock.calls).toEqual([[image, 150, 0, 1620, 1080, 0, 0, 96, 64]]);
  });

  it("should not be painted over a picture the browser does not give back, but say why", async () => {
    giveCanvas(() => Uint8ClampedArray.of(219, 120, 60, 255));

    await expect(paintShot(request({ backdrop: { ...BLACK, kind: EBackground.PICTURE, image: {} as ImageBitmap } }))).rejects.toThrow("This browser is set to keep sites from reading pictures");

    // What nobody sees of it is let pass.
    giveCanvas(color => color.map(value => Math.abs(value - 1)));

    await expect(paintShot(request({ backdrop: { ...BLACK, kind: EBackground.PICTURE, image: {} as ImageBitmap } }))).resolves.toBeDefined();
  });

  it("should be over black for a picture this browser does not have", async () => {
    const { pixels } = await readPng((await paintShot(request({ backdrop: { ...BLACK, kind: EBackground.PICTURE } }))).png, inflate);

    expect(pixels).toEqual(expected(0x000000FF));
  });

  it("should be of a part of the screen alone when it is asked to", async () => {
    const crop = { x: 60, y: 28, width: 30, height: 11 };
    const picture = await readPng((await paintShot(request({ crop }))).png, inflate);

    expect([picture.width, picture.height]).toEqual([30, 11]);
    expect(picture.pixels).toEqual(cutPicture({ ...SCREEN, pixels: Uint8Array.from(expected(0x000000FF)) }, crop).pixels);
    expect([...picture.pixels.slice(0, 4)]).toEqual([...expected(0x000000FF).slice((28 * 96 + 60) * 4, (28 * 96 + 60) * 4 + 4)]);
  });

  it("should paint a model preview from the picture that comes with it, and leave out one that has none", async () => {
    const list = buildDisplayList([
      createTextDraw({ id: "car", name: "car", font: EFont.PREVIEW, position: { x: 0, y: 0 }, textSize: { x: 640, y: 448 }, color: 0xFFFFFFFF }),
      createTextDraw({ id: "bike", name: "bike", font: EFont.PREVIEW, position: { x: 0, y: 0 }, textSize: { x: 640, y: 448 } }),
    ], TEST_FONT_DATA, SCREEN);
    const picture = { width: 1, height: 1, pixels: new Uint8Array([200, 100, 50, 255]) };
    const { png, skipped } = await paintShot(request({ list, previews: [["car", picture]] }));
    const { pixels } = await readPng(png, inflate);
    const at = (32 * SCREEN.width + 48) * 4;

    expect([...pixels.slice(at, at + 4)]).toEqual([200, 100, 50, 255]);
    expect(skipped).toEqual([{ index: 1, reason: ESkipReason.MISSING_TEXTURE }]);
  });

  it("should tell what it left out for want of a texture", async () => {
    const { skipped } = await paintShot(request({ textures: { sheets: [], sprites: [...textures.sprites], buttons: [] } }));

    expect(skipped.length).toBeGreaterThan(0);
    expect(new Set(skipped.map(skip => skip.reason))).toEqual(new Set([ESkipReason.MISSING_TEXTURE]));
  });

  it("should say why a screen of no size cannot be painted", async () => {
    await expect(paintShot(request({ screen: { width: 0, height: 0 } }))).rejects.toThrow("0 by 0");
  });

  it("should have what the game shows under the TextDraws, and what SA-MP shows over them", async () => {
    const [, green] = createSurface(20, 10, 0x00FF00FF);
    const [, red] = createSurface(20, 10, 0xFF0000FF);
    const under = { part: EHudPart.HEALTH, left: 45, top: 28, surface: green! };
    const over = { part: EHudPart.CHAT, left: 52, top: 28, surface: red! };
    const read = async (init: Partial<IShotRequest>): Promise<(x: number, y: number) => Array<number>> => {
      const { pixels } = await readPng((await paintShot(request(init))).png, inflate);

      return (x, y) => Array.from(pixels.slice((y * SCREEN.width + x) * 4, (y * SCREEN.width + x) * 4 + 3));
    };
    const [plain, both] = [await read({}), await read({ under: [under], over: [over] })];

    // The box of the list lies over the green, half see-through, and the red lies over the box.
    expect(both(55, 33)).toEqual([255, 0, 0]);
    expect(both(49, 33)[1]).toBeGreaterThan(plain(49, 33)[1]! + 60);
    expect(both(49, 33)[1]).toBeLessThan(255);
    expect(both(30, 20)).toEqual(plain(30, 20));
  });
});
