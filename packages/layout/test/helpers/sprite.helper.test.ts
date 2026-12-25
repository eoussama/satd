import type { IScreen } from "../../src/types/screen.type.ts";

import { splitSpriteText } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";
import { getPixelsPerUnit, toTextPosition } from "../../src/helpers/screen.helper.ts";
import { parseSpriteName, toSpriteRectangle } from "../../src/helpers/sprite.helper.ts";



/**
 * @description
 * A screen the size of the canvas, where a unit is a pixel
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

describe("parseSpriteName", () => {
  it("should part the library from the texture at the colon", () => {
    expect(parseSpriteName("LD_SPAC:white")).toEqual({ library: "LD_SPAC", texture: "white", dictionary: "LD_SPAC", source: ESpriteSource.FILE });
    expect(parseSpriteName("ld_beat:chit")).toEqual({ library: "ld_beat", texture: "chit", dictionary: "ld_beat", source: ESpriteSource.FILE });
  });

  it("should part at the first colon, and leave any other in the texture", () => {
    expect(parseSpriteName("a:b:c")).toEqual({ library: "a", texture: "b:c", dictionary: "a", source: ESpriteSource.FILE });
    expect(parseSpriteName("::")).toEqual({ library: "", texture: ":", dictionary: "", source: ESpriteSource.FILE });
  });

  it("should know the client's own three libraries by their exact names", () => {
    expect(parseSpriteName("hud:radardisc")).toEqual({ library: "hud", texture: "radardisc", dictionary: "hud", source: ESpriteSource.HUD });
    expect(parseSpriteName("samaps:map")).toEqual({ library: "samaps", texture: "map", dictionary: "samaps", source: ESpriteSource.SAMAPS });
    expect(parseSpriteName("vehicleprev:400")).toEqual({
      library: "vehicleprev",
      texture: "400",
      dictionary: "vehicleprev",
      source: ESpriteSource.VEHICLE_PREVIEW,
    });
  });

  it("should take one of those names in capitals, or with more to it, for any other library", () => {
    expect(parseSpriteName("HUD:radardisc")).toMatchObject({ dictionary: "HUD", source: ESpriteSource.FILE });
    expect(parseSpriteName("Samaps:map")).toMatchObject({ dictionary: "Samaps", source: ESpriteSource.FILE });
    expect(parseSpriteName("hud2:radardisc")).toMatchObject({ dictionary: "hud2", source: ESpriteSource.FILE });
    expect(parseSpriteName("vehicleprevs:400")).toMatchObject({ library: "vehicleprevs", dictionary: "vehiclepre", source: ESpriteSource.FILE });
  });

  it("should look a library up by the first 10 characters of its name", () => {
    expect(parseSpriteName("brassknuckle:icon")).toEqual({ library: "brassknuckle", texture: "icon", dictionary: "brassknuck", source: ESpriteSource.FILE });
    expect(parseSpriteName("0123456789:x")).toMatchObject({ dictionary: "0123456789" });
    expect(parseSpriteName("0123456789a:x")).toMatchObject({ library: "0123456789a", dictionary: "0123456789" });
  });

  it("should take a library of mdl and a number for any other library", () => {
    expect(parseSpriteName("mdl-2000:skin")).toEqual({ library: "mdl-2000", texture: "skin", dictionary: "mdl-2000", source: ESpriteSource.FILE });
  });

  it("should accept a name with nothing before the colon or nothing after it", () => {
    expect(parseSpriteName(":white")).toEqual({ library: "", texture: "white", dictionary: "", source: ESpriteSource.FILE });
    expect(parseSpriteName("hud:")).toEqual({ library: "hud", texture: "", dictionary: "hud", source: ESpriteSource.HUD });
  });

  it("should refuse a text that has no colon", () => {
    expect(parseSpriteName("LD_SPAC")).toBeNull();
    expect(parseSpriteName("")).toBeNull();
    expect(parseSpriteName("_")).toBeNull();
  });

  it("should accept a text of 63 bytes and refuse one of 64", () => {
    expect(parseSpriteName(`hud:${"a".repeat(59)}`)?.texture).toHaveLength(59);
    expect(parseSpriteName(`hud:${"a".repeat(60)}`)).toBeNull();
  });

  it("should refuse a text that has a slash or a backslash", () => {
    expect(parseSpriteName("hud/radar:disc")).toBeNull();
    expect(parseSpriteName("hud:radar/disc")).toBeNull();
    expect(parseSpriteName("hud\\radar:disc")).toBeNull();
    expect(parseSpriteName("hud:radar\\disc")).toBeNull();
  });

  it("should take the message the client puts in place of a text apart, when it refuses the text for its tildes", () => {
    expect(parseSpriteName("hud:radar~disc")).toEqual({ library: "Error", texture: " unmatched tilde", dictionary: "Error", source: ESpriteSource.FILE });
  });

  it("should take the names of a text whose tildes pair up as they are", () => {
    expect(parseSpriteName("hud:~r~disc")).toMatchObject({ library: "hud", texture: "~r~disc" });
  });

  it("should take a text the client accepts apart as the model does", () => {
    for (const text of ["hud:radardisc", "vehicleprev:400", "VehiclePrev:400", "brassknuckle:icon", "a:b:c", ":white", "hud:", "mdl-2000:skin", "hud:~r~disc"]) {
      expect(parseSpriteName(text)).toMatchObject({ ...splitSpriteText(text) });
    }
  });

  it("should refuse a text the model takes apart, when the client does not accept it", () => {
    for (const text of ["hud/radar:disc", `hud:${"a".repeat(60)}`]) {
      expect(splitSpriteText(text)).not.toBeNull();
      expect(parseSpriteName(text)).toBeNull();
    }
  });

  it("should count a text in the bytes the game receives", () => {
    expect(parseSpriteName(`hud:${"\u00E9".repeat(59)}`)?.texture).toBe("\u00E9".repeat(59));
    expect(parseSpriteName(`hud:${"\u4E2D".repeat(70)}`)).toEqual({ library: "hud", texture: "", dictionary: "hud", source: ESpriteSource.HUD });
  });
});

describe("toSpriteRectangle", () => {
  it("should give the rectangle of the reference's example", () => {
    const rectangle = toSpriteRectangle({ x: 100, y: 100 }, { x: 50, y: 50 }, FULL_HD);

    expect(rectangle).toEqual({ left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 });
    expect(rectangle.top).toBeCloseTo(241.07, 2);
    expect(rectangle.bottom).toBeCloseTo(361.61, 2);
  });

  it("should scale the width and the height each by its own axis", () => {
    const small = toSpriteRectangle({ x: 0, y: 0 }, { x: 100, y: 100 }, { width: 640, height: 480 });
    const large = toSpriteRectangle({ x: 0, y: 0 }, { x: 100, y: 100 }, FULL_HD);

    expect(small).toEqual({ left: 0, top: 0, right: 100, bottom: 107.14286804199219 });
    expect(small.bottom).toBeCloseTo(107.1, 1);
    expect(large).toEqual({ left: 0, top: 0, right: 300, bottom: 241.071441650390625 });
    expect(large.bottom).toBeCloseTo(241.1, 1);
  });

  it("should be square in pixels for the height the reference gives, which differs with the shape of the screen", () => {
    for (const screen of [{ width: 640, height: 480 }, { width: 1280, height: 720 }, FULL_HD, { width: 2560, height: 1080 }]) {
      const unit = getPixelsPerUnit(screen);
      const rectangle = toSpriteRectangle({ x: 100, y: 100 }, { x: 60, y: 60 * unit.x / unit.y }, screen);

      expect(rectangle.bottom - rectangle.top).toBeCloseTo(rectangle.right - rectangle.left, 3);
    }
  });

  it("should count the size from the position, in units", () => {
    expect(toSpriteRectangle({ x: 10.5, y: 20.25 }, { x: 30.25, y: 40.5 }, CANVAS)).toEqual({ left: 10.5, top: 20.25, right: 40.75, bottom: 60.75 });
  });

  it("should round every step to 32 bits, as the client does", () => {
    expect(toSpriteRectangle({ x: 33.3, y: 44.4 }, { x: 55.5, y: 66.6 }, { width: 1280, height: 720 })).toEqual({
      left: 66.5999984741211,
      top: 71.35714721679688,
      right: 177.600006103515625,
      bottom: 178.3928680419922,
    });
  });

  it("should not place a sprite where it places text of the same position, to the last digit", () => {
    expect(toSpriteRectangle({ x: 100, y: 100 }, { x: 0, y: 0 }, FULL_HD).top).toBe(241.071441650390625);
    expect(toTextPosition({ x: 100, y: 100 }, FULL_HD).y).toBe(241.0714111328125);
  });

  it("should put the right edge left of the left one for a width below zero", () => {
    expect(toSpriteRectangle({ x: 100, y: 100 }, { x: -50, y: 50 }, FULL_HD)).toEqual({ left: 300, top: 241.071441650390625, right: 150, bottom: 361.6071472167969 });
  });

  it("should put the bottom edge above the top one for a height below zero", () => {
    expect(toSpriteRectangle({ x: 100, y: 100 }, { x: 50, y: -50 }, FULL_HD)).toEqual({ left: 300, top: 241.071441650390625, right: 450, bottom: 120.53572082519531 });
  });

  it("should turn the rectangle around both ways for two sizes below zero", () => {
    expect(toSpriteRectangle({ x: 320.5, y: 224.25 }, { x: -64.5, y: -32.25 }, { width: 1366, height: 768 })).toEqual({
      left: 684.06719970703125,
      top: 384.4285888671875,
      right: 546.4000244140625,
      bottom: 329.14288330078125,
    });
  });

  it("should give a rectangle with no size for a text size of zero", () => {
    expect(toSpriteRectangle({ x: 10, y: 20 }, { x: 0, y: 0 }, { width: 1280, height: 720 })).toEqual({
      left: 20,
      top: 32.142860412597656,
      right: 20,
      bottom: 32.142860412597656,
    });
  });

  it("should cover everything right of and below the position with the default text size", () => {
    expect(toSpriteRectangle({ x: 10, y: 20 }, { x: 1280, y: 1280 }, FULL_HD)).toEqual({ left: 30, top: 48.21428680419922, right: 3870, bottom: 3133.9287109375 });
  });

  it("should neither clamp nor round a rectangle that lies off the screen", () => {
    expect(toSpriteRectangle({ x: -20, y: -10 }, { x: 700, y: 500 }, { width: 640, height: 480 })).toEqual({
      left: -20,
      top: -10.714286804199219,
      right: 680,
      bottom: 525.00006103515625,
    });
  });
});
