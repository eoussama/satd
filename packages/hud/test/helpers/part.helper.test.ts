import type { THudPart } from "../../src/index.ts";

import { ECommandKind } from "@satd/layout";
import { describe, expect, it } from "vitest";
import { EHudPart, HUD_FONT_DATA, layoutArmour, layoutHealth, layoutMap, layoutWeapon, listHudPart } from "../../src/index.ts";
import { createInit } from "../builders/init.builder.ts";



/**
 * @description
 * Tell what kinds of things a part is made of, in the order they are painted
 *
 * @param part - The part
 * @param init - What the HUD is worked out from
 * @returns The kinds, each once for as long as it goes on
 */
function getKinds(part: THudPart, init = createInit()): Array<number> {
  return listHudPart(part, init, HUD_FONT_DATA).map(command => command.kind).filter((kind, index, kinds) => kind !== kinds[index - 1]);
}

describe("what a part of the HUD is made of", () => {
  it("should be the ring in black, then the letter for north, then the arrow for the map", () => {
    const { arrow, north, quarters } = layoutMap(createInit().screen, createInit().client);
    const commands = listHudPart(EHudPart.MAP, createInit(), HUD_FONT_DATA);

    expect(commands.map(command => command.kind === ECommandKind.SPRITE ? `${command.name.library}:${command.name.texture}` : null)).toEqual([
      ...Array.from({ length: 4 }).fill("hud:radardisc"),
      "hud:radar_north",
      "hud:radar_centre",
    ]);
    expect(commands.map(command => command.rectangle)).toEqual([...quarters, north, arrow]);
    expect(commands.map(command => command.color)).toEqual([0x000000FF, 0x000000FF, 0x000000FF, 0x000000FF, 0xFFFFFFFF, 0xFFFFFFFF]);
  });

  it("should be six rectangles for each of the two bars", () => {
    const { screen } = createInit();

    expect(listHudPart(EHudPart.HEALTH, createInit(), HUD_FONT_DATA).map(command => command.rectangle)).toEqual([...layoutHealth(screen, 100).pieces, ...layoutArmour(screen, 50).pieces].map(piece => piece.rectangle));
  });

  it("should have no bar of the armour for a player with 1 of it or less", () => {
    expect(listHudPart(EHudPart.HEALTH, createInit({ armour: 1 }), HUD_FONT_DATA)).toHaveLength(6);
    expect(listHudPart(EHudPart.HEALTH, createInit({ armour: 2 }), HUD_FONT_DATA)).toHaveLength(12);
  });

  it("should be glyphs alone for the money, the clock and the stars", () => {
    expect([EHudPart.MONEY, EHudPart.CLOCK, EHudPart.STARS].map(part => getKinds(part))).toEqual([[ECommandKind.GLYPH], [ECommandKind.GLYPH], [ECommandKind.GLYPH]]);
    expect(listHudPart(EHudPart.MONEY, createInit(), HUD_FONT_DATA)).toHaveLength(81);
  });

  it("should be the picture of the weapon under its ammunition, and the picture alone for bare hands", () => {
    const { icon } = layoutWeapon(createInit().screen, createInit().player.weapon);

    expect(getKinds(EHudPart.WEAPON)).toEqual([ECommandKind.SPRITE, ECommandKind.GLYPH]);
    expect(listHudPart(EHudPart.WEAPON, createInit({ weapon: { icon: "hud:fist", ammunition: null } }), HUD_FONT_DATA)).toMatchObject([{ name: { library: "hud", texture: "fist" }, rectangle: icon }]);
  });

  it("should be nothing for the parts of the client, which are not made of the game's letters, and for a picture that is named wrong", () => {
    expect([...listHudPart(EHudPart.CHAT, createInit(), HUD_FONT_DATA), ...listHudPart(EHudPart.KILLS, createInit(), HUD_FONT_DATA)]).toEqual([]);
    expect(listHudPart(EHudPart.WEAPON, createInit({ weapon: { icon: "fist", ammunition: null } }), HUD_FONT_DATA)).toEqual([]);
  });
});
