import { describe, expect, it } from "vitest";

import { listPlain } from "./plain.helper.ts";



describe("the projects that are no prefab", () => {
  const project = { id: "one", name: "One", count: 1, updatedAt: 1 };

  it("should be left of what the browser keeps, in their order", () => {
    expect(listPlain([project, { ...project, id: "p", isPrefab: true }, { ...project, id: "two" }]).map(({ id }) => id)).toEqual(["one", "two"]);
  });

  it("should be the very list where there is no prefab in it", () => {
    const projects = [project];

    expect(listPlain(projects)).toBe(projects);
  });
});
