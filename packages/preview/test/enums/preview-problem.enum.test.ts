import { describe, expect, it } from "vitest";

import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";



describe("the problems of a preview", () => {
  it("should name each thing that keeps a preview from being drawn as the client draws it", () => {
    expect(EPreviewProblem).toEqual({
      NOT_RENDERED: "not-rendered",
      MISSING_MODEL: "missing-model",
      MISSING_TEXTURE: "missing-texture",
      MISSING_PART: "missing-part",
      MISSING_HANDLING: "missing-handling",
      MISSING_COLOR: "missing-color",
      MISSING_ANIMATION: "missing-animation",
    });
  });
});
