import type { IDisplayList, IPreviewCommand } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IPicture, ISkip } from "@satd/raster";

import type { IGameService } from "../types/game.type.ts";
import type { IPreviewAnswer } from "../types/preview.type.ts";
import type { IShotInit, IShotRequest } from "../types/shot.type.ts";

import { EGamePart, EGameProblemCode } from "@satd/game";
import { EHudPart } from "@satd/hud";
import { createTextDraw, EFont } from "@satd/model";
import { ESkipReason } from "@satd/raster";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { TEST_PAINTER } from "../../test/shot.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { showHudPart } from "../hud/parts.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { describeMissing, findCrop, getShotScreen, takeShot } from "./shot.helper.ts";



const WHOLE: IShotInit = { scale: null, background: true, hud: false, around: null };
const SCREEN = { x: 0, y: 0, width: 640, height: 448 };
const PROBLEM = { code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named nope." };

const CAR: IPicture = { width: 1, height: 1, pixels: new Uint8Array([1, 2, 3, 4]) };

/**
 * @description
 * What rendering each model of the tests comes to, by its number
 */
const ANSWERS: Readonly<Record<number, IPreviewAnswer>> = {
  400: { picture: CAR, lack: null, reasons: [] },
  401: { picture: CAR, lack: null, reasons: ["Model 401 has no textures."] },
  402: { picture: null, lack: EPreviewLack.AWAY, reasons: ["Model 402 is out of reach."] },
  403: { picture: null, lack: null, reasons: [] },
};

let asked: Array<IShotRequest>;
let skipped: ReadonlyArray<ISkip>;

vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));
vi.mock("./client.helper.ts", async () => ({ paintInWorker: (await import("../../test/shot.ts")).paintInTest }));
vi.mock("../stage/theme.helper.ts", async () => ({ readStageTheme: () => ({ checkerLight: "#3d455a", checkerDark: "#2c3345" }) }));

/**
 * @description
 * Make a model preview for a document, in the top left corner of its screen
 *
 * @param model - The number of its model, which names it too
 * @returns The TextDraw
 */
function preview(model: number): ITextDraw {
  return createTextDraw({ id: `m${model}`, name: `m${model}`, font: EFont.PREVIEW, textSize: { x: 10, y: 10 }, preview: { model } });
}

/**
 * @description
 * Take a picture nobody gives up on
 *
 * @param init - What differs from the whole target screen with its background
 * @returns The picture
 */
async function take(init: Partial<IShotInit> = {}): ReturnType<typeof takeShot> {
  return takeShot({ ...WHOLE, ...init }, new AbortController().signal);
}

describe("a picture of the game's screen", () => {
  beforeEach(() => {
    asked = [];
    skipped = [];
    TEST_SERVICE.current = {
      textures: vi.fn(async () => ({ sheets: [], sprites: [], buttons: [], problems: [PROBLEM] })),
      preview: vi.fn(async ({ preview: { model } }: IPreviewCommand) => ANSWERS[model]),
    } as unknown as IGameService;
    TEST_PAINTER.current = async (request) => {
      asked.push(request);

      return { png: new Uint8Array([1, 2, 3]), skipped };
    };
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    useDocumentStore.getState().change("Fill", document => ({
      ...document,
      textdraws: [
        createTextDraw({ id: "a", name: "A", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 100, y: 50 }, textSize: { x: 40, y: 30 } }),
        createTextDraw({ id: "b", name: "B", text: "hud:nope", font: EFont.SPRITE, position: { x: 620, y: -10 }, textSize: { x: 40, y: 30 } }),
        createTextDraw({ id: "c", name: "C", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 700, y: 50 }, textSize: { x: 40, y: 30 } }),
      ],
    }));
  });

  it("should have what shows of the HUD when that is asked for, at the size of its screen, with what SA-MP shows over the TextDraws", async () => {
    TEST_SERVICE.current = { textures: vi.fn(async () => ({ sheets: [], sprites: [], buttons: [], problems: [] })) } as unknown as IGameService;
    showHudPart(EHudPart.HEALTH, true);
    showHudPart(EHudPart.CHAT, true);
    await take({ scale: 2, hud: true });
    await take({ scale: 2 });

    const [asking, plain] = asked.slice(-2);

    expect(asking?.under.map(({ part, left, top }) => [part, left, top])).toEqual([[EHudPart.HEALTH, 1092, 90]]);
    expect(asking?.over.map(({ part }) => part)).toEqual([EHudPart.CHAT]);
    expect([plain?.under, plain?.over]).toEqual([[], []]);
  });

  describe("taken", () => {
    it("should be of the target screen as the canvas has it, as a PNG file", async () => {
      const shot = await take();

      expect(shot.size).toEqual({ width: 640, height: 448 });
      expect(shot.file.type).toBe("image/png");
      expect(new Uint8Array(await shot.file.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
      expect(shot.notes).toEqual([]);
      expect(asked[0]?.list).toEqual(readScreenLayout().list);
      expect(asked[0]).toMatchObject({ screen: { width: 640, height: 448 }, crop: { x: 0, y: 0, width: 640, height: 448 }, backdrop: { kind: EBackground.BLACK, color: 0x000000FF, image: null } });
    });

    it("should be laid out anew for a multiple of the canvas, and not scaled", async () => {
      useViewStore.getState().setScreen({ width: 1920, height: 1080 });

      const shot = await take({ scale: 2 });

      expect(shot.size).toEqual({ width: 1280, height: 896 });
      expect(asked[0]?.list.commands[0]?.rectangle).toMatchObject({ left: 200, right: 280 });
      expect(useViewStore.getState().screen).toEqual({ width: 1920, height: 1080 });
    });

    it("should leave out what is hidden in the editor", async () => {
      useDocumentStore.getState().setHidden(["a", "c"], true);
      await take();

      expect(asked[0]?.list.commands.map(command => command.textdrawId)).toEqual(["b"]);
    });

    it("should be of what the selected TextDraws take of the screen, as far as it goes", async () => {
      expect((await take({ around: ["a"] })).size).toEqual({ width: 40, height: 30 });
      expect(asked[0]?.crop).toEqual({ x: 100, y: 50, width: 40, height: 30 });

      await take({ around: ["b"] });

      expect(asked[1]?.crop).toEqual({ x: 620, y: 0, width: 20, height: 20 });
      expect(findCrop(["a", "b"], readScreenLayout())).toEqual({ x: 100, y: 0, width: 540, height: 80 });
    });

    it("should not be taken of what is not on the screen, or without the files of a game", async () => {
      await expect(take({ around: ["c"] })).rejects.toThrow("Nothing of what is selected is on the screen.");
      await expect(take({ around: [] })).rejects.toThrow("Nothing of what is selected is on the screen.");

      useGameStore.getState().take(null);

      await expect(take()).rejects.toThrow("no files of your game");
      expect(asked).toEqual([]);
    });
  });

  describe("the model previews in it", () => {
    it("should each come with its picture, rendered for this as the stage holds none of them", async () => {
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [preview(400), preview(402), preview(401)] }));
      await take({ scale: 2 });

      expect(asked[0]?.previews).toEqual([["m400", CAR], ["m401", CAR]]);
    });

    it("should say what is not as a player would see it, each in its own words, and of what is in the picture alone", async () => {
      const away = { ...preview(402), position: { x: 200, y: 200 } };

      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [preview(400), preview(401), away] }));
      skipped = [{ index: 2, reason: ESkipReason.MISSING_TEXTURE }];

      expect((await take()).notes).toEqual(["Model 401 has no textures.", "Model 402 is out of reach."]);
      expect((await take({ around: ["m402"] })).notes).toEqual(["Model 402 is out of reach."]);
      expect((await take({ around: ["m400"] })).notes).toEqual(["Model 401 has no textures."]);
    });

    it("should be counted when they are left out and nothing says why", async () => {
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [preview(403), { ...preview(403), id: "other" }] }));
      skipped = [{ index: 0, reason: ESkipReason.MISSING_TEXTURE }];

      expect((await take()).notes).toEqual(["A model preview is left out. The editor has no picture of its model."]);

      skipped = [0, 1].map(index => ({ index, reason: ESkipReason.MISSING_TEXTURE }));

      expect((await take()).notes).toEqual(["2 model previews are left out. The editor has no picture of their models."]);
    });
  });

  describe("what lies behind the TextDraws", () => {
    it("should be nothing when that is asked for", async () => {
      await take({ background: false });

      expect(asked[0]?.backdrop).toBeNull();
    });

    it("should be the color of the project, solid whatever its alpha, or the shades of the checkerboard", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x2A355010 });
      await take();
      useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0 });
      await take();

      expect(asked[0]?.backdrop).toMatchObject({ kind: EBackground.COLOR, color: 0x2A3550FF });
      expect(asked[1]?.backdrop).toMatchObject({ kind: EBackground.CHECKERBOARD, squares: [0x3D455AFF, 0x2C3345FF] });
    });

    it("should be white for a project that is laid over white", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.WHITE, color: 0x112233FF });
      await take();

      expect(asked[0]?.backdrop).toMatchObject({ kind: EBackground.WHITE, color: 0xFFFFFFFF, image: null });
    });

    it("should be a copy of the picture of the project, and black when this browser has none", async () => {
      const [original, copy] = [{} as CanvasImageSource, {} as ImageBitmap];
      const copyImage = vi.fn(async () => copy);

      vi.stubGlobal("createImageBitmap", copyImage);
      useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x2A3550FF });
      await take();
      usePictureStore.getState().show({ name: "server.png", width: 1, height: 1, image: original });
      await take();
      vi.unstubAllGlobals();

      expect(asked[0]?.backdrop).toMatchObject({ kind: EBackground.PICTURE, color: 0x000000FF, image: null });
      expect(asked[1]?.backdrop?.image).toBe(copy);
      expect(copyImage).toHaveBeenCalledExactlyOnceWith(original);
    });
  });

  describe("what a player would see otherwise", () => {
    it("should be said in the words of the game package when a texture is missing, and not when nothing was left out", async () => {
      expect((await take()).notes).toEqual([]);

      skipped = [{ index: 1, reason: ESkipReason.MISSING_TEXTURE }];

      expect((await take()).notes).toEqual([PROBLEM.message]);
    });

    it("should be said of what is in the picture alone", async () => {
      skipped = [{ index: 1, reason: ESkipReason.MISSING_TEXTURE }];

      expect((await take({ around: ["a"] })).notes).toEqual([]);
      expect((await take({ around: ["b"] })).notes).toEqual([PROBLEM.message]);
    });

    it("should be said of the file of what was left out, whether that is text, a button or a sprite, and of no other", () => {
      const problem = (path: string): typeof PROBLEM => ({ ...PROBLEM, path, message: `${path} is broken.` });
      const problems = ["models/fonts.txd", "models/pcbtns.txd", "models/txd/LD_TEST.txd", "models/hud.txd"].map(problem);
      const skips = (list: IDisplayList): Array<ISkip> => list.commands.map((_, index) => ({ index, reason: ESkipReason.MISSING_TEXTURE }));

      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "t", name: "t", text: "Hi ~u~", shadow: 0 })] }));

      const text = readScreenLayout().list;

      expect(describeMissing(text, SCREEN, skips(text), problems, new Map(), TEST_REPORT)).toEqual(["models/fonts.txd is broken.", "models/pcbtns.txd is broken."]);

      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "s", name: "s", text: "ld_test:chit", font: EFont.SPRITE, textSize: { x: 10, y: 10 } })] }));

      const sprite = readScreenLayout().list;

      expect(describeMissing(sprite, SCREEN, skips(sprite), problems, new Map(), TEST_REPORT)).toEqual(["models/txd/LD_TEST.txd is broken."]);
    });

    it("should say that the letters stand by widths that stand in for the game's, where there are letters", () => {
      const message = "data/fonts.dat was not found.";
      const report = { ...TEST_REPORT, data: null, parts: [{ part: EGamePart.FONT_DATA, found: [], missing: ["data/fonts.dat"], message }] };

      expect(describeMissing(readScreenLayout().list, SCREEN, [], [], new Map(), report)).toEqual([]);

      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "t", name: "t", text: "Hi" })] }));

      expect(describeMissing(readScreenLayout().list, SCREEN, [], [], new Map(), report)).toEqual([message]);
      expect(describeMissing(readScreenLayout().list, SCREEN, [], [], new Map(), { ...report, parts: [], problems: [{ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat", message: "It is broken." }] })).toEqual(["It is broken."]);
    });
  });

  it("should be as large as a multiple of the canvas, or as the target screen", () => {
    expect(getShotScreen(3, { width: 800, height: 600 })).toEqual({ width: 1920, height: 1344 });
    expect(getShotScreen(null, { width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
  });
});
