import type { ISpritePicture } from "@satd/raster";

import type { IGameService, ITextureBundle, ITextureNeeds } from "../types/game.type.ts";

import { EHudClient, EHudPart, HUD_FONT_DATA } from "@satd/hud";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameStore } from "../../state/game.state.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { DEFAULT_HUD_SETTINGS } from "../consts/settings.const.ts";
import { createHudPainter, getHudKit, paintHud } from "./painter.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const SCREEN = { width: 1920, height: 1080 };
const ALL = { ...DEFAULT_HUD_SETTINGS, parts: Object.fromEntries(Object.values(EHudPart).map(part => [part, true])) as typeof DEFAULT_HUD_SETTINGS.parts };
const FLAT: ISpritePicture = { width: 1, height: 1, pixels: Uint8Array.of(255, 255, 255, 255), hasAlpha: true };
const SHEET = { width: 1, height: 1, alpha: Uint8Array.of(255), pixels: null };

let bundle: ITextureBundle;
const textures = vi.fn(async (_needs: ITextureNeeds) => bundle);

/**
 * @description
 * Have the user's game known, with textures the tests give
 *
 * @param sprites - The sprites it has
 * @param hasSheets - Whether it has the font sheets
 */
function knowGame(sprites: ReadonlyArray<string>, hasSheets: boolean): void {
  bundle = { sheets: hasSheets ? [["font1", SHEET], ["font2", SHEET]] as unknown as ITextureBundle["sheets"] : [], sprites: sprites.map(name => [name, FLAT] as const), buttons: [], problems: [] };
  useGameStore.getState().take({ ...TEST_REPORT, data: TEST_FONT_DATA });
}

describe("what the HUD is painted with", () => {
  beforeEach(() => {
    textures.mockClear();
    TEST_SERVICE.current = { textures, keep: vi.fn(async () => null) } as unknown as IGameService;
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, "fonts");
  });

  it("should be stand-ins alone while no game is known, which asks nothing of it", async () => {
    const kit = await getHudKit();

    expect(textures).not.toHaveBeenCalled();
    expect(kit.data).toBe(HUD_FONT_DATA);
    expect(Array.from(kit.textures.sprites.keys())).toEqual(["hud:radardisc", "hud:radar_north", "hud:radar_centre", "m4:m4icon"]);
    expect(kit.weapon.ammunition).toEqual({ spare: 250, clip: 50 });
  });

  it("should be read of the game once for as long as it stays the one it is, with the tiles of the map", async () => {
    knowGame(["hud:radardisc", "m4:m4icon"], true);

    const kit = await getHudKit();

    expect(await getHudKit()).toBe(kit);
    expect(textures).toHaveBeenCalledOnce();
    expect(textures.mock.calls[0]?.[0].sprites.map(name => `${name.library}:${name.texture}`)).toEqual(["hud:radardisc", "hud:radar_north", "hud:radar_centre", "hud:fist", "m4:m4icon", "radar118:radar118", "radar119:radar119"]);
    expect(kit.data).toBe(TEST_FONT_DATA);
    expect(kit.textures.sprites.get("hud:radardisc")).toBe(FLAT);

    knowGame([], true);

    expect(await getHudKit()).not.toBe(kit);
    expect(textures).toHaveBeenCalledTimes(2);
  });

  it("should have bare hands where the game is known and the rifle is not, and the widths of the game only with its letters", async () => {
    knowGame(["hud:fist"], false);

    const kit = await getHudKit();

    expect(kit.weapon).toEqual({ icon: "hud:fist", ammunition: null });
    expect(kit.data).toBe(HUD_FONT_DATA);
  });

  it("should wait for the font its stand-ins are written in, and go without one that does not come", async () => {
    let arrive: () => void = () => {};
    let isReady = false;
    const load = vi.fn(async (): Promise<void> => new Promise((resolve) => {
      arrive = resolve;
    }));

    Object.defineProperty(document, "fonts", { value: { load }, configurable: true });
    knowGame([], true);
    void getHudKit().then(() => {
      isReady = true;
    });
    await vi.waitFor(() => expect(load).toHaveBeenCalledWith(expect.stringMatching(/^800 16px /)));

    expect(isReady).toBe(false);

    arrive();
    await vi.waitFor(() => expect(isReady).toBe(true));

    load.mockRejectedValueOnce(new Error("There is no network."));
    knowGame([], true);

    expect((await getHudKit()).weapon).toBeDefined();
  });

  it("should be stand-ins for a game that cannot be read", async () => {
    knowGame([], true);
    textures.mockRejectedValueOnce(new Error("The worker stopped."));

    expect((await getHudKit()).data).toBe(HUD_FONT_DATA);
  });
});

describe("the pictures of the HUD", () => {
  it("should be of the parts that show, in the order they are drawn, with the chat over all", async () => {
    const pictures = paintHud(ALL, SCREEN, await getHudKit());

    expect(pictures.map(({ part }) => part)).toEqual(["clock", "health", "money", "weapon", "stars", "map", "kills", "chat"]);
    expect(pictures.find(({ part }) => part === EHudPart.HEALTH)).toMatchObject({ left: 1638, top: 108 });
    expect(paintHud(DEFAULT_HUD_SETTINGS, SCREEN, await getHudKit())).toEqual([]);
  });

  it("should be painted again for the stage only where something of them changed", async () => {
    const [paint, kit] = [createHudPainter(), await getHudKit()];
    const first = paint(ALL, SCREEN, kit);
    const find = (images: typeof first, part: string): unknown => images.find(image => image.part === part);

    expect(paint(ALL, SCREEN, kit).every((image, index) => image === first[index])).toBe(true);

    const stretched = paint({ ...ALL, client: EHudClient.STRETCHED }, SCREEN, kit);

    expect(find(stretched, "map")).not.toBe(find(first, "map"));
    expect(find(stretched, "chat")).toBe(find(first, "chat"));

    const longer = paint({ ...ALL, chatLines: 20, client: EHudClient.STRETCHED }, SCREEN, kit);

    expect(find(longer, "map")).toBe(find(stretched, "map"));
    expect(find(longer, "chat")).not.toBe(find(first, "chat"));
    expect(paint(ALL, { width: 1280, height: 800 }, kit).some((image, index) => image === first[index])).toBe(false);
  });

  it("should tell which of them lie over the TextDraws, and where each is", async () => {
    const images = createHudPainter()(ALL, SCREEN, await getHudKit());

    expect(images.filter(image => image.isOver).map(image => image.part)).toEqual(["kills", "chat"]);
    expect(images.find(image => image.part === EHudPart.MAP)?.rect).toEqual({ x: 87, y: 789, width: 249, height: 244 });
  });
});
