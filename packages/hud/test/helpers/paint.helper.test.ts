import type { TNullable } from "@eoussama/core";

import type { IHudPicture } from "../../src/index.ts";

import { describe, expect, it } from "vitest";
import { EHudClient, EHudPart, HUD_FONT_DATA, layoutMap, layoutWeapon, paintHudPart, PLAIN_GROUND_COLOR } from "../../src/index.ts";
import { toPainted } from "../builders/edges.builder.ts";
import { createInit } from "../builders/init.builder.ts";
import { createFlatPicture, createTextures } from "../builders/textures.builder.ts";



/**
 * @description
 * Read a pixel of the screen out of a picture of a part
 *
 * @param picture - The picture
 * @param x - The column of the screen
 * @param y - The row of the screen
 * @returns Its red, green, blue and alpha, or null when the picture does not reach there
 */
function readPixel(picture: TNullable<IHudPicture>, x: number, y: number): TNullable<Array<number>> {
  if (picture === null) {
    return null;
  }

  const { left, top, surface } = picture;
  const [column, row] = [x - left, y - top];

  return column < 0 || row < 0 || column >= surface.width || row >= surface.height ? null : Array.from(surface.pixels.slice((row * surface.width + column) * 4, (row * surface.width + column) * 4 + 4));
}

describe("the picture of a part of the HUD", () => {
  it("should be as large as the part, and start where the part does", () => {
    const picture = paintHudPart(EHudPart.HEALTH, createInit({ armour: 0 }), HUD_FONT_DATA, createTextures());

    expect(picture).toMatchObject({ part: EHudPart.HEALTH, left: 1639, top: 161, surface: { width: 185, height: 21 } });
    expect(readPixel(picture, 1639, 161)).toEqual([0, 0, 0, 255]);
    expect(readPixel(picture, 1700, 171)).toEqual([180, 25, 29, 255]);
  });

  it("should be the same pixels wherever on the screen it lies, since it is moved by whole ones", () => {
    const init = createInit();
    const { icon } = layoutWeapon(init.screen, init.player.weapon);
    const picture = paintHudPart(EHudPart.WEAPON, createInit({ weapon: { icon: "hud:fist", ammunition: null } }), HUD_FONT_DATA, createTextures({ "hud:fist": createFlatPicture([255, 255, 255, 255]) }));
    const [left, top, right, bottom] = toPainted(icon);

    expect(picture).toMatchObject({ left, top, surface: { width: right - left + 1, height: bottom - top + 1 } });
    expect(readPixel(picture, right, bottom)).toEqual([255, 255, 255, 255]);
  });

  it("should leave out what has no texture, and paint the rest", () => {
    const picture = paintHudPart(EHudPart.WEAPON, createInit(), HUD_FONT_DATA, createTextures());

    expect(picture?.surface.pixels.some(value => value !== 0)).toBe(true);
    expect(readPixel(picture, 1492, 49)).toEqual([0, 0, 0, 0]);
  });

  it("should not be there for a part that shows nothing, and for one that lies off the screen", () => {
    expect(paintHudPart(EHudPart.STARS, createInit({ stars: 0 }), HUD_FONT_DATA, createTextures())).toBeNull();
    expect(paintHudPart(EHudPart.CHAT, createInit(), HUD_FONT_DATA, createTextures())).toBeNull();
  });
});

describe("the picture of the map", () => {
  const init = createInit();
  const { center, rectangle } = layoutMap(init.screen, init.client);
  const middle = [Math.round(center.x), Math.round(center.y)] as const;

  it("should have a plain ground cut to its edge as long as the tiles are not there", () => {
    const picture = paintHudPart(EHudPart.MAP, init, HUD_FONT_DATA, createTextures({ radar118: createFlatPicture([1, 2, 3, 255]) }));

    expect(readPixel(picture, ...middle)).toEqual([PLAIN_GROUND_COLOR >>> 24, (PLAIN_GROUND_COLOR >>> 16) & 0xFF, (PLAIN_GROUND_COLOR >>> 8) & 0xFF, 255]);
    expect(readPixel(picture, Math.ceil(rectangle.left) + 1, Math.ceil(rectangle.top) + 1)).toEqual([0, 0, 0, 0]);
  });

  it("should have the tiles of the game under it once all of them are there", () => {
    const picture = paintHudPart(EHudPart.MAP, init, HUD_FONT_DATA, createTextures({
      "radar118:radar118": createFlatPicture([10, 20, 30, 255]),
      "radar119:radar119": createFlatPicture([40, 50, 60, 255]),
    }));

    expect(readPixel(picture, middle[0] - 20, middle[1])).toEqual([10, 20, 30, 255]);
    expect(readPixel(picture, middle[0] + 20, middle[1])).toEqual([40, 50, 60, 255]);
  });

  it("should have the ring over the ground, in black whatever color its texture has", () => {
    const picture = paintHudPart(EHudPart.MAP, init, HUD_FONT_DATA, createTextures({ "hud:radardisc": createFlatPicture([255, 255, 255, 255]) }));

    expect(readPixel(picture, ...middle)).toEqual([0, 0, 0, 255]);
  });

  it("should be stretched where the client does that", () => {
    const widths = [EHudClient.CURRENT, EHudClient.STRETCHED].map(client => paintHudPart(EHudPart.MAP, { ...init, client }, HUD_FONT_DATA, createTextures())?.surface.width);

    expect(widths).toEqual([249, 306]);
  });
});
