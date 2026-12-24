import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { AssetError } from "../../src/errors/asset.error.ts";



describe("the asset error", () => {
  it("should be an error named after itself", () => {
    const error = new AssetError(EAssetErrorCode.TRUNCATED, "The bytes end too soon");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AssetError");
  });

  it("should keep what is wrong and where", () => {
    const error = new AssetError(EAssetErrorCode.OVERRUN, "A chunk says 8 bytes follow its header, and 4 do", 24);

    expect(error.code).toBe("overrun");
    expect(error.offset).toBe(24);
  });

  it("should end its message with the place of the problem", () => {
    const error = new AssetError(EAssetErrorCode.OVERRUN, "A chunk says 8 bytes follow its header, and 4 do", 24);

    expect(error.message).toBe("A chunk says 8 bytes follow its header, and 4 do, at byte 24");
  });

  it("should tell a problem at the very start of the bytes as one at byte 0", () => {
    const error = new AssetError(EAssetErrorCode.TRUNCATED, "The header of a chunk takes 12 bytes, and 3 are left", 0);

    expect(error.offset).toBe(0);
    expect(error.message).toBe("The header of a chunk takes 12 bytes, and 3 are left, at byte 0");
  });

  it("should leave the message as it is for a problem that is not at one place", () => {
    const error = new AssetError(EAssetErrorCode.MISSING_CHUNK, "The dictionary says it holds 3 textures, and 2 are there");

    expect(error.offset).toBeNull();
    expect(error.message).toBe("The dictionary says it holds 3 textures, and 2 are there");
  });
});
