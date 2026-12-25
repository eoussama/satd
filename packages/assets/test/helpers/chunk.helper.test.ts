import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { EChunkType } from "../../src/enums/chunk-type.enum.ts";
import { AssetError } from "../../src/errors/asset.error.ts";
import { findChunk, readChunk, toLibraryVersion } from "../../src/helpers/chunk.helper.ts";
import { buildChunk, join } from "../builders/chunk.builder.ts";



/**
 * @description
 * The library id of a chunk written by RenderWare 3.7.0.2, which is newer than the game's own
 */
const NEWER_LIBRARY_ID = 0x1C020037;

/**
 * @description
 * The library id of a chunk written by RenderWare 3.3.0.2, which is older than the game reads
 */
const OLDER_LIBRARY_ID = 0x0C02FFFF;

describe("toLibraryVersion", () => {
  it("should read the library id of San Andreas files as 3.6.0.3", () => {
    expect(toLibraryVersion(0x1803FFFF)).toBe(0x36003);
  });

  it("should read the packed ids of the earlier games", () => {
    expect(toLibraryVersion(0x1003FFFF)).toBe(0x34003);
    expect(toLibraryVersion(0x0C02FFFF)).toBe(0x33002);
    expect(toLibraryVersion(0x0800FFFF)).toBe(0x32000);
  });

  it("should read a packed id whatever its build number is", () => {
    expect(toLibraryVersion(0x18030000 + 1)).toBe(0x36003);
    expect(toLibraryVersion(NEWER_LIBRARY_ID)).toBe(0x37002);
  });

  it("should read the last number of a packed version from all six of its bits", () => {
    expect(toLibraryVersion(0x183FFFFF)).toBe(0x3603F);
    expect(toLibraryVersion(0x0FFFFFFF)).toBe(0x33F3F);
  });

  it("should take an id for a packed one as soon as its high half holds anything", () => {
    expect(toLibraryVersion(0x0003FFFF)).toBe(0x30003);
    expect(toLibraryVersion(0x0000FFFF)).toBe(0xFFFF00);
  });

  it("should read an id that holds a version alone, as the oldest files have it", () => {
    expect(toLibraryVersion(0x00000310)).toBe(0x31000);
    expect(toLibraryVersion(0x00000304)).toBe(0x30400);
  });
});

describe("readChunk", () => {
  it("should read the type and the version of a chunk, and where its content lies", () => {
    const bytes = buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]);

    expect(readChunk(bytes, 0, bytes.length)).toEqual([null, { type: 0x01, version: 0x36003, start: 12, end: 16 }]);
  });

  it("should read a chunk that has no content", () => {
    const bytes = buildChunk(EChunkType.EXTENSION);

    expect(readChunk(bytes, 0, bytes.length)).toEqual([null, { type: 0x03, version: 0x36003, start: 12, end: 12 }]);
  });

  it("should read a chunk that starts further into the bytes", () => {
    const bytes = join(buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]), buildChunk(EChunkType.EXTENSION, [5, 6]));

    expect(readChunk(bytes, 16, bytes.length)).toEqual([null, { type: 0x03, version: 0x36003, start: 28, end: 30 }]);
  });

  it("should read a type the game's files do not have", () => {
    const [error, chunk] = readChunk(buildChunk(0x0253F2F9, [1]), 0, 13);

    expect(error).toBeNull();
    expect(chunk?.type).toBe(0x0253F2F9);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9, 9, 9], buildChunk(EChunkType.STRUCT, [1, 2, 3, 4])).subarray(5);

    expect(readChunk(bytes, 0, bytes.length)).toEqual([null, { type: 0x01, version: 0x36003, start: 12, end: 16 }]);
  });

  it("should return an error when fewer bytes are left than a header takes", () => {
    const bytes = buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]);

    for (const end of [0, 1, 11]) {
      const [error, chunk] = readChunk(bytes, 0, end);

      expect(error).toBeInstanceOf(AssetError);
      expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
      expect(error?.offset).toBe(0);
      expect(chunk).toBeNull();
    }
  });

  it("should say how many bytes a header takes and how many are left", () => {
    const [error] = readChunk(buildChunk(EChunkType.STRUCT), 4, 12);

    expect(error?.message).toBe("The header of a chunk takes 12 bytes, and 8 are left, at byte 4");
  });

  it("should return an error for a header that starts beyond the bytes, or before them", () => {
    const bytes = buildChunk(EChunkType.STRUCT);

    expect(readChunk(bytes, 40, 52)[0]?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(readChunk(bytes, 40, 52)[0]?.message).toBe("The header of a chunk takes 12 bytes, and 0 are left, at byte 40");
    expect(readChunk(bytes, -12, 12)[0]?.code).toBe(EAssetErrorCode.TRUNCATED);
  });

  it("should return an error when a chunk says it is longer than what holds it", () => {
    const bytes = buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]);
    const [error, chunk] = readChunk(bytes, 0, 15);

    expect(error?.code).toBe(EAssetErrorCode.OVERRUN);
    expect(error?.offset).toBe(0);
    expect(error?.message).toBe("A chunk says 4 bytes follow its header, and 3 do, at byte 0");
    expect(chunk).toBeNull();
  });

  it("should never read beyond the bytes, whatever end it is given", () => {
    const bytes = buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]).subarray(0, 14);
    const [error] = readChunk(bytes, 0, 1000);

    expect(error?.code).toBe(EAssetErrorCode.OVERRUN);
    expect(error?.message).toBe("A chunk says 4 bytes follow its header, and 2 do, at byte 0");
  });

  it("should take a chunk that ends exactly where what holds it does", () => {
    const bytes = join(buildChunk(EChunkType.STRUCT, [1, 2, 3, 4]), [7, 7, 7]);

    expect(readChunk(bytes, 0, 16)[0]).toBeNull();
  });
});

describe("findChunk", () => {
  it("should find the first chunk when it is of the type", () => {
    const bytes = join(buildChunk(EChunkType.STRUCT, [1, 2]), buildChunk(EChunkType.EXTENSION));

    expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)).toEqual([null, { type: 0x01, version: 0x36003, start: 12, end: 14 }]);
  });

  it("should skip the chunks of any other type", () => {
    const bytes = join(buildChunk(0x0253F2F9, [1, 2, 3]), buildChunk(EChunkType.EXTENSION, [4]), buildChunk(EChunkType.STRUCT, [5, 6]));

    expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)).toEqual([null, { type: 0x01, version: 0x36003, start: 40, end: 42 }]);
  });

  it("should find the first of several chunks of the type", () => {
    const bytes = join(buildChunk(EChunkType.TEXTURE_NATIVE, [1]), buildChunk(EChunkType.TEXTURE_NATIVE, [2, 3]));

    expect(findChunk(bytes, 0, bytes.length, EChunkType.TEXTURE_NATIVE)[1]?.end).toBe(13);
  });

  it("should start looking where it is told to", () => {
    const bytes = join(buildChunk(EChunkType.TEXTURE_NATIVE, [1]), buildChunk(EChunkType.TEXTURE_NATIVE, [2, 3]));

    expect(findChunk(bytes, 13, bytes.length, EChunkType.TEXTURE_NATIVE)[1]?.end).toBe(27);
  });

  it("should return an error when no chunk of the type is there", () => {
    const bytes = join(buildChunk(EChunkType.STRUCT, [1, 2]), buildChunk(EChunkType.EXTENSION));
    const [error, chunk] = findChunk(bytes, 0, bytes.length, EChunkType.TEXTURE_NATIVE);

    expect(error?.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error?.offset).toBe(0);
    expect(error?.message).toBe("There is no chunk of type 0x15, at byte 0");
    expect(chunk).toBeNull();
  });

  it("should return an error when there is nothing to look in", () => {
    const bytes = buildChunk(EChunkType.STRUCT);

    expect(findChunk(bytes, 12, 12, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(findChunk(new Uint8Array(0), 0, 0, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.MISSING_CHUNK);
  });

  it("should not look beyond the end it is given", () => {
    const bytes = join(buildChunk(EChunkType.EXTENSION), buildChunk(EChunkType.STRUCT));

    expect(findChunk(bytes, 0, 12, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.MISSING_CHUNK);
  });

  it("should take what is left after the last chunk, when it is too short to be one, for nothing", () => {
    const bytes = join(buildChunk(EChunkType.EXTENSION), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

    expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.MISSING_CHUNK);
  });

  it("should return the error of a chunk on the way that does not fit", () => {
    const cut = buildChunk(EChunkType.EXTENSION, [1, 2, 3, 4]).subarray(0, 14);
    const bytes = join(buildChunk(EChunkType.EXTENSION), cut);
    const [error] = findChunk(bytes, 0, bytes.length, EChunkType.STRUCT);

    expect(error?.code).toBe(EAssetErrorCode.OVERRUN);
    expect(error?.offset).toBe(12);
  });

  it("should refuse a chunk written by a RenderWare newer than the game's", () => {
    const bytes = join(buildChunk(EChunkType.EXTENSION), buildChunk(EChunkType.STRUCT, [1], NEWER_LIBRARY_ID));
    const [error, chunk] = findChunk(bytes, 0, bytes.length, EChunkType.STRUCT);

    expect(error?.code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    expect(error?.offset).toBe(12);
    expect(error?.message).toBe("A chunk was written by RenderWare 3.7.0.2, and the game reads only 3.4.0.0 to 3.6.0.3, at byte 12");
    expect(chunk).toBeNull();
  });

  it("should refuse a chunk written by a RenderWare older than the game reads", () => {
    const bytes = join(buildChunk(EChunkType.EXTENSION), buildChunk(EChunkType.STRUCT, [1], OLDER_LIBRARY_ID));
    const [error, chunk] = findChunk(bytes, 0, bytes.length, EChunkType.STRUCT);

    expect(error?.code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    expect(error?.offset).toBe(12);
    expect(error?.message).toBe("A chunk was written by RenderWare 3.3.0.2, and the game reads only 3.4.0.0 to 3.6.0.3, at byte 12");
    expect(chunk).toBeNull();
  });

  it("should refuse a chunk whose id holds a version alone, as the oldest files have it, or nothing at all", () => {
    for (const libraryId of [0x00000310, 0x00000000]) {
      const bytes = buildChunk(EChunkType.STRUCT, [1], libraryId);

      expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    }
  });

  it("should take a chunk written by any RenderWare from 3.4.0.0 to the game's own", () => {
    for (const libraryId of [0x1000FFFF, 0x1003FFFF, 0x1400FFFF, 0x1803FFFF]) {
      const bytes = buildChunk(EChunkType.STRUCT, [1], libraryId);

      expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)[0]).toBeNull();
    }
  });

  it("should refuse the versions right before and right after those the game reads", () => {
    for (const libraryId of [0x0FFFFFFF, 0x1804FFFF]) {
      const bytes = buildChunk(EChunkType.STRUCT, [1], libraryId);

      expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)[0]?.code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    }
  });

  it("should not mind the version of a chunk it skips", () => {
    for (const libraryId of [NEWER_LIBRARY_ID, OLDER_LIBRARY_ID]) {
      const bytes = join(buildChunk(EChunkType.EXTENSION, [], libraryId), buildChunk(EChunkType.STRUCT));

      expect(findChunk(bytes, 0, bytes.length, EChunkType.STRUCT)[1]?.start).toBe(24);
    }
  });
});
