import type { IGameFile } from "../../src/types/game-file.type.ts";

import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { hasGameFile, loadGameFile, toSourceFile } from "../../src/helpers/file.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { buildFile } from "../builders/file.builder.ts";



/**
 * @description
 * The bytes of a file made up for the tests
 */
const BYTES = Uint8Array.from([10, 20, 30, 40, 50]);

describe("toSourceFile", () => {
  it("should give bytes the place, the size and the hash of a file of the game", () => {
    expect(toSourceFile("Data\\Fonts.dat", BYTES)).toEqual({ path: "data/fonts.dat", size: 5, hash: hashBytes(BYTES), bytes: BYTES });
  });

  it("should give bytes that are a part of a longer buffer a buffer of their own", () => {
    const file = toSourceFile("a", BYTES.subarray(1, 3));

    expect(file.bytes).toEqual(Uint8Array.from([20, 30]));
    expect(file.bytes.buffer.byteLength).toBe(2);
  });
});

describe("hasGameFile", () => {
  it("should tell whether the folder has a file or it was read before, whatever the case of its place", async () => {
    const folder = findGameFolder([buildFile("data/fonts.dat", BYTES)]);
    const { cache } = await loadGameFile(folder, "data/fonts.dat");

    expect(hasGameFile(folder, "DATA/fonts.dat", EMPTY_GAME_CACHE)).toBe(true);
    expect(hasGameFile(null, "data/Fonts.dat", cache)).toBe(true);
    expect(hasGameFile(folder, "data/other.dat", cache)).toBe(false);
    expect(hasGameFile(null, "data/fonts.dat", EMPTY_GAME_CACHE)).toBe(false);
  });
});

describe("loadGameFile", () => {
  it("should read a file of the game's folder, with its size and the hash of its bytes", async () => {
    const folder = findGameFolder([buildFile("Game/DATA/Fonts.dat", BYTES)]);
    const loaded = await loadGameFile(folder, "data/fonts.dat");

    expect(loaded.file).toEqual({ path: "data/fonts.dat", size: 5, hash: hashBytes(BYTES), bytes: BYTES });
    expect(loaded.problems).toEqual([]);
  });

  it("should find the file whatever the case of the place it is asked by", async () => {
    const folder = findGameFolder([buildFile("models/effectsPC.txd", BYTES)]);

    expect((await loadGameFile(folder, "models/effectsPC.txd")).file?.path).toBe("models/effectspc.txd");
    expect((await loadGameFile(folder, "MODELS\\EFFECTSPC.TXD")).file?.path).toBe("models/effectspc.txd");
  });

  it("should add the file to what was read of the game, and leave what it was given as it was", async () => {
    const folder = findGameFolder([buildFile("data/fonts.dat", BYTES), buildFile("models/fonts.txd", [1])]);
    const first = await loadGameFile(folder, "data/fonts.dat");
    const second = await loadGameFile(folder, "models/fonts.txd", first.cache);

    expect(Array.from(EMPTY_GAME_CACHE.files.keys())).toEqual([]);
    expect(Array.from(first.cache.files.keys())).toEqual(["data/fonts.dat"]);
    expect(Array.from(second.cache.files.keys())).toEqual(["data/fonts.dat", "models/fonts.txd"]);
    expect(second.cache.files.get("data/fonts.dat")).toBe(first.file);
  });

  it("should not read again a file that was read before", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("data/fonts.dat", BYTES, reads)]);
    const first = await loadGameFile(folder, "data/fonts.dat");
    const second = await loadGameFile(folder, "DATA/FONTS.DAT", first.cache);

    expect(reads).toEqual(["data/fonts.dat"]);
    expect(second.file).toBe(first.file);
    expect(second.cache).toBe(first.cache);
    expect(second.problems).toEqual([]);
  });

  it("should give a file that was read before when there is no folder to read from", async () => {
    const first = await loadGameFile(findGameFolder([buildFile("data/fonts.dat", BYTES)]), "data/fonts.dat");
    const second = await loadGameFile(null, "data/fonts.dat", first.cache);

    expect(second.file).toBe(first.file);
    expect(second.problems).toEqual([]);
  });

  it("should give a problem for a file the folder does not have", async () => {
    const folder = findGameFolder([buildFile("data/fonts.dat", BYTES)]);
    const loaded = await loadGameFile(folder, "models/txd/LD_SPAC.txd");

    expect(loaded.file).toBeNull();
    expect(loaded.cache).toBe(EMPTY_GAME_CACHE);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/txd/LD_SPAC.txd", message: "models/txd/LD_SPAC.txd is not in the game folder." }]);
  });

  it("should give a problem for a file that was not kept when there is no folder", async () => {
    const loaded = await loadGameFile(null, "data/fonts.dat");

    expect(loaded.file).toBeNull();
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "data/fonts.dat", message: "data/fonts.dat was not kept, and there is no game folder to read it from." }]);
  });

  it("should give a problem for a file whose reading fails, and keep nothing of it", async () => {
    const broken: IGameFile = { path: "data/fonts.dat", size: 5, read: async () => Promise.reject(new Error("The file was moved.")) };
    const loaded = await loadGameFile(findGameFolder([broken]), "data/fonts.dat");

    expect(loaded.file).toBeNull();
    expect(loaded.cache).toBe(EMPTY_GAME_CACHE);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat", message: "data/fonts.dat could not be read. The file was moved." }]);
  });

  it("should give a problem for a file whose reading throws before it starts", async () => {
    const broken: IGameFile = {
      path: "data/fonts.dat",
      size: 5,
      read: () => {
        throw new Error("No permission.");
      },
    };
    const loaded = await loadGameFile(findGameFolder([broken]), "data/fonts.dat");

    expect(loaded.problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat", message: "data/fonts.dat could not be read. No permission." }]);
  });

  it("should say what a reading failed with when that is not an error", async () => {
    const reasons: ReadonlyArray<unknown> = ["The disk was taken out.", { code: 8 }];
    const folder = findGameFolder(["data/fonts.dat", "models/fonts.txd"].map((path, index): IGameFile => ({
      path,
      size: 5,
      read: async () => {
        throw reasons[index];
      },
    })));

    expect((await loadGameFile(folder, "data/fonts.dat")).problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat", message: "data/fonts.dat could not be read. The disk was taken out." }]);
    expect((await loadGameFile(folder, "models/fonts.txd")).problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "models/fonts.txd", message: "models/fonts.txd could not be read. {\"code\":8}" }]);
  });

  it("should read the file again once its reading works", async () => {
    let attempts = 0;
    const flaky: IGameFile = {
      path: "data/fonts.dat",
      size: 5,
      read: async () => {
        attempts += 1;

        return attempts === 1 ? Promise.reject(new Error("Busy.")) : BYTES;
      },
    };
    const folder = findGameFolder([flaky]);
    const first = await loadGameFile(folder, "data/fonts.dat");
    const second = await loadGameFile(folder, "data/fonts.dat", first.cache);

    expect(first.file).toBeNull();
    expect(second.file?.bytes).toEqual(BYTES);
  });

  it("should go by the bytes it read for the size, not by what the listing said", async () => {
    const grown: IGameFile = { path: "data/fonts.dat", size: 2, read: async () => BYTES };

    expect((await loadGameFile(findGameFolder([grown]), "data/fonts.dat")).file?.size).toBe(5);
  });

  it("should keep bytes that have a buffer of their own as they are", async () => {
    const whole: IGameFile = { path: "data/fonts.dat", size: 5, read: async () => BYTES };

    expect((await loadGameFile(findGameFolder([whole]), "data/fonts.dat")).file?.bytes).toBe(BYTES);
  });

  it("should copy bytes that are a part of a longer buffer, so that no more than the file is kept", async () => {
    const buffer = Uint8Array.from([0, 0, 10, 20, 30, 40, 50, 0]);

    for (const part of [buffer.subarray(2, 7), buffer.subarray(0, 5), buffer.subarray(3)]) {
      const file: IGameFile = { path: "data/fonts.dat", size: part.length, read: async () => part };
      const loaded = await loadGameFile(findGameFolder([file]), "data/fonts.dat");

      expect(loaded.file?.bytes).toEqual(part);
      expect(loaded.file?.bytes.buffer.byteLength).toBe(part.length);
      expect(loaded.file?.hash).toBe(hashBytes(part));
    }
  });
});
