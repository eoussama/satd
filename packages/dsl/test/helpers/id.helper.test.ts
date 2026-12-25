import { describe, expect, it } from "vitest";

import { toDerivedId } from "../../src/helpers/id.helper.ts";



describe("toDerivedId", () => {
  it("should be the name when no TextDraw above has it", () => {
    expect(toDerivedId("title", new Set())).toBe("title");
    expect(toDerivedId("title", new Set(["body", "title#2"]))).toBe("title");
  });

  it("should be the name with #2 when a TextDraw above has the name", () => {
    expect(toDerivedId("row", new Set(["row"]))).toBe("row#2");
  });

  it("should be the first number that no TextDraw above has", () => {
    expect(toDerivedId("row", new Set(["row", "row#2", "row#3"]))).toBe("row#4");
    expect(toDerivedId("row", new Set(["row", "row#3"]))).toBe("row#2");
  });

  it("should give the empty name an id too", () => {
    expect(toDerivedId("", new Set())).toBe("");
    expect(toDerivedId("", new Set([""]))).toBe("#2");
  });

  it("should give every rule of one name its own id, in order", () => {
    const taken = new Set<string>();
    const ids = Array.from({ length: 5 }, () => {
      const id = toDerivedId("row", taken);

      taken.add(id);

      return id;
    });

    expect(ids).toEqual(["row", "row#2", "row#3", "row#4", "row#5"]);
  });

  it("should pick the search up where it stopped, and give the same ids", () => {
    const taken = new Set<string>();
    const cursors = new Map<string, number>();
    const ids = Array.from({ length: 5 }, () => {
      const id = toDerivedId("row", taken, cursors);

      taken.add(id);

      return id;
    });

    expect(ids).toEqual(["row", "row#2", "row#3", "row#4", "row#5"]);
    expect(cursors.get("row")).toBe(5);
  });

  it("should keep a number that is still free for the next rule of the name", () => {
    const cursors = new Map<string, number>();

    expect(toDerivedId("row", new Set(["row"]), cursors)).toBe("row#2");
    expect(toDerivedId("row", new Set(["row", "other"]), cursors)).toBe("row#2");
  });

  it("should derive the ids of 200,000 rules of one name, which takes too long when each search starts over", () => {
    const taken = new Set<string>();
    const cursors = new Map<string, number>();

    for (let count = 0; count < 200000; count++) {
      taken.add(toDerivedId("row", taken, cursors));
    }

    expect(taken.size).toBe(200000);
    expect(taken.has("row#200000")).toBe(true);
  });
});
