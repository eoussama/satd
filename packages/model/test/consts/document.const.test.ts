import { describe, expect, it } from "vitest";

import { DOCUMENT_VERSION } from "../../src/consts/document.const.ts";



describe("the document version", () => {
  it("should be the first version of the format", () => {
    expect(DOCUMENT_VERSION).toBe(1);
  });
});
