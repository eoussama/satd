import type { IScene } from "../types/scene.type.ts";

import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_SCENES } from "../../test/scenes.ts";
import { SCENES } from "../consts/scene.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getCover } from "./cover.helper.ts";
import { findScene, getSceneThumbnail, getShownScene, readScene, withPicture } from "./scene.helper.ts";



/**
 * @description
 * The picture of the desert
 */
const [DESERT] = TEST_SCENES as readonly [IScene];

describe("the pictures of San Andreas", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should each have a name of its own that is found again, and none for any other name", () => {
    expect(new Set(SCENES.map(scene => scene.name)).size).toBe(SCENES.length);
    expect(SCENES.every(scene => findScene(scene.name) === scene)).toBe(true);
    expect(findScene("liberty-city")).toBeNull();
  });

  it("should show while the background is a picture, and not while it only keeps one", () => {
    expect(getShownScene({ kind: EBackground.PICTURE, color: 0, scene: "desert" })).toBe("desert");
    expect(getShownScene({ kind: EBackground.PICTURE, color: 0 })).toBeNull();
    expect(getShownScene({ kind: EBackground.BLACK, color: 0, scene: "desert" })).toBeNull();
  });

  it("should be put behind a screen by its name, and leave no name behind once a picture of the user's own takes its place", () => {
    const desert = withPicture({ kind: EBackground.COLOR, color: 0x112233FF }, "desert");

    expect(desert).toStrictEqual({ kind: EBackground.PICTURE, color: 0x112233FF, scene: "desert" });
    expect(withPicture(desert, null)).toStrictEqual({ kind: EBackground.PICTURE, color: 0x112233FF });
  });

  it("should be fetched beside the page, and cover the screen", async () => {
    const image = { width: 2560, height: 1264 };
    const fetch = vi.fn(async (_url: string) => ({ ok: true, blob: async () => new Blob(["picture"]) }));

    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("createImageBitmap", async () => image);

    expect(await readScene(DESERT)).toEqual([null, { name: "Desert", width: 2560, height: 1264, image, isCover: true }]);
    expect(fetch.mock.calls).toEqual([["./backgrounds/desert.webp"]]);
    expect(getSceneThumbnail(DESERT)).toBe("./backgrounds/small/desert.webp");
  });

  it("should tell why one could not be had", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 404 }));

    expect((await readScene(DESERT))[0]?.message).toBe("The server answered 404.");

    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });

    expect((await readScene(DESERT))[0]?.message).toBe("Failed to fetch");
  });
});

describe("the part of a picture that covers a screen", () => {
  it("should be all of it on a screen of its shape", () => {
    expect(getCover({ width: 1920, height: 1080 }, { width: 1280, height: 720 })).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
  });

  it("should be cut at the sides on a taller one, and above and below on a wider one, with its middle kept", () => {
    expect(getCover({ width: 1920, height: 1080 }, { width: 1024, height: 768 })).toEqual({ x: 240, y: 0, width: 1440, height: 1080 });
    expect(getCover({ width: 1920, height: 1080 }, { width: 2560, height: 1080 })).toEqual({ x: 0, y: 135, width: 1920, height: 810 });
  });

  it("should leave no row empty for a picture that is a few rows short", () => {
    const { x, y, width, height } = getCover({ width: 1920, height: 1069 }, { width: 1920, height: 1080 });

    expect(height).toBe(1069);
    expect(y).toBe(0);
    expect(width).toBeCloseTo(1900.4, 1);
    expect(x).toBeCloseTo(9.8, 1);
  });
});
