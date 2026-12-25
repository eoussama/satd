import type { TReading } from "../builders/game.builder.ts";

import { EArchiveEntryKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE, EMPTY_GAME_MODELS } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { bindModels, findArchivePath, loadArchive, loadArchiveEntry, loadArchiveFile, toEntryPlace } from "../../src/helpers/archive.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { loadModel } from "../../src/helpers/model.helper.ts";
import { loadPreview } from "../../src/helpers/preview.helper.ts";
import { buildPreview } from "../builders/command.builder.ts";
import { buildGame } from "../builders/game.builder.ts";



const { MODEL, DICTIONARY } = EArchiveEntryKind;

describe("loadArchive", () => {
  it("should list the files of an archive by their names in capitals", async () => {
    const { archive, problems } = await loadArchive(buildGame(), "models/gta_int.img");

    expect(Array.from(archive.entries.keys())).toEqual(["SKATE.ifp", "ROOMS.col"]);
    expect(archive.entries.get("SKATE.ifp")).toMatchObject({ name: "skate", kind: "ifp" });
    expect(problems).toEqual([]);
  });

  it("should read the directory of an archive alone, and once", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadArchive(folder, "models/gta3.img");
    const count = readings.length;
    const second = await loadArchive(folder, "MODELS/GTA3.IMG", first.cache);

    expect(readings.reduce((sum, [,, length]) => sum + length, 0)).toBeLessThan(1000);
    expect(readings.length).toBe(count);
    expect(second.archive).toBe(first.archive);
    expect(second.cache).toBe(first.cache);
  });

  it("should keep the first of two files of one name, as the game does", async () => {
    const { archive } = await loadArchive(buildGame({ "SAMP/CUSTOM.img": { "a.dff": new Uint8Array(3000), "A.DFF": new Uint8Array(1), "a.txd": new Uint8Array(1) } }), "SAMP/CUSTOM.img");

    expect(archive.entries.size).toBe(2);
    expect(archive.entries.get("A.dff")).toMatchObject({ name: "a", size: 4096 });
  });

  it("should hold nothing for an archive the folder does not have, and for any with no folder", async () => {
    for (const loaded of [await loadArchive(buildGame(), "models/cutscene.img"), await loadArchive(null, "models/gta3.img")]) {
      expect(loaded.archive.entries.size).toBe(0);
      expect(loaded.problems).toEqual([]);
    }
  });

  it("should say what is wrong with an archive the game does not read, each time and without reading it again", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({ "SAMP/SAMP.img": new Uint8Array(100) }, readings);
    const first = await loadArchive(folder, "SAMP/SAMP.img");
    const count = readings.length;
    const second = await loadArchive(folder, "SAMP/SAMP.img", first.cache);

    expect(first.archive.entries.size).toBe(0);
    expect(first.problems).toEqual([{ code: EGameProblemCode.INVALID_ARCHIVE, path: "SAMP/SAMP.img", message: "SAMP/SAMP.img is not an archive the game reads. The file is not an archive: it does not start with the characters VER2, at byte 0." }]);
    expect(second.problems).toEqual(first.problems);
    expect(readings.length).toBe(count);
  });

  it("should tell an archive that cannot be read from one that is none", async () => {
    const folder = buildGame();
    const files = new Map(folder.files).set("models/gta3.img", { path: "models/gta3.img", size: 9999, read: async () => Promise.reject(new Error("Gone")) });

    expect((await loadArchive({ ...folder, files }, "models/gta3.img")).problems[0]?.code).toBe(EGameProblemCode.UNREADABLE_FILE);
  });
});

describe("loadArchiveFile", () => {
  it("should take a file out of the archive that has it, by its name in any case", async () => {
    const loaded = await loadArchiveFile(buildGame(), "SAILOR", MODEL);

    expect(loaded.file?.path).toBe("models/gta3.img/sailor.dff");
    expect(loaded.file?.size).toBe(2048);
    expect(loaded.file?.hash).toBe(hashBytes(loaded.file?.bytes ?? new Uint8Array(0)));
    expect(loaded.cache.files.get("models/gta3.img/sailor.dff")).toBe(loaded.file);
    expect(loaded.problems).toEqual([]);
  });

  it("should look in the archives in the order the client has the game read them", async () => {
    const copy = { "same.dff": new Uint8Array(1) };
    const archives = ["SAMP/CUSTOM.img", "SAMP/SAMP.img", "models/gta3.img", "models/gta_int.img", "SAMP/SAMPCOL.img", "models/cutscene.img"];

    for (let index = 0; index < archives.length; index++) {
      const folder = buildGame(Object.fromEntries(archives.map((path, other) => [path, other < index ? {} : copy])));

      expect((await loadArchiveFile(folder, "same", MODEL)).file?.path).toBe(`${archives[index]?.toLowerCase()}/same.dff`);
    }
  });

  it("should ask for no byte of an archive but its directory and the file", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadArchiveFile(folder, "crate", MODEL);
    const before = readings.length;
    const second = await loadArchiveFile(folder, "crates", DICTIONARY, first.cache);

    expect(readings.slice(before)).toEqual([["models/gta3.img", expect.any(Number), 2048]]);
    expect(second.file?.size).toBe(2048);
  });

  it("should not take a file out again that was taken out before, with the folder or without it", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadArchiveFile(folder, "crate", MODEL);
    const count = readings.length;

    for (const from of [folder, null]) {
      const again = await loadArchiveFile(from, "CRATE", MODEL, first.cache);

      expect(again.file).toBe(first.file);
      expect(again.problems).toEqual([]);
    }

    expect(readings.length).toBe(count);
  });

  it("should say of a file that is in none of the archives, and of one that was not kept", async () => {
    expect(await loadArchiveFile(buildGame(), "ghost", MODEL)).toMatchObject({ file: null, problems: [{ code: EGameProblemCode.MISSING_FILE, path: "models/gta3.img", message: "ghost.dff is in none of the archives of the game folder." }] });
    expect(await loadArchiveFile(null, "ghost", DICTIONARY)).toMatchObject({ file: null, problems: [{ code: EGameProblemCode.MISSING_FILE, message: "ghost.txd was not kept, and there is no game folder to read it from." }] });
  });

  it("should say of an archive that could not be read when a file is not found, and not when it is", async () => {
    const folder = buildGame({ "SAMP/SAMP.img": new Uint8Array(100) });

    expect((await loadArchiveFile(folder, "ghost", MODEL)).problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_ARCHIVE, EGameProblemCode.MISSING_FILE]);
    expect((await loadArchiveFile(folder, "crate", MODEL)).problems).toEqual([]);
  });
});

describe("loadArchiveEntry", () => {
  const entry = { name: "crate", kind: MODEL, offset: 2 ** 40, size: 2048 };

  it("should say of an entry that lies beyond the end of its archive", async () => {
    const loaded = await loadArchiveEntry(buildGame(), "models/gta3.img", entry, EMPTY_GAME_CACHE);

    expect(loaded.file).toBeNull();
    expect(loaded.problems[0]).toMatchObject({ code: EGameProblemCode.UNREADABLE_FILE, path: "models/gta3.img", message: expect.stringContaining("crate.dff could not be read from models/gta3.img. ") });
  });

  it("should say of an archive that is not there", async () => {
    expect((await loadArchiveEntry(null, "models/gta3.img", entry, EMPTY_GAME_CACHE)).problems[0]?.message).toBe("crate.dff could not be read from models/gta3.img. The game folder does not have the archive.");
  });
});

describe("the place of a file of an archive", () => {
  it("should be that of the archive and the name of the file, in the form paths are compared in", () => {
    expect(toEntryPlace("SAMP/SAMP.img", "NoModelFile", MODEL)).toBe("samp/samp.img/nomodelfile.dff");
  });

  it("should tell which archive the file is of", () => {
    expect(findArchivePath("samp/samp.img/nomodelfile.dff")).toBe("SAMP/SAMP.img");
    expect(findArchivePath("samp/samp.img")).toBeNull();
    expect(findArchivePath("models/hud.txd")).toBeNull();
  });
});

describe("bindModels", () => {
  it("should leave what was made of the same folder as it is", async () => {
    const folder = buildGame();
    const { cache } = await loadModel(folder, 1500, EMPTY_GAME_CACHE);

    expect(bindModels(folder, cache)).toBe(cache);
  });

  it("should let go of what was made of another folder, and keep the files", async () => {
    const { cache } = await loadModel(buildGame(), 1500, EMPTY_GAME_CACHE);
    const other = buildGame();
    const bound = bindModels(other, cache);

    expect(bound.models).toEqual({ ...EMPTY_GAME_MODELS, folder: other });
    expect(bound.files).toBe(cache.files);
  });

  it("should keep what lacked nothing when it was made of the files that were kept, and let the rest be tried again", async () => {
    const folder = buildGame();
    const { cache: whole } = await loadPreview(folder, buildPreview(1500), (await loadPreview(folder, buildPreview(400))).cache);
    const { cache: kept } = await loadPreview(null, buildPreview(1500), { ...EMPTY_GAME_CACHE, files: whole.files });
    const { cache: more } = await loadPreview(null, buildPreview(400), kept);
    const { cache: lacking } = await loadPreview(null, buildPreview(335), more);
    const bound = bindModels(folder, lacking);

    expect(Array.from(lacking.models.models.keys())).toEqual([1500, 400, 335]);
    expect(Array.from(bound.models.models.keys())).toEqual([1500, 400]);
    expect(Array.from(bound.models.previews.values(), preview => preview.model)).toEqual([1500, 400]);
    expect(bound.models.definitions).toBe(lacking.models.definitions);
    expect(bound.models.vehicleTextures).toBe(lacking.models.vehicleTextures);
    expect(bound.models.folder).toBe(folder);
  });

  it("should keep nothing when the definition files were not all kept", async () => {
    const { cache } = await loadPreview(null, buildPreview(1500));

    expect(bindModels(buildGame(), cache).models.definitions).toBeNull();
  });

  it("should keep nothing when the folder brings definition files that were not kept, as one with SA-MP does", async () => {
    const plain = buildGame({ "SAMP/samp.ide": null, "SAMP/SAMP.img": null, "SAMP/SAMPCOL.img": null });
    const { cache } = await loadPreview(plain, buildPreview(1500));
    const { cache: kept } = await loadPreview(null, buildPreview(1500), { ...EMPTY_GAME_CACHE, files: cache.files });
    const { cache: lacking, picture } = await loadPreview(null, buildPreview(19000), kept);
    const folder = buildGame();

    expect(picture).toBeNull();
    expect(bindModels(plain, lacking).models.definitions).toBe(lacking.models.definitions);
    expect(bindModels(folder, lacking).models).toEqual({ ...EMPTY_GAME_MODELS, folder });
    expect((await loadPreview(folder, buildPreview(19000), lacking)).picture).not.toBeNull();
  });
});
