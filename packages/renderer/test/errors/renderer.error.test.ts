import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { RendererError } from "../../src/errors/renderer.error.ts";



describe("the renderer error", () => {
  it("should be an error named after itself", () => {
    const error = new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context was lost");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("RendererError");
  });

  it("should keep its code and its message", () => {
    const error = new RendererError(ERendererErrorCode.SCREEN_TOO_LARGE, "A screen of 9000 by 9000 is larger than the context draws to");

    expect(error.code).toBe("screen-too-large");
    expect(error.message).toBe("A screen of 9000 by 9000 is larger than the context draws to");
  });
});
