import type { ICustomModel } from "@satd/game";
import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { ICustomTaking } from "../types/custom.type.ts";
import type { IGameIndex, IGameProgress, IGameReport, IGameService } from "../types/game.type.ts";

import { EFontDictionaryKind } from "@satd/assets";
import { EFontSheet } from "@satd/fonts";
import { EGamePart, EGameProblemCode, findGameFolder, loadPreview } from "@satd/game";
import { EButton, ESpriteSource } from "@satd/layout";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { buildDictionary, buildGameFiles, buildSprite } from "../../test/game.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { toListing } from "../../test/listing.ts";
import { buildArchive, buildModel, buildModelFiles, buildTexture } from "../../test/models.ts";
import { createPreviewCommand } from "../../test/preview.ts";
import { MODELS_UNREAD } from "../consts/game-message.const.ts";
import { CUSTOMS_STORE, DATABASE_NAME, GAME_STORE } from "../consts/storage.const.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { toGameFile } from "./folder.helper.ts";
import { createGameService } from "./service.helper.ts";



const FILES = buildGameFiles();
const MODEL_FILES = new Map([...FILES, ...buildModelFiles()]);

function quiet(): void {}

/**
 * @description
 * Name a sprite the way a display list does
 *
 * @param library - Its library
 * @param texture - Its texture
 * @returns The name
 */
function sprite(library: string, texture: string): { library: string; texture: string; dictionary: string; source: typeof ESpriteSource.FILE } {
  return { library, texture, dictionary: library, source: ESpriteSource.FILE };
}

/**
 * @description
 * Create a service that has read the folder of the tests
 *
 * @returns A promise that settles with the service
 */
async function createRead(): Promise<IGameService> {
  const service = createGameService(() => 1000);

  await service.read(toListing(FILES), EGameReading.REPLACE, quiet);

  return service;
}

let fake: IFakeIndexedDb;

describe("the game service", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("reading a folder", () => {
    it("should tell what the folder has of each thing the editor reads, and what it lacks, in the words of the game package", async () => {
      const { report } = await createGameService(() => 1000).read(toListing(FILES), EGameReading.REPLACE, quiet);
      const parts = new Map(report?.parts.map(part => [part.part, part]));

      expect(report?.root).toBe("GTA San Andreas");
      expect(report?.readAt).toBe(1000);
      expect(parts.get(EGamePart.FONT_DATA)).toMatchObject({ found: ["data/fonts.dat"], missing: [], message: null });
      expect(parts.get(EGamePart.FONT_SHEETS)).toMatchObject({ found: ["models/fonts.txd"], missing: [], message: null });
      expect(parts.get(EGamePart.BUTTONS)).toMatchObject({ found: ["models/pcbtns.txd"], missing: [] });
      expect(parts.get(EGamePart.SPRITES)?.found).toEqual(["models/hud.txd", "models/txd/LD_TEST.txd"]);
      expect(parts.get(EGamePart.SPRITES)?.missing).toEqual(["models/particle.txd"]);
      expect(parts.get(EGamePart.SPRITES)?.message).toMatch(/^models\/particle\.txd was not found\./);
      expect(parts.get(EGamePart.SAMP_SPRITES)?.message).toMatch(/SA-MP installs them/);
    });

    it("should give the widths of the user's own fonts.dat, and say whether they are the stock ones", async () => {
      const { report } = await createGameService().read(toListing(FILES), EGameReading.REPLACE, quiet);

      expect(report?.data).toEqual(TEST_FONT_DATA);
      expect(report?.isStock).toBe(false);
      expect(report?.sheets).toBe(EFontDictionaryKind.MODIFIED);
      expect(report?.problems).toEqual([]);
    });

    it("should list the sprite libraries the folder has, each under the name its file writes", async () => {
      const { report } = await createGameService().read(toListing(FILES), EGameReading.REPLACE, quiet);

      expect(report?.libraries.map(library => library.name)).toEqual(["fonts", "hud", "LD_TEST", "ps2btns"]);
    });

    it("should say how far it is as it reads, file by file", async () => {
      const progress: Array<IGameProgress> = [];

      await createGameService().read(toListing(FILES), EGameReading.REPLACE, step => progress.push(step));

      expect(progress).toHaveLength(6);
      expect(progress[0]).toEqual({ done: 0, total: 5, path: "data/fonts.dat" });
      expect(progress.map(step => step.path)).toContain("models/txd/LD_TEST.txd");
      expect(progress.at(-1)).toEqual({ done: 5, total: 5, path: null });
    });

    it("should keep every file it read in the browser, with the index that tells of them", async () => {
      const { report } = await createGameService().read(toListing(FILES), EGameReading.REPLACE, quiet);
      const keys = [...fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.keys()].toSorted();

      expect(keys).toEqual(["file:data/fonts.dat", "file:models/fonts.txd", "file:models/hud.txd", "file:models/pcbtns.txd", "file:models/txd/ld_test.txd", "index"]);
      expect(report?.files).toBe(5);
      expect(report?.bytes).toBe(Array.from(FILES.values()).reduce((bytes, file) => bytes + file.length, 0));
      expect(report?.unkept).toBeNull();
    });

    it("should find the game in a folder above it, and in files that are handed over on their own", async () => {
      const above = await createGameService().read(toListing(FILES, "Games/Rockstar/GTA San Andreas"), EGameReading.REPLACE, quiet);
      const loose = await createGameService().read(toListing(new Map([["fonts.dat", FILES.get("data/fonts.dat")!], ["fonts.txd", FILES.get("models/fonts.txd")!]]), ""), EGameReading.REPLACE, quiet);

      expect(above.report?.root).toBe("Games/Rockstar/GTA San Andreas");
      expect(above.report?.data).toEqual(TEST_FONT_DATA);
      expect(loose.report?.root).toBeNull();
      expect(loose.report?.data).toEqual(TEST_FONT_DATA);
      expect(loose.report?.files).toBe(2);
    });

    it("should change nothing for a listing that holds nothing the editor reads", async () => {
      const service = await createRead();
      const writes = fake.writes;
      const read = await service.read([{ path: "Holiday/photo.jpg", file: new Blob(["x"]) }, { path: "Holiday/notes.dat", file: new Blob(["y"]) }], EGameReading.REPLACE, quiet);

      expect(read).toEqual({ report: null, refused: null, changed: [], added: [] });
      expect(fake.writes).toBe(writes);
      expect((await service.restore())?.files).toBe(5);
    });

    it("should change nothing for a listing whose every file the game would refuse, and say what is wrong with the first", async () => {
      const service = await createRead();
      const writes = fake.writes;
      const read = await service.read(toListing(new Map([["data/fonts.dat", Uint8Array.from([1, 2])], ["models/txd/LD_ODD.txd", Uint8Array.from([1, 2])]])), EGameReading.REPLACE, quiet);

      expect(read.report).toBeNull();
      expect(read.refused).toMatch(/^data\/fonts\.dat: /);
      expect(fake.writes).toBe(writes);
      expect((await service.library("LD_TEST")).textures).not.toEqual([]);
    });

    it("should say what is wrong with a fonts.dat the game could not use, and read the rest of the folder all the same", async () => {
      const broken = new Map(FILES).set("data/fonts.dat", Uint8Array.from("[FONT_ID]\r\n0\r\n[PROP]\r\n1 2 3", character => character.charCodeAt(0)));
      const { report } = await createGameService().read(toListing(broken), EGameReading.REPLACE, quiet);

      expect(report?.data).toBeNull();
      expect(report?.problems.every(problem => problem.code === EGameProblemCode.INVALID_FONT_DATA && problem.path === "data/fonts.dat")).toBe(true);
      expect(report?.problems.length).toBeGreaterThan(0);
      expect(report?.sheets).toBe(EFontDictionaryKind.MODIFIED);
    });

    it("should check each library by what it holds, and say which the game would refuse", async () => {
      const broken = new Map(FILES).set("models/txd/LD_TEST.txd", Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]));
      const { report } = await createGameService().read(toListing(broken), EGameReading.REPLACE, quiet);

      expect(report?.problems).toHaveLength(1);
      expect(report?.problems[0]).toMatchObject({ code: EGameProblemCode.INVALID_DICTIONARY, path: "models/txd/ld_test.txd" });
      expect(report?.data).toEqual(TEST_FONT_DATA);
    });

    it("should go on from memory, and say why, when the browser has no room to keep the files", async () => {
      fake.full = true;

      const service = createGameService();
      const { report } = await service.read(toListing(FILES), EGameReading.REPLACE, quiet);
      const bundle = await service.textures({ sheets: [EFontSheet.FONT1], sprites: [sprite("LD_TEST", "chit")], buttons: [] });

      expect(report?.unkept).toMatch(/The storage of this browser is full\./);
      expect(report?.data).toEqual(TEST_FONT_DATA);
      expect(bundle.sheets).toHaveLength(1);
      expect(bundle.sprites).toHaveLength(1);
    });
  });

  describe("the models", () => {
    /**
     * @description
     * Read a folder with models, or something more of it
     *
     * @param service - The service to read it with
     * @param files - The files of the folder
     * @param reading - Whether they take the place of what is kept
     * @returns A promise that settles with what is known of the game
     */
    async function readModels(service: IGameService, files: ReadonlyMap<string, Uint8Array<ArrayBuffer>> = MODEL_FILES, reading: TGameReading = EGameReading.REPLACE): Promise<IGameReport> {
      const { report } = await service.read(toListing(files), reading, quiet);

      return report ?? expect.unreachable("The folder gave nothing");
    }

    it("should be told of with the rest: what the folder has of them, and that the archives can be read", async () => {
      const report = await readModels(createGameService());
      const models = report.parts.find(part => part.part === EGamePart.MODELS);

      expect(report.archives).toBe(EArchiveReach.AT_HAND);
      expect(models?.message).toBeNull();
      expect(models?.found).toEqual(expect.arrayContaining(["models/gta3.img", "samp/SAMP.img", "data/handling.cfg", "anim/ped.ifp"]));
    });

    it("should have the files that say what they are and how they stand kept, and never an archive", async () => {
      const report = await readModels(createGameService());
      const keys = [...fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.keys()].map(String);

      expect(keys).toEqual(expect.arrayContaining(["file:data/gta.dat", "file:data/maps/town.ide", "file:data/handling.cfg", "file:data/animgrp.dat", "file:anim/ped.ifp", "file:samp/samp.ide"]));
      expect(keys.filter(key => key.includes(".img"))).toEqual([]);
      expect(report.problems).toEqual([]);
    });

    it("should be read as one step after the rest, however many files say what they are", async () => {
      const progress: Array<IGameProgress> = [];

      await createGameService().read(toListing(MODEL_FILES), EGameReading.REPLACE, step => progress.push(step));

      expect(progress.at(-2)?.path).toBe("data/gta.dat");
      expect(progress.at(-2)?.done).toBe((progress.at(-1)?.total ?? 0) - 1);
      expect(progress.at(-1)?.done).toBe(progress.at(-1)?.total);
    });

    it("should be out of reach on a later visit, and still told of as found", async () => {
      await readModels(createGameService());

      const restored = await createGameService().restore();

      expect(restored?.archives).toBe(EArchiveReach.AWAY);
      expect(restored?.parts.find(part => part.part === EGamePart.MODELS)?.found).toContain("models/gta3.img");
    });

    it("should be said not to be read yet after a reading by an editor that did not look for them", async () => {
      await createRead();

      const store = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!;
      const { archives: _, ...old } = store.get("index") as IGameIndex;

      store.set("index", old);

      const restored = await createGameService().restore();

      expect(restored?.archives).toBe(EArchiveReach.UNREAD);
      expect(restored?.parts.find(part => part.part === EGamePart.MODELS)?.message).toBe(MODELS_UNREAD);
    });

    it("should be none for a folder without archives", async () => {
      const report = await readModels(createGameService(), FILES);

      expect(report.archives).toBe(EArchiveReach.NONE);
      expect(report.parts.find(part => part.part === EGamePart.MODELS)?.message).toMatch(/^models\/gta3\.img/);
    });

    it("should stay at hand when a library is added by itself, and go with a folder that is given again without them", async () => {
      const service = createGameService();

      await readModels(service);

      const added = await readModels(service, new Map([["LD_MORE.txd", FILES.get("models/hud.txd")!]]), EGameReading.REFRESH);
      const without = await readModels(service, new Map(Array.from(MODEL_FILES).filter(([path]) => !path.endsWith(".img"))), EGameReading.REFRESH);

      expect(added.archives).toBe(EArchiveReach.AT_HAND);
      expect(added.libraries.map(library => library.name)).toContain("LD_MORE");
      expect(without.archives).toBe(EArchiveReach.NONE);
    });

    it("should be enough for a folder that has nothing else the editor reads", async () => {
      const report = await readModels(createGameService(), new Map([["data/peds.ide", MODEL_FILES.get("data/peds.ide")!], ["models/gta3.img", MODEL_FILES.get("models/gta3.img")!]]));

      expect(report.archives).toBe(EArchiveReach.AT_HAND);
    });

    it("should be within reach again once the folder is handed over, with nothing read of it", async () => {
      await readModels(createGameService());

      const service = createGameService();

      await service.restore();

      const writes = fake.writes;
      const report = await service.attach(toListing(MODEL_FILES));

      expect(report?.archives).toBe(EArchiveReach.AT_HAND);
      expect(report?.readAt).toBe((await createGameService().restore())?.readAt);
      expect(fake.writes).toBe(writes);
    });

    it("should stay out of reach when what is handed over has no archive, or when nothing is known of the game", async () => {
      expect(await createGameService().attach(toListing(MODEL_FILES))).toBeNull();

      const service = createGameService();

      await readModels(createGameService());
      await service.restore();

      expect(await service.attach(toListing(FILES))).toBeNull();
    });
  });

  describe("a model preview", () => {
    /**
     * @description
     * Create a service that has read the folder of the tests with its models
     *
     * @returns A promise that settles with the service
     */
    async function createWithModels(): Promise<IGameService> {
      const service = createGameService(() => 1000);

      await service.read(toListing(MODEL_FILES), EGameReading.REPLACE, quiet);

      return service;
    }

    it("should be the picture the packages render of the folder, for every kind of model", async () => {
      const service = await createWithModels();
      const folder = findGameFolder(toListing(MODEL_FILES).map(toGameFile));

      for (const model of [7, 346, 411, 1500, 18632]) {
        const command = createPreviewCommand(model, { rotation: { x: -20, y: 0, z: -45 }, vehicleColors: [3, 1] });
        const answer = await service.preview(command);

        expect(answer).toMatchObject({ lack: null, reasons: [] });
        expect(answer.picture?.pixels).toEqual((await loadPreview(folder, command)).picture?.pixels);
      }
    });

    it("should be another picture for another rotation, zoom, color and background, with nothing said of any", async () => {
      const service = await createWithModels();
      const looks = [{}, { rotation: { x: 0, y: 0, z: 30 } }, { zoom: 2 }, { vehicleColors: [3, 1] as const }];
      const answers = [];

      for (const look of looks) {
        answers.push(await service.preview(createPreviewCommand(411, look)));
      }

      answers.push(await service.preview(createPreviewCommand(411, {}, "a", 0xFF0000FF)));

      expect(answers.flatMap(answer => answer.reasons)).toEqual([]);
      expect(new Set(answers.map(answer => answer.picture?.pixels.join())).size).toBe(5);
    });

    it("should say that the folder has to be brought back for a model that was never shown, and show it once it was", async () => {
      await createWithModels();

      const service = createGameService();

      await service.restore();

      const away = await service.preview(createPreviewCommand(411));

      await service.attach(toListing(MODEL_FILES));

      const back = await service.preview(createPreviewCommand(411));

      expect(away).toMatchObject({ picture: null, lack: EPreviewLack.AWAY });
      expect(back).toMatchObject({ lack: null, reasons: [] });
      expect(back.picture).not.toBeNull();
    });

    it("should say what an archive does not have", async () => {
      const service = createGameService();
      const files = new Map(MODEL_FILES).set("models/gta3.img", buildArchive({ "readme.dff": Uint8Array.from([1]) }));

      await service.read(toListing(files), EGameReading.REPLACE, quiet);

      expect(await service.preview(createPreviewCommand(411))).toEqual({ picture: null, lack: EPreviewLack.MISSING, reasons: ["infernus.dff is in none of the archives of the game folder."] });
    });

    it("should be nothing while nothing is known of the game", async () => {
      expect(await createGameService().preview(createPreviewCommand(411))).toEqual({ picture: null, lack: null, reasons: [] });
    });

    it("should show on a later visit with no folder once the models of the document were kept, and no other model", async () => {
      const service = await createWithModels();
      const command = createPreviewCommand(411, { vehicleColors: [3, 1] });
      const { picture } = await service.preview(command);

      await service.preview(createPreviewCommand(400));

      expect(await service.keep([411], [])).toBeNull();

      const later = createGameService();

      await later.restore();

      expect(await later.preview(command)).toEqual({ picture, lack: null, reasons: [] });
      expect(await later.preview(createPreviewCommand(400))).toMatchObject({ picture: null, lack: EPreviewLack.AWAY });
    });

    it("should keep the models of one document after those of another, the bounds of the objects once, and nothing twice", async () => {
      const service = await createWithModels();
      const paths = (): Array<string> => (fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.get("index") as IGameIndex).files.map(file => file.path).filter(path => path.includes(".img/"));

      await service.preview(createPreviewCommand(1500));
      await service.keep([1500], []);

      const first = paths();
      const { writes } = fake;

      await service.keep([1500], []);
      expect(fake.writes).toBe(writes);

      await service.preview(createPreviewCommand(411));
      await service.keep([411], []);

      expect(first).toEqual(expect.arrayContaining(["models/gta3.img/test_crate.dff", "models/gta3.img/test_crates.txd", "models/gta3.img/bounds-of-every-model.col"]));
      expect(paths()).toEqual([...first, "models/gta3.img/infernus.dff", "models/gta3.img/infernus.txd"]);
      expect((await service.preview(createPreviewCommand(1500))).lack).toBeNull();
    });

    it("should give a small picture of a model that is only looked at, and have nothing of it kept", async () => {
      const service = await createWithModels();
      const command = createPreviewCommand(411);

      await service.preview(createPreviewCommand(400));

      const portrait = await service.portrait(command, 64);

      expect(portrait).toMatchObject({ width: 64, height: 64 });
      expect(await service.portrait(createPreviewCommand(613), 64)).toBeNull();
      expect(await createGameService().portrait(command, 64)).toBeNull();

      await service.keep([411, 400], []);

      const { files } = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.get("index") as IGameIndex;

      expect(files.map(file => file.path).filter(path => path.includes(".img/"))).toEqual(["models/gta3.img/landstal.dff", "models/gta3.img/landstal.txd"]);
    });

    it("should have the icon of a weapon kept that a sprite names", async () => {
      const service = await createWithModels();
      const needs = { sheets: [], sprites: [sprite("colt45", "colt45icon")], buttons: [] };

      expect((await service.textures(needs)).sprites).toHaveLength(1);
      await service.keep([], ["colt45"]);

      const later = createGameService();

      await later.restore();

      expect((await later.textures(needs)).sprites).toHaveLength(1);
    });

    it("should tell which of the kept files are of no model that is used, whatever its dictionary is shared with", async () => {
      const service = await createWithModels();

      await service.preview(createPreviewCommand(1500));
      await service.preview(createPreviewCommand(411));
      await service.keep([411, 1500], []);

      expect((await service.unused([411, 1500], []))).toEqual([]);
      expect((await service.unused([1500], []))?.map(file => file.path)).toEqual(["models/gta3.img/infernus.dff", "models/gta3.img/infernus.txd"]);
      expect((await service.unused([], []))?.map(file => file.path)).toEqual([
        "models/gta3.img/test_crate.dff",
        "models/gta3.img/test_crates.txd",
        "models/gta3.img/infernus.dff",
        "models/gta3.img/infernus.txd",
      ]);
      expect(await createGameService().unused([], [])).toBeNull();
    });

    it("should let go of files that are kept, and read them from the folder again when they are needed", async () => {
      const service = await createWithModels();
      const command = createPreviewCommand(411);

      await service.preview(command);
      await service.keep([411], []);

      const { files } = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.get("index") as IGameIndex;
      const tally = await service.drop(["models/gta3.img/infernus.dff", "models/gta3.img/infernus.txd"]);
      const later = createGameService();

      expect(tally.files).toBe(files.length - 2);
      expect((await later.restore())?.files).toBe(tally.files);
      expect(await later.preview(command)).toMatchObject({ picture: null, lack: EPreviewLack.AWAY });
      expect((await service.preview(command)).picture).not.toBeNull();
    });

    it("should be read from the archive again when the browser lost what it kept of it, and ask for the folder when that is away", async () => {
      const service = await createWithModels();
      const command = createPreviewCommand(411);
      const store = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!;

      await service.preview(command);
      await service.keep([411], []);
      store.delete("file:models/gta3.img/infernus.dff");

      const later = createGameService();

      await later.restore();

      const away = await later.preview(command);

      expect(away).toMatchObject({ picture: null, lack: EPreviewLack.AWAY });
      expect(away.reasons[0]).toContain("is not kept in this browser, and your game folder is out of reach.");
      expect((store.get("index") as IGameIndex).files.map(file => file.path)).not.toContain("models/gta3.img/infernus.dff");

      await later.attach(toListing(MODEL_FILES));
      expect((await later.preview(command)).picture).not.toBeNull();
      await later.keep([411], []);
      expect(store.has("file:models/gta3.img/infernus.dff")).toBe(true);
    });

    it("should ask for the folder to be read again when the browser lost a file every model of its kind goes by", async () => {
      await createWithModels();
      fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.delete("file:data/vehicles.ide");

      const later = createGameService();

      await later.restore();
      await later.attach(toListing(MODEL_FILES));

      const answer = await later.preview(createPreviewCommand(411));

      expect(answer.unreadable?.map(problem => problem.path?.toLowerCase())).toContain("data/vehicles.ide");
      expect(answer).toMatchObject({ picture: null, lack: EPreviewLack.AWAY });
    });

    it("should say why when the browser does not let go of files", async () => {
      const service = await createWithModels();

      fake.full = true;

      await expect(service.drop(["models/hud.txd"])).rejects.toThrow("The storage of this browser is full.");
    });

    it("should say why when the browser has no room to keep them, and go on", async () => {
      const service = await createWithModels();

      await service.preview(createPreviewCommand(411));
      fake.full = true;

      expect(await service.keep([411], [])).toMatch(/The storage of this browser is full\./);
      expect((await service.preview(createPreviewCommand(411))).lack).toBeNull();
      expect(await createGameService().keep([411], [])).toBeNull();
    });

    it("should stay as they were kept when the folder is read again", async () => {
      const service = await createWithModels();

      await service.preview(createPreviewCommand(411));
      await service.keep([411], []);

      const { changed } = await service.read(toListing(MODEL_FILES), EGameReading.REFRESH, quiet);
      const later = createGameService();

      await later.restore();

      expect(changed).toEqual([]);
      expect((await later.preview(createPreviewCommand(411))).lack).toBeNull();
    });

    it("should give the names the definition files have for the models, with or without the folder", async () => {
      await createWithModels();

      const service = createGameService();
      const none = await service.names();

      await service.restore();

      const { ids, names } = await service.names();
      const known = new Map(names.split("\n").map((name, index) => [ids[index], name]));

      expect(none.ids).toHaveLength(0);
      expect(known.get(1500)).toBe("test_crate");
      expect(known.get(411)).toBe("infernus");
      expect(known.size).toBe(ids.length);
    });
  });

  describe("a custom model", () => {
    const SHAPE = { name: "chair.dff", file: new Blob([buildModel({ texture: "logo", colors: [[255, 255, 255, 255], [250, 250, 250, 255], [240, 240, 240, 255]] })]) };
    const TEXTURES = { name: "chair.txd", file: new Blob([buildTexture("logo", [0, 200, 0, 255], [0, 100, 0, 255])]) };

    /**
     * @description
     * Create a service that has read the folder of the tests with its models, and give it a custom model
     *
     * @param custom - The number of the model and that of its base
     * @returns A promise that settles with the service and what taking the model in came to
     */
    async function take(custom: ICustomModel = { model: -2000, base: 1500 }): Promise<readonly [service: IGameService, taking: ICustomTaking]> {
      const service = createGameService(() => 1000);

      await service.read(toListing(MODEL_FILES), EGameReading.REPLACE, quiet);

      return [service, await service.takeCustom(custom, SHAPE, TEXTURES)];
    }

    it("should be drawn once it was taken in, and be named by its files", async () => {
      const [service, { entry, problems }] = await take();
      const answer = await service.preview(createPreviewCommand(-2000));

      expect(problems).toEqual([]);
      expect(entry).toMatchObject({ model: -2000, base: 1500, shape: { name: "chair.dff", size: SHAPE.file.size }, textures: { name: "chair.txd", size: TEXTURES.file.size } });
      expect(answer).toMatchObject({ lack: null, reasons: [] });
      expect(answer.picture?.pixels.slice((128 * 256 + 128) * 4, (128 * 256 + 128) * 4 + 2)).not.toEqual(Uint8Array.from([0, 0]));
    });

    it("should have its dictionary be a library a sprite can name", async () => {
      const [service] = await take();
      const bundle = await service.textures({ sheets: [], sprites: [sprite("mdl-2000", "logo")], buttons: [] });

      expect((await service.library("mdl-2000")).textures.map(texture => texture.name)).toEqual(["logo"]);
      expect(bundle.sprites.map(([key]) => key)).toEqual(["mdl-2000:logo"]);
    });

    it("should be there on a later visit for a project that names it, before the game is known or after, with no folder", async () => {
      const [service, { entry }] = await take();
      const [before, after] = [createGameService(), createGameService()];

      await service.preview(createPreviewCommand(-2000));
      await service.keep([-2000], []);
      await before.customs([entry!]);
      await before.restore();
      await after.restore();

      expect(await after.customs([entry!])).toEqual([{ model: -2000, isMissing: false, problem: null }]);
      expect(await before.preview(createPreviewCommand(-2000))).toMatchObject({ lack: null, reasons: [] });
      expect(await after.preview(createPreviewCommand(-2000))).toMatchObject({ lack: null, reasons: [] });
    });

    it("should show its textures to pick a sprite from with no game known", async () => {
      const service = createGameService();

      await service.takeCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES);

      expect((await service.library("mdl-2000")).textures).toHaveLength(1);
      expect(await service.thumbnail("mdl-2000", "logo", 64)).not.toBeNull();
    });

    it("should be gone with the project it is of", async () => {
      const [service] = await take();

      await service.customs([]);

      expect((await service.preview(createPreviewCommand(-2000))).reasons).toEqual(["The project has no custom model -2000. The game shows a placeholder for a model it does not have."]);
      expect((await service.library("mdl-2000")).textures).toEqual([]);
    });

    it("should be drawn again once it is given back, where a placeholder was drawn for its number meanwhile", async () => {
      const [service, { entry }] = await take();
      const { picture } = await service.preview(createPreviewCommand(-2000));

      await service.customs([]);
      await service.preview(createPreviewCommand(-2000));
      await service.customs([entry!]);

      // A list that shows it reads it first, and holds on to nothing.
      expect(await service.portrait(createPreviewCommand(-2000), 64)).not.toBeNull();

      const answer = await service.preview(createPreviewCommand(-2000));

      expect(answer.reasons).toEqual([]);
      expect(answer.picture?.pixels).toEqual(picture?.pixels);
    });

    it("should be said to be missing where the browser does not have its files", async () => {
      const [service, { entry }] = await take();

      fake.databases.get(DATABASE_NAME)!.get(CUSTOMS_STORE)!.clear();
      await service.customs([]);

      expect(await service.customs([entry!])).toEqual([{ model: -2000, isMissing: true, problem: null }]);
      expect((await service.preview(createPreviewCommand(-2000))).reasons[0]).toMatch(/^The files of custom model -2000 are not in this browser\./);
    });

    it("should say what is wrong with a file the game would refuse, and take nothing in", async () => {
      const service = createGameService();
      const swapped = await service.takeCustom({ model: -2000, base: 1500 }, { name: "chair.dff", file: TEXTURES.file }, { name: "chair.txd", file: SHAPE.file });

      expect(swapped.entry).toBeNull();
      expect(swapped.problems).toHaveLength(2);
      expect(swapped.problems[0]).toMatch(/^The model file of custom model -2000 is not one the game reads\./);
      expect(fake.databases.get(DATABASE_NAME)?.get(CUSTOMS_STORE)?.size ?? 0).toBe(0);
    });

    it("should say what is wrong with its numbers: one no server can give, and a base the client makes no model from", async () => {
      expect((await take({ model: 411, base: 1500 }))[1].problems[0]).toMatch(/^411 is not the number of a custom model\./);
      expect((await take({ model: -2000, base: 411 }))[1].problems).toEqual(["infernus (411) is no object of the map. A custom object has to be based on one, and a vehicle, a weapon or a skin is none."]);
      expect((await take({ model: 20001, base: 1500 }))[1].problems).toEqual(["test_crate (1500) is no skin. A custom skin has to be based on one, whose animations it takes."]);
      expect((await take({ model: 20001, base: 7 }))[1].entry).not.toBeNull();
    });

    it("should be taken in without a word on its base while nothing says which model each number is", async () => {
      const taking = await createGameService().takeCustom({ model: -2000, base: 411 }, SHAPE, TEXTURES);

      expect(taking.entry?.base).toBe(411);
    });

    it("should be known until the window is closed when the browser cannot keep its files, which is said", async () => {
      const service = createGameService();

      await service.read(toListing(MODEL_FILES), EGameReading.REPLACE, quiet);
      fake.full = true;

      const { entry, problems } = await service.takeCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES);

      expect(entry).not.toBeNull();
      expect(problems[0]).toMatch(/^Its files could not be kept\. The storage of this browser is full\./);
      expect((await service.preview(createPreviewCommand(-2000))).reasons).toEqual([]);
    });

    it("should give way to another under its number, and leave the others", async () => {
      const [service] = await take();
      const { picture } = await service.preview(createPreviewCommand(-2000));

      await service.takeCustom({ model: -2001, base: 1500 }, SHAPE, TEXTURES);
      await service.takeCustom({ model: -2000, base: 1500 }, SHAPE, { name: "other.txd", file: new Blob([buildTexture("logo", [200, 0, 0, 255], [100, 0, 0, 255])]) });

      expect((await service.preview(createPreviewCommand(-2000))).picture?.pixels).not.toEqual(picture?.pixels);
      expect((await service.preview(createPreviewCommand(-2001))).picture?.pixels).toEqual(picture?.pixels);
    });

    it("should stay when another game folder is read, and not be kept with the game", async () => {
      const [service] = await take();

      await service.preview(createPreviewCommand(-2000));
      await service.keep([-2000], []);
      await service.read(toListing(MODEL_FILES), EGameReading.REPLACE, quiet);

      const { files } = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.get("index") as IGameIndex;

      expect((await service.preview(createPreviewCommand(-2000))).reasons).toEqual([]);
      expect(files.some(file => file.path.startsWith("custom/"))).toBe(false);
    });
  });

  describe("a later visit", () => {
    it("should start from what the browser kept, with no folder", async () => {
      const { report } = await createGameService(() => 1000).read(toListing(FILES), EGameReading.REPLACE, quiet);
      const restored = await createGameService(() => 9999).restore();

      expect(restored).toEqual(report);
    });

    it("should know nothing while the browser keeps nothing of the game", async () => {
      expect(await createGameService().restore()).toBeNull();
    });

    it("should know nothing in a browser that keeps nothing at all", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect(await createGameService().restore()).toBeNull();
    });

    it("should tell again what was wrong with a library as it was read, without reading the library again", async () => {
      const broken = new Map(FILES).set("models/txd/LD_TEST.txd", Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]));

      await createGameService().read(toListing(broken), EGameReading.REPLACE, quiet);

      const restored = await createGameService().restore();

      expect(restored?.problems[0]).toMatchObject({ code: EGameProblemCode.INVALID_DICTIONARY, path: "models/txd/ld_test.txd" });
    });

    it("should read a sprite library from the browser the first time a sprite names it, though no folder is there", async () => {
      await createRead();

      const service = createGameService();

      await service.restore();

      const bundle = await service.textures({ sheets: [], sprites: [sprite("LD_TEST", "chit"), sprite("hud", "radardisc")], buttons: [] });

      expect(bundle.problems).toEqual([]);
      expect(bundle.sprites.map(([key]) => key)).toEqual(["LD_TEST:chit", "hud:radardisc"]);
    });

    it("should not read a file whose bytes are no longer what was kept, and say so", async () => {
      await createRead();

      const store = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!;
      const kept = store.get("file:models/hud.txd") as { files: Array<{ bytes: Uint8Array }> };

      kept.files[0]!.bytes[40] = (kept.files[0]!.bytes[40] ?? 0) + 1;

      const service = createGameService();

      await service.restore();

      const bundle = await service.textures({ sheets: [], sprites: [sprite("hud", "radardisc")], buttons: [] });

      expect(bundle.sprites).toEqual([]);
      expect(bundle.problems[0]?.code).toBe(EGameProblemCode.UNREADABLE_FILE);
      expect(bundle.problems[0]?.message).toMatch(/was damaged while it was kept/);
    });

    it("should say that a file the browser no longer keeps is gone", async () => {
      await createRead();
      fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.delete("file:models/hud.txd");

      const service = createGameService();

      await service.restore();

      const bundle = await service.textures({ sheets: [], sprites: [sprite("hud", "radardisc")], buttons: [] });

      expect(bundle.problems[0]?.message).toMatch(/This browser no longer keeps it\./);
    });

    it("should lay text out with the stand-in widths, and say why, when the kept fonts.dat is gone", async () => {
      await createRead();
      fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.delete("file:data/fonts.dat");

      const restored = await createGameService().restore();

      expect(restored?.data).toBeNull();
      expect(restored?.problems[0]).toMatchObject({ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat" });
    });
  });

  describe("textures", () => {
    it("should read the sheets, the sprites and the buttons a screen needs, decoded", async () => {
      const service = await createRead();
      const bundle = await service.textures({ sheets: [EFontSheet.FONT1, EFontSheet.FONT2], sprites: [sprite("hud", "radardisc"), sprite("LD_TEST", "glow")], buttons: [EButton.UP] });
      const sprites = new Map(bundle.sprites);

      expect(bundle.problems).toEqual([]);
      expect(bundle.sheets.map(([name, sheet]) => [name, sheet.width, sheet.alpha.length])).toEqual([[EFontSheet.FONT1, 128, 128 * 128], [EFontSheet.FONT2, 128, 128 * 128]]);
      expect(sprites.get("hud:radardisc")).toMatchObject({ width: 16, height: 16, hasAlpha: false });
      expect(sprites.get("LD_TEST:glow")).toMatchObject({ width: 16, height: 16, hasAlpha: true });
      expect(Array.from(sprites.get("hud:radardisc")!.pixels.slice(0, 4))).toEqual([41, 162, 90, 255]);
      expect(bundle.buttons.map(([button, picture]) => [button, picture.width])).toEqual([[EButton.UP, 8]]);
    });

    it("should say which texture a library does not have, and which library the folder does not have", async () => {
      const service = await createRead();
      const bundle = await service.textures({ sheets: [], sprites: [sprite("hud", "nothing"), sprite("ld_none", "title")], buttons: [] });

      expect(bundle.sprites).toEqual([]);
      expect(bundle.problems.map(problem => problem.code)).toEqual([EGameProblemCode.MISSING_TEXTURE, EGameProblemCode.MISSING_FILE]);
    });

    it("should give a texture again when it is asked for again", async () => {
      const service = await createRead();
      const needs = { sheets: [EFontSheet.FONT2], sprites: [sprite("hud", "radardisc")], buttons: [] };
      const first = await service.textures(needs);
      const second = await service.textures(needs);

      expect(second).toEqual(first);
    });

    it("should give nothing while nothing is known of the game", async () => {
      expect(await createGameService().textures({ sheets: [EFontSheet.FONT1], sprites: [sprite("hud", "radardisc")], buttons: [EButton.UP] })).toEqual({ sheets: [], sprites: [], buttons: [], problems: [] });
    });
  });

  describe("a library", () => {
    it("should list its textures by their names and their sizes, with nothing decoded", async () => {
      const listing = await (await createRead()).library("LD_TEST");

      expect(listing.problems).toEqual([]);
      expect(listing.textures).toEqual([
        { name: "white", width: 8, height: 8, hasAlpha: false },
        { name: "chit", width: 32, height: 32, hasAlpha: true },
        { name: "glow", width: 16, height: 16, hasAlpha: true },
      ]);
    });

    it("should say why a library cannot be listed", async () => {
      const listing = await (await createRead()).library("ld_none");

      expect(listing.textures).toEqual([]);
      expect(listing.problems[0]?.code).toBe(EGameProblemCode.MISSING_FILE);
    });

    it("should list nothing while nothing is known of the game", async () => {
      expect((await createGameService().library("hud")).textures).toEqual([]);
    });

    it("should make a small version of one of its textures, and none of a texture it does not have", async () => {
      const service = await createRead();
      const thumbnail = await service.thumbnail("LD_TEST", "chit", 8);

      expect(thumbnail).toMatchObject({ width: 8, height: 8 });
      expect(thumbnail?.pixels).toHaveLength(8 * 8 * 4);
      expect(await service.thumbnail("LD_TEST", "nothing", 8)).toBeNull();
      expect(await createGameService().thumbnail("LD_TEST", "chit", 8)).toBeNull();
    });
  });

  describe("reading the folder again", () => {
    it("should tell which files the folder now holds with other bytes, and take them in place of the ones that were kept", async () => {
      const service = await createRead();
      const repainted = new Map(FILES).set("models/hud.txd", buildDictionary([buildSprite("radardisc", 16, [250, 250, 250, 255], [10, 10, 10, 255])]));
      const read = await service.read(toListing(repainted), EGameReading.REFRESH, quiet);
      const bundle = await service.textures({ sheets: [], sprites: [sprite("hud", "radardisc")], buttons: [] });

      expect(read.changed).toEqual(["models/hud.txd"]);
      expect(Array.from(bundle.sprites[0]![1].pixels.slice(0, 3))).toEqual([255, 251, 255]);
    });

    it("should tell that nothing changed when the folder holds what was kept, and write no file again", async () => {
      const service = await createRead();
      const store = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!;
      const before = store.get("file:models/hud.txd");
      const read = await service.read(toListing(FILES), EGameReading.REFRESH, quiet);

      expect(read.changed).toEqual([]);
      expect(read.report?.files).toBe(5);
      expect(store.get("file:models/hud.txd")).toBe(before);
    });

    it("should keep what the folder no longer has, and take in what it has that was not kept", async () => {
      const service = await createRead();
      const other = new Map([...FILES].filter(([path]) => path !== "models/hud.txd")).set("models/txd/LD_MORE.txd", buildDictionary([buildSprite("star", 8, [1, 2, 3, 255], [4, 5, 6, 255])]));
      const read = await service.read(toListing(other), EGameReading.REFRESH, quiet);

      expect(read.changed).toEqual([]);
      expect(read.added).toEqual(["models/txd/ld_more.txd"]);
      expect(read.report?.libraries.map(library => library.name)).toEqual(["fonts", "hud", "LD_MORE", "LD_TEST", "ps2btns"]);
      expect((await service.textures({ sheets: [], sprites: [sprite("hud", "radardisc"), sprite("LD_MORE", "star")], buttons: [] })).sprites).toHaveLength(2);
    });

    it("should go on telling which folder the files came from when one is handed over by itself", async () => {
      const service = await createRead();
      const file = new Map([["LD_MORE.txd", buildDictionary([buildSprite("star", 8, [1, 2, 3, 255], [4, 5, 6, 255])])]]);
      const read = await service.read(toListing(file, ""), EGameReading.REFRESH, quiet);

      expect(read.added).toEqual(["models/txd/ld_more.txd"]);
      expect(read.report?.root).toBe("GTA San Andreas");
      expect(read.report?.files).toBe(6);

      // The libraries that were kept go on being called as their own files are, in capitals.
      expect(read.report?.libraries.map(library => library.name)).toEqual(["fonts", "hud", "LD_MORE", "LD_TEST", "ps2btns"]);
    });

    it("should take the place of everything when the files are not read over what was kept", async () => {
      const service = await createRead();
      const fonts = new Map([...FILES].filter(([path]) => path.includes("fonts")));
      const read = await service.read(toListing(fonts), EGameReading.REPLACE, quiet);

      expect(read.report?.files).toBe(2);
      expect(read.report?.libraries.map(library => library.name)).toEqual(["fonts"]);
      expect([...fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.keys()].toSorted()).toEqual(["file:data/fonts.dat", "file:models/fonts.txd", "index"]);
    });

    it("should keep every file once the browser has room again, where it kept none of the reading before", async () => {
      fake.late = true;

      const service = await createRead();

      fake.late = false;

      const read = await service.read(toListing(FILES), EGameReading.REFRESH, quiet);
      const later = createGameService();

      expect(read.changed).toEqual([]);
      expect(read.report?.unkept).toBeNull();
      expect((await later.restore())?.files).toBe(5);
      expect((await later.textures({ sheets: [EFontSheet.FONT1], sprites: [sprite("hud", "radardisc")], buttons: [] })).problems).toEqual([]);
    });

    it("should leave nothing in the browser of a game that was kept before one it had no room for", async () => {
      const service = createGameService();
      const fonts = new Map([...FILES].filter(([path]) => path.includes("fonts")));

      await service.read(toListing(FILES), EGameReading.REPLACE, quiet);
      fake.full = true;
      await service.read(toListing(fonts), EGameReading.REPLACE, quiet);
      fake.full = false;
      await service.read(toListing(fonts), EGameReading.REFRESH, quiet);

      expect([...fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.keys()].toSorted()).toEqual(["file:data/fonts.dat", "file:models/fonts.txd", "index"]);
    });

    it("should keep a file anew that was damaged while it was kept, though the folder has it as it was", async () => {
      const service = await createRead();
      const store = fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!;

      store.set("file:models/hud.txd", { version: 1, files: [] });
      await service.read(toListing(FILES), EGameReading.REFRESH, quiet);

      const later = createGameService();

      await later.restore();

      expect((await later.textures({ sheets: [], sprites: [sprite("hud", "radardisc")], buttons: [] })).sprites).toHaveLength(1);
    });

    it("should read a folder as the first when nothing was kept to hold it against", async () => {
      const read = await createGameService().read(toListing(FILES), EGameReading.REFRESH, quiet);

      expect(read.changed).toEqual([]);
      expect(read.report?.files).toBe(5);
    });
  });

  describe("forgetting", () => {
    it("should take the files out of the browser, and know nothing of the game", async () => {
      const service = await createRead();

      await service.forget();

      expect(fake.databases.get(DATABASE_NAME)?.get(GAME_STORE)?.size).toBe(0);
      expect(await service.restore()).toBeNull();
      expect((await service.textures({ sheets: [EFontSheet.FONT1], sprites: [], buttons: [] })).sheets).toEqual([]);
    });

    it("should know nothing of a game another window took out of the browser, once it starts from what is kept again", async () => {
      const service = await createRead();

      await createGameService().forget();

      expect(await service.restore()).toBeNull();
      expect((await service.textures({ sheets: [EFontSheet.FONT1], sprites: [], buttons: [] })).sheets).toEqual([]);
    });

    it("should fail when the browser does not let go of the files, and go on knowing the game", async () => {
      const service = await createRead();

      fake.late = true;

      await expect(service.forget()).rejects.toThrow();
      expect((await service.textures({ sheets: [EFontSheet.FONT1], sprites: [], buttons: [] })).sheets).toHaveLength(1);

      fake.late = false;

      expect((await service.restore())?.files).toBe(5);
    });

    it("should know nothing of a game the browser never kept, whose storage has nothing to let go of", async () => {
      fake.refused = new DOMException("The storage is turned off.", "SecurityError");

      const service = await createRead();

      await service.forget();

      expect((await service.textures({ sheets: [EFontSheet.FONT1], sprites: [], buttons: [] })).sheets).toEqual([]);
    });
  });
});
