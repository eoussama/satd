import type { IGameService, ITextureBundle } from "../types/game.type.ts";

import { EFontSheet } from "@satd/fonts";
import { EGameProblemCode } from "@satd/game";
import { EButton, ESpriteSource } from "@satd/layout";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { requestTextures, resetTextures, TEXTURES } from "./textures.helper.ts";



vi.mock("./client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const SHEET = { width: 4, height: 4, alpha: new Uint8Array(16), pixels: null };
const PICTURE = { width: 2, height: 2, pixels: new Uint8Array(16), hasAlpha: true };
const RADAR = { library: "hud", texture: "radardisc", dictionary: "hud", source: ESpriteSource.HUD };
const WHITE = { library: "LD_SPAC", texture: "white", dictionary: "LD_SPAC", source: ESpriteSource.FILE };
const NEEDS = { sheets: [EFontSheet.FONT1], libraries: ["hud"], sprites: [RADAR], buttons: [EButton.UP] };

let textures: ReturnType<typeof vi.fn<IGameService["textures"]>>;

/**
 * @description
 * Wait for what was asked of the service to have arrived
 *
 * @returns A promise that settles once every answer that was on its way is taken
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
}

describe("the textures the page holds of the game", () => {
  beforeEach(() => {
    resetTextures();
    textures = vi.fn<IGameService["textures"]>(async (needs): Promise<ITextureBundle> => ({
      sheets: needs.sheets.map(sheet => [sheet, SHEET]),
      sprites: needs.sprites.filter(sprite => sprite.library === "hud").map(sprite => [`${sprite.library}:${sprite.texture}`, PICTURE]),
      buttons: needs.buttons.map(button => [button, PICTURE]),
      problems: [],
    }));
    TEST_SERVICE.current = { textures } as unknown as IGameService;
    useGameStore.getState().take(TEST_REPORT);
  });

  it("should hold nothing until something is asked for", () => {
    expect(TEXTURES.sheets.size + TEXTURES.sprites.size + TEXTURES.buttons.size + TEXTURES.previews.size).toBe(0);
  });

  it("should ask the game for what a screen needs, and hold what arrives under the names a paint looks it up by", async () => {
    requestTextures(NEEDS);
    await settle();

    expect(textures).toHaveBeenCalledWith({ sheets: [EFontSheet.FONT1], sprites: [RADAR], buttons: [EButton.UP] });
    expect(TEXTURES.sheets.get(EFontSheet.FONT1)).toBe(SHEET);
    expect(TEXTURES.sprites.get("hud:radardisc")).toBe(PICTURE);
    expect(TEXTURES.buttons.get(EButton.UP)).toBe(PICTURE);
  });

  it("should tell the game store when textures arrive, so that what paints with them paints again", async () => {
    const before = useGameStore.getState().revision;

    requestTextures(NEEDS);

    expect(useGameStore.getState().revision).toBe(before);

    await settle();

    expect(useGameStore.getState().revision).toBe(before + 1);
  });

  it("should ask for each thing once, however many times a screen needs it", async () => {
    requestTextures(NEEDS);
    requestTextures(NEEDS);
    await settle();
    requestTextures({ ...NEEDS, sheets: [EFontSheet.FONT1, EFontSheet.FONT2] });
    await settle();

    expect(textures).toHaveBeenCalledTimes(2);
    expect(textures.mock.calls[1]?.[0]).toEqual({ sheets: [EFontSheet.FONT2], sprites: [], buttons: [] });
  });

  it("should not ask again for a texture the game does not have", async () => {
    requestTextures({ sheets: [], libraries: [], sprites: [WHITE], buttons: [] });
    await settle();
    requestTextures({ sheets: [], libraries: [], sprites: [WHITE], buttons: [] });
    await settle();

    expect(textures).toHaveBeenCalledOnce();
    expect(TEXTURES.sprites.has("LD_SPAC:white")).toBe(false);
  });

  it("should have a file the browser no longer has whole listed with what is wrong with the game", async () => {
    const problem = { code: EGameProblemCode.UNREADABLE_FILE, path: "models/txd/LD_TEST.txd", message: "models/txd/LD_TEST.txd could not be read. This browser no longer keeps it." };

    textures.mockResolvedValueOnce({ sheets: [], sprites: [], buttons: [], problems: [problem] });
    requestTextures({ sheets: [], libraries: [], sprites: [WHITE], buttons: [] });
    await settle();

    expect(useGameStore.getState().game?.problems).toEqual([problem]);
  });

  it("should ask nothing while nothing is known of the game", async () => {
    useGameStore.getState().take(null);
    requestTextures(NEEDS);
    await settle();

    expect(textures).not.toHaveBeenCalled();
  });

  it("should let go of everything when the game changes, and ask again for what a screen needs", async () => {
    requestTextures(NEEDS);
    await settle();
    resetTextures();

    expect(TEXTURES.sheets.size + TEXTURES.sprites.size + TEXTURES.buttons.size).toBe(0);

    requestTextures(NEEDS);
    await settle();

    expect(textures).toHaveBeenCalledTimes(2);
    expect(TEXTURES.sprites.get("hud:radardisc")).toBe(PICTURE);
  });

  it("should drop an answer that was asked of the game as it was before it changed", async () => {
    const before = useGameStore.getState().revision;

    requestTextures(NEEDS);
    resetTextures();
    await settle();

    expect(TEXTURES.sprites.size).toBe(0);
    expect(useGameStore.getState().revision).toBe(before);
  });

  it("should hold nothing of what a worker that broke down was asked, and stay as it was", async () => {
    textures.mockRejectedValueOnce(new Error("The worker that reads the game's files stopped."));
    requestTextures(NEEDS);
    await settle();

    expect(TEXTURES.sheets.size).toBe(0);
  });
});
