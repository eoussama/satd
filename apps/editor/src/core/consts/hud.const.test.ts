import { EHudClient, EHudPart, layoutMap, listTiles } from "@satd/hud";
import { ECommandKind } from "@satd/layout";
import { describe, expect, it } from "vitest";
import { CHAT_LINES, HUD_RIFLE, KILLS } from "./hud-sample.const.ts";
import { HUD_CLIENT_HINTS, HUD_CLIENT_OPTIONS, HUD_LIBRARIES, HUD_OFFERS, HUD_OVER } from "./hud.const.ts";
import { MENU_SPELLINGS } from "./menu.const.ts";



describe("what is offered of the HUD", () => {
  it("should be every part once, with those of SA-MP over the TextDraws", () => {
    expect(HUD_OFFERS.map(offer => offer.part).toSorted()).toEqual(Object.values(EHudPart).toSorted());
    expect([...HUD_OVER]).toEqual([EHudPart.CHAT, EHudPart.KILLS]);
  });

  it("should be spelled as the rest of the editor is, and found by the other spelling too", () => {
    const words = HUD_OFFERS.flatMap(offer => offer.title.toLowerCase().split(" "));

    expect(words).toContain(MENU_SPELLINGS.armour);
    expect(words.filter(word => word in MENU_SPELLINGS)).toEqual([]);
  });

  it("should be every client, each with a line that says which it is", () => {
    expect(HUD_CLIENT_OPTIONS.map(option => option.value).toSorted()).toEqual(Object.values(EHudClient).toSorted());
    expect(HUD_CLIENT_OPTIONS.every(option => HUD_CLIENT_HINTS[option.value].length > 0)).toBe(true);
  });

  it("should have the browser keep the libraries its pictures come from out of the archive of models", () => {
    const tiles = listTiles(layoutMap({ width: 1920, height: 1080 }, EHudClient.CURRENT)).flatMap(tile => tile.kind === ECommandKind.SPRITE ? [tile.name.library] : []);

    expect(HUD_LIBRARIES).toEqual([HUD_RIFLE.icon.split(":")[0], ...tiles]);
  });
});

describe("what the chat and the list of kills say", () => {
  it("should fill the longest chat and every row of the list", () => {
    expect(CHAT_LINES).toHaveLength(20);
    expect(KILLS).toHaveLength(5);
  });

  it("should be of characters the client's letters are kept for, with one line as long as a player writes at the most", () => {
    const said = CHAT_LINES.map(line => line.words.map(word => word.text).join(""));

    expect(said.every(line => /^[\u0020-\u007E]+$/.test(line))).toBe(true);
    expect(Math.max(...said.slice(-10).map(line => line.length))).toBeGreaterThanOrEqual(70);
    expect(Math.max(...said.map(line => line.length))).toBeLessThanOrEqual(72);
  });
});
