import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";



describe("the renderer error codes", () => {
  it("should name each thing that can be wrong", () => {
    expect(ERendererErrorCode).toEqual({
      UNSUPPORTED: "unsupported",
      CONTEXT_LOST: "context-lost",
      DISPOSED: "disposed",
      PROGRAM_FAILED: "program-failed",
      RESOURCE_FAILED: "resource-failed",
      INVALID_SIZE: "invalid-size",
      SCREEN_TOO_LARGE: "screen-too-large",
      UNKNOWN_SCREEN: "unknown-screen",
      INVALID_TEXTURE: "invalid-texture",
      TEXTURE_TOO_LARGE: "texture-too-large",
      INVALID_AREA: "invalid-area",
    });
  });

  it("should give each a code of its own", () => {
    const codes = Object.values(ERendererErrorCode);

    expect(new Set(codes).size).toBe(codes.length);
  });
});
