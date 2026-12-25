import type { IByteSource } from "../../src/types/byte-source.type.ts";

import { describe, expect, it } from "vitest";

import { EArchiveEntryKind } from "../../src/enums/archive-entry-kind.enum.ts";
import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { findArchiveEntry, measureArchiveDirectory, parseArchive, readArchive, readArchiveEntry } from "../../src/helpers/archive.helper.ts";
import { buildArchive, toSource } from "../builders/archive.builder.ts";
import { join, toBytes, toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * A small archive: a model, its texture dictionary and a collision file, of one, two and one sector
 */
const ARCHIVE = buildArchive([
  { name: "infernus.dff", content: new Uint8Array(100).fill(1) },
  { name: "infernus.txd", content: new Uint8Array(2049).fill(2) },
  { name: "vehicles.col", content: new Uint8Array(2048).fill(3) },
]);

/**
 * @description
 * Read the names of the entries of an archive that holds files of the given names
 *
 * @param names - The names of the files, or the bytes of their name fields
 * @returns The name and the kind of each entry that was read
 */
function readNames(...names: ReadonlyArray<ArrayLike<number> | string>): Array<string> {
  const [, archive] = parseArchive(buildArchive(names.map(name => ({ name }))));

  return (archive?.entries ?? []).map(entry => `${entry.name}.${entry.kind}`);
}

describe("measureArchiveDirectory", () => {
  it("should tell where the directory of an archive ends from its header", () => {
    expect(measureArchiveDirectory(ARCHIVE)).toEqual([null, 104]);
    expect(measureArchiveDirectory(ARCHIVE.subarray(0, 8))).toEqual([null, 104]);
    expect(measureArchiveDirectory(buildArchive([]))).toEqual([null, 8]);
  });

  it("should read the number of entries as an unsigned number of 32 bits", () => {
    expect(measureArchiveDirectory(join(toText("VER2"), toBytes(0xFFFFFFFF, 4)))).toEqual([null, 8 + 32 * 0xFFFFFFFF]);
    expect(measureArchiveDirectory(join(toText("VER2"), toBytes(21038, 4)))).toEqual([null, 673224]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9], toText("VER2"), toBytes(2, 4)).subarray(3);

    expect(measureArchiveDirectory(bytes)).toEqual([null, 72]);
  });

  it("should refuse bytes too short to hold a header", () => {
    for (const length of [0, 4, 7]) {
      const [error, end] = measureArchiveDirectory(ARCHIVE.subarray(0, length));

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
      expect(error?.offset).toBe(0);
      expect(end).toBeNull();
    }

    expect(measureArchiveDirectory(ARCHIVE.subarray(0, 7))[0]?.message).toBe("The file is not an archive: it is 7 bytes long, too short to hold one, at byte 0");
  });

  it("should refuse a file that does not start with the tag of an archive", () => {
    for (const tag of ["VER1", "ver2", "\0\0\0\0", "COL3"]) {
      const [error, end] = measureArchiveDirectory(buildArchive([], { tag }));

      expect(error?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
      expect(error?.message).toBe("The file is not an archive: it does not start with the characters VER2, at byte 0");
      expect(end).toBeNull();
    }
  });
});

describe("parseArchive", () => {
  it("should read the name, the kind, the place and the length of each file", () => {
    expect(parseArchive(ARCHIVE)).toEqual([null, {
      entries: [
        { name: "infernus", kind: "dff", offset: 2048, size: 2048 },
        { name: "infernus", kind: "txd", offset: 4096, size: 4096 },
        { name: "vehicles", kind: "col", offset: 8192, size: 2048 },
      ],
    }]);
  });

  it("should read an archive from its header and its directory alone", () => {
    expect(parseArchive(ARCHIVE.subarray(0, 104))).toEqual(parseArchive(ARCHIVE));
  });

  it("should read an archive that has no entries", () => {
    expect(parseArchive(buildArchive([]))).toEqual([null, { entries: [] }]);
  });

  it("should tell each of the eight kinds of file the game knows by its extension", () => {
    expect(readNames("a.dff", "b.txd", "c.col", "d.ipl", "e.dat", "f.ifp", "g.rrr", "h.scm")).toEqual(["a.dff", "b.txd", "c.col", "d.ipl", "e.dat", "f.ifp", "g.rrr", "h.scm"]);
  });

  it("should tell an extension without regard to the case of its letters", () => {
    expect(readNames("Infernus.DFF", "INFERNUS.Txd", "a.cOL")).toEqual(["Infernus.dff", "INFERNUS.txd", "a.col"]);
  });

  it("should look at the first three bytes of an extension and no further", () => {
    expect(readNames("a.dffx", "b.txd.bak", "c.colors")).toEqual(["a.dff", "b.txd", "c.col"]);
  });

  it("should leave out a file whose extension the game does not know", () => {
    expect(readNames("a.png", "b.df", "c.", "d.dff", "e.d\u00E9f")).toEqual(["d.dff"]);
  });

  it("should leave out a file whose name has no dot", () => {
    expect(readNames("infernus", "dff", "a.dff")).toEqual(["a.dff"]);
  });

  it("should cut a name at its first dot", () => {
    expect(readNames("a.b.dff", ".dff", "a.txd.dff")).toEqual([".dff", "a.txd"]);
  });

  it("should keep a name of 19 bytes before its dot, and leave out a longer one for the extension it has no room for", () => {
    expect(readNames("abcdefghijklmnopqrs.dff", "abcdefghijklmnopqrst.dff", "abcdefghijklmnopqrstu.dff")).toEqual(["abcdefghijklmnopqrs.dff"]);
  });

  it("should end a name at its first zero byte, whatever follows it", () => {
    expect(readNames(join(toText("ab.dff"), [0], toText("leftover.txd")))).toEqual(["ab.dff"]);
    expect(readNames(join(toText("ab"), [0], toText(".dff")))).toEqual([]);
  });

  it("should not look at the last byte of a name field", () => {
    expect(readNames(toText("abcdefghijklmnopqr.dffxy"))).toEqual(["abcdefghijklmnopqr.dff"]);
    expect(readNames(toText("abcdefghijklmnopqrstuvwx"))).toEqual([]);
    expect(readNames(toText("abcdefghijklmnopqrstuv.d"))).toEqual([]);
  });

  it("should take each byte of a name as one character", () => {
    expect(readNames([0xE9, 0x74, 0xE9, 0x2E, 0x64, 0x66, 0x66])).toEqual(["\u00E9t\u00E9.dff"]);
  });

  it("should use the second length of an entry in place of the first when it is not 0", () => {
    const [, archive] = parseArchive(buildArchive([
      { name: "a.dff", sectors: 3, realSectors: 0 },
      { name: "b.dff", sectors: 3, realSectors: 2 },
      { name: "c.dff", sectors: 0, realSectors: 65535 },
    ]));

    expect(archive?.entries.map(entry => entry.size)).toEqual([6144, 4096, 134215680]);
  });

  it("should read where a file starts as an unsigned number of 32 bits, in sectors", () => {
    const [, archive] = parseArchive(buildArchive([{ name: "a.dff", start: 457852 }, { name: "b.dff", start: 0xFFFFFFFF }]));

    expect(archive?.entries.map(entry => entry.offset)).toEqual([937680896, 0xFFFFFFFF * 2048]);
  });

  it("should keep entries of one name, in the order of the directory", () => {
    const [, archive] = parseArchive(buildArchive([{ name: "a.dff", start: 5 }, { name: "A.DFF", start: 9 }, { name: "a.dff", start: 7 }]));

    expect(archive?.entries.map(entry => [entry.name, entry.offset / 2048])).toEqual([["a", 5], ["A", 9], ["a", 7]]);
  });

  it("should read as many entries as the header says, and nothing after them", () => {
    const bytes = buildArchive([{ name: "a.dff" }, { name: "b.dff" }, { name: "c.dff" }], { count: 2 });

    expect(parseArchive(bytes)[1]?.entries.map(entry => entry.name)).toEqual(["a", "b"]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9, 9, 9], ARCHIVE).subarray(5);

    expect(parseArchive(bytes)).toEqual(parseArchive(ARCHIVE));
  });

  it("should return an error when the bytes end before the directory does", () => {
    for (const length of [8, 9, 103]) {
      const [error, archive] = parseArchive(ARCHIVE.subarray(0, length));

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.offset).toBe(8);
      expect(archive).toBeNull();
    }

    expect(parseArchive(ARCHIVE.subarray(0, 103))[0]?.message).toBe("The directory of the archive takes 96 bytes, and 95 are there, at byte 8");
  });

  it("should return an error for a number of entries no file could hold", () => {
    const [error] = parseArchive(buildArchive([{ name: "a.dff" }], { count: 0xFFFFFFFF }));

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
  });

  it("should return the error of a file that is not an archive", () => {
    expect(parseArchive(new Uint8Array(3))[0]?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
    expect(parseArchive(buildArchive([{ name: "a.dff" }], { tag: "VER1" }))[0]?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = ARCHIVE.slice();

    parseArchive(bytes);

    expect(bytes).toEqual(ARCHIVE);
  });
});

describe("findArchiveEntry", () => {
  const [, archive] = parseArchive(buildArchive([
    { name: "Infernus.DFF", start: 1 },
    { name: "infernus.txd", start: 2 },
    { name: "infernus.dff", start: 3 },
    { name: "\u00E9t\u00E9.dff", start: 4 },
    { name: "ped.ifp", start: 5 },
  ]));
  const entries = archive?.entries ?? [];

  it("should find a file by its name and its kind", () => {
    expect(findArchiveEntry({ entries }, "infernus", EArchiveEntryKind.DICTIONARY)).toBe(entries[1]);
    expect(findArchiveEntry({ entries }, "ped", EArchiveEntryKind.ANIMATION)).toBe(entries[4]);
  });

  it("should find a file whatever the case of the letters of its name", () => {
    expect(findArchiveEntry({ entries }, "INFERNUS", EArchiveEntryKind.DICTIONARY)).toBe(entries[1]);
    expect(findArchiveEntry({ entries }, "pEd", EArchiveEntryKind.ANIMATION)).toBe(entries[4]);
  });

  it("should take the first of the entries that have the name", () => {
    expect(findArchiveEntry({ entries }, "infernus", EArchiveEntryKind.MODEL)).toBe(entries[0]);
    expect(findArchiveEntry({ entries }, "INFERNUS", EArchiveEntryKind.MODEL)?.offset).toBe(2048);
  });

  it("should compare every character but the letters a to z as it is", () => {
    expect(findArchiveEntry({ entries }, "\u00E9t\u00E9", EArchiveEntryKind.MODEL)).toBe(entries[3]);
    expect(findArchiveEntry({ entries }, "\u00E9T\u00E9", EArchiveEntryKind.MODEL)).toBe(entries[3]);
    expect(findArchiveEntry({ entries }, "\u00C9t\u00C9", EArchiveEntryKind.MODEL)).toBeNull();
  });

  it("should find nothing for a name the archive does not have, or has as another kind", () => {
    expect(findArchiveEntry({ entries }, "turismo", EArchiveEntryKind.MODEL)).toBeNull();
    expect(findArchiveEntry({ entries }, "ped", EArchiveEntryKind.MODEL)).toBeNull();
    expect(findArchiveEntry({ entries }, "infernu", EArchiveEntryKind.MODEL)).toBeNull();
    expect(findArchiveEntry({ entries }, "infernus.dff", EArchiveEntryKind.MODEL)).toBeNull();
    expect(findArchiveEntry({ entries: [] }, "infernus", EArchiveEntryKind.MODEL)).toBeNull();
  });
});

describe("readArchive", () => {
  it("should read what an archive holds", async () => {
    expect(await readArchive(toSource(ARCHIVE))).toEqual(parseArchive(ARCHIVE));
  });

  it("should read the header, then the directory from where the header ends, and nothing of the files", async () => {
    const source = toSource(ARCHIVE);

    await readArchive(source);

    expect(source.readings).toEqual([[0, 8], [8, 96]]);
  });

  it("should read an archive that has no entries", async () => {
    const source = toSource(buildArchive([]));

    expect(await readArchive(source)).toEqual([null, { entries: [] }]);
    expect(source.readings).toEqual([[0, 8], [8, 0]]);
  });

  it("should take a file whose reading can be asked for all of it too", async () => {
    const file = {
      path: "models/gta3.img",
      size: ARCHIVE.length,
      read: async (offset?: number, length?: number): Promise<Uint8Array> => Promise.resolve(ARCHIVE.slice(offset ?? 0, (offset ?? 0) + (length ?? ARCHIVE.length))),
    };

    expect(await readArchive(file)).toEqual(parseArchive(ARCHIVE));
  });

  it("should refuse a file too short to hold a header, after reading what it has", async () => {
    const source = toSource(ARCHIVE.subarray(0, 5));
    const [error, archive] = await readArchive(source);

    expect(error?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
    expect(archive).toBeNull();
    expect(source.readings).toEqual([[0, 5]]);
  });

  it("should refuse a file that is not an archive without reading past its header", async () => {
    const source = toSource(buildArchive([{ name: "a.dff" }], { tag: "RIFF" }));
    const [error] = await readArchive(source);

    expect(error?.code).toBe(EModelFileErrorCode.NOT_AN_ARCHIVE);
    expect(source.readings).toEqual([[0, 8]]);
  });

  it("should refuse a directory that does not fit in the archive without reading it", async () => {
    const source = toSource(buildArchive([{ name: "a.dff" }], { count: 0xFFFFFFFF }));
    const [error, archive] = await readArchive(source);

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.offset).toBe(8);
    expect(error?.message).toBe("The directory of the archive takes 137438953440 bytes, and 2040 are there, at byte 8");
    expect(archive).toBeNull();
    expect(source.readings).toEqual([[0, 8]]);
  });

  it("should refuse a directory longer than any game's without reading it, however long the archive is", async () => {
    const most = 131_072;

    for (const [count, code, length] of [[most, EModelFileErrorCode.READ_FAILED, most * 32], [most + 1, EModelFileErrorCode.INVALID_COUNT, null], [28_000_000, EModelFileErrorCode.INVALID_COUNT, null]] as const) {
      const source = toSource(buildArchive([{ name: "a.dff" }], { count }));
      const [error, archive] = await readArchive({ size: 900_000_000, read: source.read });

      expect(error?.code).toBe(code);
      expect(archive).toBeNull();
      expect(source.readings).toEqual([[0, 8], ...length === null ? [] : [[8, length]]]);
    }
  });

  it("should return an error when the reading fails, with what it failed with", async () => {
    const failures: ReadonlyArray<readonly [unknown, string]> = [
      [new Error("The file is gone"), "The reading of 8 bytes failed: The file is gone, at byte 0"],
      ["no permission", "The reading of 8 bytes failed: no permission, at byte 0"],
      [undefined, "The reading of 8 bytes failed: undefined, at byte 0"],
      [{ status: 404 }, "The reading of 8 bytes failed: {\"status\":404}, at byte 0"],
    ];

    for (const [reason, message] of failures) {
      const [error, archive] = await readArchive({ size: ARCHIVE.length, read: async () => Promise.reject(reason) });

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.READ_FAILED);
      expect(error?.offset).toBe(0);
      expect(error?.message).toBe(message);
      expect(archive).toBeNull();
    }
  });

  it("should return an error when the reading throws where it should give a promise", async () => {
    const source: IByteSource = {
      size: ARCHIVE.length,
      read: () => {
        throw new Error("Not a file");
      },
    };

    expect((await readArchive(source))[0]?.message).toBe("The reading of 8 bytes failed: Not a file, at byte 0");
  });

  it("should return an error when the reading of the directory fails", async () => {
    const source: IByteSource = {
      size: ARCHIVE.length,
      read: async (offset, length) => (length === 8 ? Promise.resolve(ARCHIVE.slice(offset, offset + length)) : Promise.reject(new Error("The disk was pulled out"))),
    };
    const [error, archive] = await readArchive(source);

    expect(error?.code).toBe(EModelFileErrorCode.READ_FAILED);
    expect(error?.message).toBe("The reading of 96 bytes failed: The disk was pulled out, at byte 8");
    expect(archive).toBeNull();
  });

  it("should return an error when the reading gives another number of bytes than was asked for", async () => {
    for (const given of [0, 7, 9]) {
      const [error, archive] = await readArchive({ size: ARCHIVE.length, read: async () => Promise.resolve(ARCHIVE.slice(0, given)) });

      expect(error?.code).toBe(EModelFileErrorCode.READ_FAILED);
      expect(error?.message).toBe(`The reading gave ${given} bytes where 8 were asked for, at byte 0`);
      expect(archive).toBeNull();
    }
  });
});

describe("readArchiveEntry", () => {
  const [, archive] = parseArchive(ARCHIVE);
  const [model, dictionary, collision] = archive?.entries ?? [];

  it("should read the sectors of a file, and nothing else of the archive", async () => {
    const source = toSource(ARCHIVE);
    const [error, bytes] = await readArchiveEntry(source, dictionary ?? { name: "", kind: "txd", offset: 0, size: 0 });

    expect(error).toBeNull();
    expect(bytes).toEqual(join(new Uint8Array(2049).fill(2), new Uint8Array(2047)));
    expect(source.readings).toEqual([[4096, 4096]]);
  });

  it("should read each file of an archive", async () => {
    const source = toSource(ARCHIVE);
    const [, first] = await readArchiveEntry(source, model ?? { name: "", kind: "dff", offset: 0, size: 0 });
    const [, last] = await readArchiveEntry(source, collision ?? { name: "", kind: "col", offset: 0, size: 0 });

    expect(first).toEqual(join(new Uint8Array(100).fill(1), new Uint8Array(1948)));
    expect(last).toEqual(new Uint8Array(2048).fill(3));
  });

  it("should read a file of no sectors as no bytes", async () => {
    expect(await readArchiveEntry(toSource(ARCHIVE), { name: "empty", kind: "dff", offset: 2048, size: 0 })).toEqual([null, new Uint8Array(0)]);
  });

  it("should give the bytes there are when the archive ends before the last sector of the file does", async () => {
    const source = toSource(ARCHIVE.subarray(0, 8192 + 100));
    const [error, bytes] = await readArchiveEntry(source, collision ?? { name: "", kind: "col", offset: 0, size: 0 });

    expect(error).toBeNull();
    expect(bytes).toEqual(new Uint8Array(100).fill(3));
    expect(source.readings).toEqual([[8192, 100]]);
  });

  it("should return an error for a file that starts where the archive ends or beyond", async () => {
    for (const offset of [ARCHIVE.length, ARCHIVE.length + 2048]) {
      const source = toSource(ARCHIVE);
      const [error, bytes] = await readArchiveEntry(source, { name: "ghost", kind: "txd", offset, size: 2048 });

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
      expect(error?.offset).toBe(offset);
      expect(bytes).toBeNull();
      expect(source.readings).toEqual([]);
    }

    expect((await readArchiveEntry(toSource(ARCHIVE), { name: "ghost", kind: "txd", offset: 10240, size: 2048 }))[0]?.message)
      .toBe("The file \"ghost.txd\" starts where its archive ends or beyond: the archive is 10240 bytes long, at byte 10240");
  });

  it("should return an error when the reading fails or gives another number of bytes", async () => {
    const entry = { name: "a", kind: EArchiveEntryKind.MODEL, offset: 2048, size: 2048 };
    const [failed] = await readArchiveEntry({ size: ARCHIVE.length, read: async () => Promise.reject(new Error("The file is gone")) }, entry);
    const [short] = await readArchiveEntry({ size: ARCHIVE.length, read: async () => Promise.resolve(new Uint8Array(10)) }, entry);

    expect(failed?.code).toBe(EModelFileErrorCode.READ_FAILED);
    expect(failed?.message).toBe("The reading of 2048 bytes failed: The file is gone, at byte 2048");
    expect(short?.code).toBe(EModelFileErrorCode.READ_FAILED);
    expect(short?.message).toBe("The reading gave 10 bytes where 2048 were asked for, at byte 2048");
  });
});
