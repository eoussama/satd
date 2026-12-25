import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { checkChunkSize, findModelChunk, findStruct, locate, readExtension, readModelChunk } from "../../src/helpers/chunk.helper.ts";
import { join } from "../builders/bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, NEWER_LIBRARY_ID, OLDER_LIBRARY_ID, OLDEST_LIBRARY_ID, openChunk } from "../builders/chunk.builder.ts";



describe("locate", () => {
  it("should say which chunk a problem is in", () => {
    const error = locate(new ModelFileError(EModelFileErrorCode.TRUNCATED, "The bytes end early", 40), "material 3");

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error.reason).toBe("The bytes end early");
    expect(error.offset).toBe(40);
    expect(error.chunks).toEqual(["material 3"]);
    expect(error.message).toBe("The bytes end early, in material 3, at byte 40");
  });

  it("should put an outer chunk in front of the ones the error already names", () => {
    const inner = locate(new ModelFileError(EModelFileErrorCode.MISSING_CHUNK, "There is no struct"), "material 3");
    const outer = locate(locate(inner, "geometry 2"), "the clump");

    expect(outer.chunks).toEqual(["the clump", "geometry 2", "material 3"]);
    expect(outer.message).toBe("There is no struct, in the clump, geometry 2, material 3");
  });

  it("should leave the error it is given as it was", () => {
    const error = new ModelFileError(EModelFileErrorCode.TRUNCATED, "The bytes end early", 40, ["frame 1"]);

    locate(error, "the clump");

    expect(error.chunks).toEqual(["frame 1"]);
  });
});

describe("findModelChunk", () => {
  it("should find the first chunk of a type, skipping the others by their sizes", () => {
    const bytes = join(buildChunk(0x2B, [1, 2, 3, 4, 5]), buildChunk(0x10, [6, 7]), buildChunk(0x10, [8]));

    expect(findModelChunk(bytes, 0, bytes.length, 0x10)).toEqual([null, { type: 0x10, version: 0x36003, start: 29, end: 31 }]);
  });

  it("should start looking where it is told to, and stop where it is told to", () => {
    const bytes = join(buildChunk(0x10, [1]), buildChunk(0x10, [2, 3]));

    expect(findModelChunk(bytes, 13, bytes.length, 0x10)[1]?.start).toBe(25);
    expect(findModelChunk(bytes, 13, 13, 0x10)[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should return an error of a model file when there is no chunk of the type", () => {
    const bytes = buildChunk(0x16, [1, 2, 3, 4]);
    const [error, chunk] = findModelChunk(bytes, 0, bytes.length, 0x10);

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.reason).toBe("There is no chunk of type 0x10");
    expect(error?.offset).toBe(0);
    expect(error?.chunks).toEqual([]);
    expect(error?.message).toBe("There is no chunk of type 0x10, at byte 0");
    expect(chunk).toBeNull();
  });

  it("should return an error when a chunk on the way says it is longer than what holds it", () => {
    const bytes = join(buildChunk(0x2B, [1, 2, 3, 4]), buildChunk(0x10));
    const [error] = findModelChunk(bytes, 0, 15, 0x10);

    expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(error?.reason).toBe("A chunk says 4 bytes follow its header, and 3 do");
    expect(error?.offset).toBe(0);
  });

  it("should take a chunk of the oldest and of the newest RenderWare the game reads", () => {
    expect(findModelChunk(buildChunk(0x10, [], OLDEST_LIBRARY_ID), 0, 12, 0x10)[1]?.version).toBe(0x34000);
    expect(findModelChunk(buildChunk(0x10), 0, 12, 0x10)[1]?.version).toBe(0x36003);
  });

  it("should refuse the chunk it finds when a RenderWare the game does not read wrote it", () => {
    for (const libraryId of [OLDER_LIBRARY_ID, NEWER_LIBRARY_ID]) {
      const [error, chunk] = findModelChunk(buildChunk(0x10, [1], libraryId), 0, 13, 0x10);

      expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
      expect(error?.offset).toBe(0);
      expect(chunk).toBeNull();
    }

    expect(findModelChunk(buildChunk(0x10, [1], OLDER_LIBRARY_ID), 0, 13, 0x10)[0]?.reason)
      .toBe("A chunk was written by RenderWare 3.3.0.2, and the game reads only 3.4.0.0 to 3.6.0.3");
  });

  it("should not look at the version of a chunk it skips", () => {
    const bytes = join(buildChunk(0x2B, [1], NEWER_LIBRARY_ID), buildChunk(0x10, [2]));

    expect(findModelChunk(bytes, 0, bytes.length, 0x10)[0]).toBeNull();
  });
});

describe("readModelChunk", () => {
  it("should read the type and the version of a chunk, and where its content lies", () => {
    const bytes = join(buildStruct([1, 2, 3, 4]), buildChunk(0x0253F2FE, [5, 6], OLDER_LIBRARY_ID));

    expect(readModelChunk(bytes, 0, bytes.length)).toEqual([null, { type: 0x01, version: 0x36003, start: 12, end: 16 }]);
    expect(readModelChunk(bytes, 16, bytes.length)).toEqual([null, { type: 0x0253F2FE, version: 0x33002, start: 28, end: 30 }]);
  });

  it("should return an error of a model file when the bytes end before the header of the chunk does", () => {
    const [error, chunk] = readModelChunk(buildStruct(), 4, 12);

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.reason).toBe("The header of a chunk takes 12 bytes, and 8 are left");
    expect(error?.offset).toBe(4);
    expect(error?.message).toBe("The header of a chunk takes 12 bytes, and 8 are left, at byte 4");
    expect(chunk).toBeNull();
  });

  it("should return an error when a chunk says it is longer than what holds it", () => {
    const [error, chunk] = readModelChunk(buildStruct([1, 2, 3, 4]), 0, 15);

    expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(error?.reason).toBe("A chunk says 4 bytes follow its header, and 3 do");
    expect(chunk).toBeNull();
  });
});

describe("checkChunkSize", () => {
  const chunk = openChunk(buildStruct([1, 2, 3, 4, 5, 6, 7, 8]));

  it("should find nothing wrong with a chunk that holds what is read from it, or more", () => {
    expect(checkChunkSize(chunk, 8, "The struct of a clump")).toBeNull();
    expect(checkChunkSize(chunk, 4, "The struct of a clump")).toBeNull();
    expect(checkChunkSize(chunk, 0, "The struct of a clump")).toBeNull();
  });

  it("should give the error of a chunk that is too short, at the start of its content", () => {
    const error = checkChunkSize(chunk, 12, "The struct of a clump");

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.offset).toBe(12);
    expect(error?.message).toBe("The struct of a clump takes 12 bytes, and 8 are there, at byte 12");
  });
});

describe("findStruct", () => {
  it("should find the struct of a chunk", () => {
    const bytes = buildChunk(0x10, join(buildStruct([1, 2, 3, 4]), buildExtension()));

    expect(findStruct(bytes, openChunk(bytes), 4, "the clump")).toEqual([null, { type: 0x01, version: 0x36003, start: 24, end: 28 }]);
  });

  it("should skip what stands before the struct", () => {
    const bytes = buildChunk(0x10, join(buildChunk(0x99, [9, 9]), buildStruct([1, 2, 3, 4])));

    expect(findStruct(bytes, openChunk(bytes), 4, "the clump")[1]?.start).toBe(38);
  });

  it("should return an error for a chunk that has no struct", () => {
    const bytes = buildChunk(0x10, buildExtension());
    const [error, struct] = findStruct(bytes, openChunk(bytes), 4, "the clump");

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.reason).toBe("There is no chunk of type 0x1");
    expect(struct).toBeNull();
  });

  it("should not look for the struct beyond the chunk", () => {
    const bytes = join(buildChunk(0x10, buildExtension()), buildStruct([1, 2, 3, 4]));

    expect(findStruct(bytes, openChunk(bytes), 4, "the clump")[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should return an error for a struct that is shorter than what is read from it", () => {
    const bytes = buildChunk(0x10, buildStruct([1, 2, 3]));
    const [error, struct] = findStruct(bytes, openChunk(bytes), 4, "the clump");

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("The struct of the clump takes 4 bytes, and 3 are there, at byte 24");
    expect(struct).toBeNull();
  });

  it("should refuse a struct a RenderWare the game does not read wrote", () => {
    const bytes = buildChunk(0x10, buildStruct([1, 2, 3, 4], OLDER_LIBRARY_ID));

    expect(findStruct(bytes, openChunk(bytes), 4, "the clump")[0]?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
  });
});

describe("readExtension", () => {
  it("should list the additions of an extension, of any type", () => {
    const bytes = buildExtension(buildChunk(0x0253F2FE, [1, 2, 3]), buildChunk(0x11E), buildChunk(0x7777, [4]));

    expect(readExtension(bytes, 0, bytes.length)).toEqual([null, {
      end: 52,
      chunks: [
        { type: 0x0253F2FE, version: 0x36003, start: 24, end: 27 },
        { type: 0x11E, version: 0x36003, start: 39, end: 39 },
        { type: 0x7777, version: 0x36003, start: 51, end: 52 },
      ],
    }]);
  });

  it("should read an extension that holds nothing", () => {
    expect(readExtension(buildExtension(), 0, 12)).toEqual([null, { end: 12, chunks: [] }]);
  });

  it("should find the next extension from where it is told to, skipping what stands before it", () => {
    const bytes = join(buildExtension(buildChunk(0x11E)), buildStruct([9]), buildExtension(buildChunk(0x0253F2FE, [1])));
    const [, extension] = readExtension(bytes, 24, bytes.length);

    expect(extension?.end).toBe(bytes.length);
    expect(extension?.chunks.map(chunk => chunk.type)).toEqual([0x0253F2FE]);
  });

  it("should not refuse an addition for the RenderWare that wrote it", () => {
    const bytes = buildExtension(buildChunk(0x0253F2FE, [1], OLDER_LIBRARY_ID), buildChunk(0x11E, [], NEWER_LIBRARY_ID));

    expect(readExtension(bytes, 0, bytes.length)[1]?.chunks.map(chunk => chunk.version)).toEqual([0x33002, 0x37002]);
  });

  it("should refuse an extension a RenderWare the game does not read wrote", () => {
    const bytes = buildChunk(0x03, [], NEWER_LIBRARY_ID);

    expect(readExtension(bytes, 0, bytes.length)[0]?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
  });

  it("should return an error when there is no extension", () => {
    const bytes = buildStruct([1, 2]);
    const [error, extension] = readExtension(bytes, 0, bytes.length);

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(extension).toBeNull();
  });

  it("should return an error when an addition says it is longer than its extension", () => {
    const bytes = buildChunk(0x03, join(buildChunk(0x0253F2FE, [1, 2, 3, 4])).subarray(0, 14));
    const [error, extension] = readExtension(bytes, 0, bytes.length);

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(error?.message).toBe("A chunk says 4 bytes follow its header, and 2 do, at byte 12");
    expect(extension).toBeNull();
  });

  it("should return an error when an extension ends inside the header of an addition", () => {
    const bytes = buildChunk(0x03, join(buildChunk(0x11E), [1, 2, 3]));
    const [error] = readExtension(bytes, 0, bytes.length);

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("The header of a chunk takes 12 bytes, and 3 are left, at byte 24");
  });
});
