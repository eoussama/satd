import { describe, expect, it } from "vitest";

import { toDocumentText, toFieldPlace, toFieldText, toMaskedText, toTextPlace } from "./break.helper.ts";



describe("a new line in the field of a text", () => {
  it("should be one there and a token in the document", () => {
    expect(toFieldText("~r~Item~n~~n~$500~n~")).toBe("~r~Item\n\n$500\n");
    expect(toDocumentText("~r~Item\n\n$500\n")).toBe("~r~Item~n~~n~$500~n~");
  });

  it("should be made of the one token alone that is written so, and not of what only looks like it", () => {
    expect(toFieldText("A~N~B~new~C")).toBe("A~N~B~new~C");
    // The tildes go together from the start: here the n is a letter between two codes.
    expect(toFieldText("~r~n~w~")).toBe("~r~n~w~");
    expect(toFieldText("50% ~off~n~")).toBe("50% ~off~n~");
  });

  it("should be masked with what no code can have in it, with every other place where it is", () => {
    expect(toMaskedText("A\n~r~B")).toBe("A\n\n\n~r~B");
  });

  it("should have each place of the one where it is in the other", () => {
    const value = "AB\nC\n";

    expect([0, 1, 2, 3, 4, 5].map(place => toTextPlace(value, place))).toEqual([0, 1, 2, 5, 6, 9]);
    expect([0, 1, 2, 5, 6, 9].map(place => toFieldPlace(value, place))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("should take a place within a new line for the one after it", () => {
    expect([3, 4].map(place => toFieldPlace("AB\nC", place))).toEqual([3, 3]);
    expect(toFieldPlace("AB", 9)).toBe(2);
  });
});
