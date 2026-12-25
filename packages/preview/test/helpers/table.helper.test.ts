import { describe, expect, it } from "vitest";

import { toModelTable, toNameKey } from "../../src/helpers/table.helper.ts";
import { buildObject, buildSkin } from "../builders/definition.builder.ts";



describe("toNameKey", () => {
  it("should bring the letters a to z to capitals", () => {
    expect(toNameKey("Infernus")).toBe("INFERNUS");
    expect(toNameKey("vehicle_256")).toBe("VEHICLE_256");
  });

  it("should leave every other character as it is", () => {
    expect(toNameKey("é1-ß")).toBe("é1-ß");
  });
});

describe("toModelTable", () => {
  it("should hold each definition under its model number", () => {
    const table = toModelTable([{ models: [buildObject(1337), buildSkin(7)], parents: [], problems: [] }]);

    expect([...table.models.keys()]).toEqual([1337, 7]);
    expect(table.models.get(7)).toEqual(buildSkin(7));
  });

  it("should take the definition of a later file for a number that is declared twice", () => {
    const table = toModelTable([
      { models: [buildObject(1337, "first")], parents: [], problems: [] },
      { models: [buildObject(1337, "second")], parents: [], problems: [] },
    ]);

    expect(table.models.get(1337)).toEqual(buildObject(1337, "second"));
  });

  it("should hold the parent of a dictionary by the keys of both names", () => {
    const table = toModelTable([{ models: [], parents: [{ name: "Bar1", parentName: "bars" }], problems: [] }]);

    expect([...table.parents]).toEqual([["BAR1", "BARS"]]);
  });

  it("should take the parent a later line gives a dictionary", () => {
    const table = toModelTable([
      { models: [], parents: [{ name: "bar1", parentName: "bars" }, { name: "BAR1", parentName: "pubs" }], problems: [] },
    ]);

    expect([...table.parents]).toEqual([["BAR1", "PUBS"]]);
  });

  it("should hold nothing for no file", () => {
    const table = toModelTable([]);

    expect(table.models.size).toBe(0);
    expect(table.parents.size).toBe(0);
  });
});
