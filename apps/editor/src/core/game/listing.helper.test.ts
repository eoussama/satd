import { afterEach, describe, expect, it, vi } from "vitest";

import { createDrop, createFolderHandle, createInputFiles } from "../../test/folder.ts";
import { hasDirectoryPicker, hasFolderInput, isGameDrop, isGameFile, listDrop, listFolder, listInput, pickFolder, takeDroppedFolder } from "./listing.helper.ts";



const BYTES = Uint8Array.from([1, 2, 3]);
const FOLDER = new Map([
  ["anim/ped.ifp", BYTES],
  ["data/fonts.dat", BYTES],
  ["data/handling.cfg", BYTES],
  ["data/maps/LA/LAe.ide", BYTES],
  ["data/maps/LA/LAe.ipl", BYTES],
  ["models/fonts.txd", BYTES],
  ["models/gta3.img", BYTES],
  ["models/txd/LD_BEAT.txd", BYTES],
  ["models/txd/LD_SPAC.TXD", BYTES],
  ["audio/SFX/GENRL", BYTES],
  ["gta_sa.exe", BYTES],
  ["readme.txt", BYTES],
]);
const KEPT = ["anim/ped.ifp", "data/fonts.dat", "data/handling.cfg", "data/maps/LA/LAe.ide", "models/fonts.txd", "models/gta3.img", "models/txd/LD_BEAT.txd", "models/txd/LD_SPAC.TXD"].map(path => `GTA San Andreas/${path}`);

/**
 * @description
 * Read the bytes of a file of a listing
 *
 * @param file - The file
 * @returns A promise that settles with its bytes
 */
async function read(file: Blob): Promise<Array<number>> {
  return Array.from(new Uint8Array(await file.arrayBuffer()));
}

describe("the listings of a game folder", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("isGameFile", () => {
    it("should take a file with the extension of one the editor reads, in any letter case", () => {
      expect(isGameFile("fonts.dat")).toBe(true);
      expect(isGameFile("models/txd/LD_SPAC.TXD")).toBe(true);
    });

    it("should take the files a model preview is made from", () => {
      expect(isGameFile("gta3.img")).toBe(true);
      expect(isGameFile("data/maps/LA/LAe.IDE")).toBe(true);
      expect(isGameFile("handling.cfg")).toBe(true);
      expect(isGameFile("ped.ifp")).toBe(true);
    });

    it("should leave any other file, and one with no extension", () => {
      expect(isGameFile("gta_sa.exe")).toBe(false);
      expect(isGameFile("project.satd.json")).toBe(false);
      expect(isGameFile("GENRL")).toBe(false);
      expect(isGameFile("")).toBe(false);
    });
  });

  describe("what a browser has", () => {
    it("should tell whether the browser has a directory picker", () => {
      vi.stubGlobal("showDirectoryPicker", undefined);

      expect(hasDirectoryPicker()).toBe(false);

      vi.stubGlobal("showDirectoryPicker", async () => createFolderHandle(FOLDER));

      expect(hasDirectoryPicker()).toBe(true);
    });

    it("should tell whether a file input takes a whole folder", () => {
      expect(hasFolderInput()).toBe("webkitdirectory" in HTMLInputElement.prototype);
    });
  });

  describe("a file input", () => {
    it("should list the files of a picked folder the editor may read, each with its path from where the folder lies", async () => {
      const listed = listInput(createInputFiles(FOLDER));

      expect(listed.map(file => file.path)).toEqual(KEPT);
      expect(await read(listed[0]!.file)).toEqual([1, 2, 3]);
    });

    it("should list files that were picked one by one by their names", () => {
      const listed = listInput([new File([BYTES], "fonts.dat"), new File([BYTES], "fonts.txd"), new File([BYTES], "notes.txt")]);

      expect(listed.map(file => file.path)).toEqual(["fonts.dat", "fonts.txd"]);
    });
  });

  describe("the directory picker", () => {
    it("should list every file under the folder the editor may read, with the name of the folder first", async () => {
      const listed = await listFolder(createFolderHandle(FOLDER));

      expect(listed.map(file => file.path).toSorted()).toEqual(KEPT.toSorted());
      expect(await read(listed[0]!.file)).toEqual([1, 2, 3]);
    });

    it("should give the folder the user picked", async () => {
      const handle = createFolderHandle(FOLDER);
      const picker = vi.fn(async () => handle);

      vi.stubGlobal("showDirectoryPicker", picker);

      expect(await pickFolder()).toEqual([null, handle]);
      expect(picker).toHaveBeenCalledWith({ id: "satd-game", mode: "read" });
    });

    it("should give nothing when the user closes the picker without picking, which is no failure", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => {
        throw new DOMException("The user aborted a request.", "AbortError");
      });

      expect(await pickFolder()).toEqual([null, null]);
    });

    it("should say why the picker failed", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => {
        throw new DOMException("Must be handling a user gesture to show a file picker.", "SecurityError");
      });

      const [error, folder] = await pickFolder();

      expect(folder).toBeNull();
      expect(error?.message).toBe("Must be handling a user gesture to show a file picker.");
    });

    it("should say that the browser has no picker when it has none", async () => {
      vi.stubGlobal("showDirectoryPicker", undefined);

      expect((await pickFolder())[0]?.message).toBe("This browser has no directory picker.");
    });
  });

  describe("a drop", () => {
    it("should list every file under a dropped folder the editor may read, however many the browser hands over at a time", async () => {
      const listed = await listDrop(createDrop(FOLDER));

      expect(listed.map(file => file.path).toSorted()).toEqual(KEPT.toSorted());
      expect(await read(listed[0]!.file)).toEqual([1, 2, 3]);
    });

    it("should list files that were dropped on their own by their names", async () => {
      const listed = await listDrop(createDrop(new Map([["fonts.dat", BYTES], ["fonts.txd", BYTES], ["photo.jpg", BYTES]]), null));

      expect(listed.map(file => file.path)).toEqual(["fonts.dat", "fonts.txd"]);
    });

    it("should list the files themselves in a browser that tells of no folder", async () => {
      const drop = { items: [], files: [new File([BYTES], "fonts.dat"), new File([BYTES], "photo.jpg")] } as unknown as DataTransfer;

      expect((await listDrop(drop)).map(file => file.path)).toEqual(["fonts.dat"]);
    });

    it("should give the handle of a dropped folder where the browser has one", async () => {
      const handle = createFolderHandle(FOLDER);

      expect(await takeDroppedFolder(createDrop(FOLDER, "GTA San Andreas", handle))).toBe(handle);
    });

    it("should give no handle of files, in a browser that has none, or of a folder the browser keeps pages out of", async () => {
      const refused = createDrop(FOLDER);

      Object.assign(refused.items[0]!, { getAsFileSystemHandle: async () => Promise.reject(new DOMException("It is not allowed.", "SecurityError")) });

      expect(await takeDroppedFolder(createDrop(new Map([["fonts.dat", BYTES]]), null, createFolderHandle(FOLDER)))).toBeNull();
      expect(await takeDroppedFolder(createDrop(FOLDER))).toBeNull();
      expect(await takeDroppedFolder(refused)).toBeNull();
    });

    it("should tell a drop for the game from any other: a folder, or a file with the extension of one the editor reads", () => {
      expect(isGameDrop(createDrop(FOLDER))).toBe(true);
      expect(isGameDrop(createDrop(new Map([["fonts.txd", BYTES]]), null))).toBe(true);
      expect(isGameDrop(createDrop(new Map([["Speedometer.satd.json", BYTES]]), null))).toBe(false);
      expect(isGameDrop({ items: [], files: [] } as unknown as DataTransfer)).toBe(false);
    });
  });
});
