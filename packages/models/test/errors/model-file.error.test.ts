import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";



describe("the model file error", () => {
  it("should be an error named after itself", () => {
    const error = new ModelFileError(EModelFileErrorCode.TRUNCATED, "The bytes end early");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ModelFileError");
  });

  it("should keep what is wrong and where", () => {
    const error = new ModelFileError(EModelFileErrorCode.OVERRUN, "A file starts beyond its archive", 4096);

    expect(error.code).toBe("overrun");
    expect(error.reason).toBe("A file starts beyond its archive");
    expect(error.offset).toBe(4096);
    expect(error.chunks).toEqual([]);
  });

  it("should keep the chunks the problem is in, from the outermost to the innermost", () => {
    const error = new ModelFileError(EModelFileErrorCode.MISSING_CHUNK, "There is no struct", 120, ["the clump", "geometry 2", "material 0"]);

    expect(error.chunks).toEqual(["the clump", "geometry 2", "material 0"]);
    expect(error.reason).toBe("There is no struct");
  });

  it("should tell the chunks of the problem before its place", () => {
    expect(new ModelFileError(EModelFileErrorCode.MISSING_CHUNK, "There is no struct", 120, ["the clump", "geometry 2", "material 0"]).message)
      .toBe("There is no struct, in the clump, geometry 2, material 0, at byte 120");
    expect(new ModelFileError(EModelFileErrorCode.MISSING_CHUNK, "There is no struct", null, ["the clump"]).message)
      .toBe("There is no struct, in the clump");
  });

  it("should end its message with the place of the problem", () => {
    expect(new ModelFileError(EModelFileErrorCode.TRUNCATED, "The bytes end early", 8).message).toBe("The bytes end early, at byte 8");
    expect(new ModelFileError(EModelFileErrorCode.TRUNCATED, "The bytes end early", 0).message).toBe("The bytes end early, at byte 0");
  });

  it("should tell a problem that is at no one place without a place", () => {
    const error = new ModelFileError(EModelFileErrorCode.READ_FAILED, "The reading failed");

    expect(error.offset).toBeNull();
    expect(error.chunks).toEqual([]);
    expect(error.message).toBe("The reading failed");
  });
});
