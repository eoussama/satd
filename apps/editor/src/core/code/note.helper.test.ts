import { describe, expect, it } from "vitest";

import { getNoteHeight } from "./note.helper.ts";



describe("the height of a note", () => {
  it("should have room for what the note is about and for the lines it is given", () => {
    expect(getNoteHeight(2) - getNoteHeight(1)).toBe(16);
    expect(getNoteHeight(1)).toBe(45);
  });
});
