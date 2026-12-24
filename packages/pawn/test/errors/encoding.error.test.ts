import { describe, expect, it } from "vitest";

import { EncodingError } from "../../src/errors/encoding.error.ts";



describe("the encoding error", () => {
  it("should be an error with a name of its own", () => {
    const error = new EncodingError("я", 12);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("EncodingError");
  });

  it("should keep the character and where it is", () => {
    const error = new EncodingError("я", 12);

    expect(error.character).toBe("я");
    expect(error.index).toBe(12);
  });

  it("should tell both in its message", () => {
    expect(new EncodingError("я", 12).message).toBe("The text cannot be saved as Windows-1252. It has no byte for \"я\", at 12.");
  });
});
