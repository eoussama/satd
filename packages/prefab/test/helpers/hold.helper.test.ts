import type { IPrefab } from "../../src/index.ts";

import { describe, expect, it } from "vitest";

import { canHold, holdsPrefab } from "../../src/index.ts";
import { BUTTON, draw, put } from "../fixtures/prefab.fixture.ts";



describe("prefabs in one another", () => {
  const card: IPrefab = { ...BUTTON, id: "card", document: put(draw(), BUTTON) };
  const page: IPrefab = { ...BUTTON, id: "page", document: put(draw(), card) };
  const prefabs = new Map([BUTTON, card, { ...page, document: put(page.document, { ...BUTTON, id: "gone" }) }].map(prefab => [prefab.id, prefab]));

  it("should be told from what is in what is in them", () => {
    expect(holdsPrefab(prefabs, "card", "b1")).toBe(true);
    expect(holdsPrefab(prefabs, "page", "b1")).toBe(true);
    expect(holdsPrefab(prefabs, "b1", "page")).toBe(false);
    expect(holdsPrefab(prefabs, "gone", "b1")).toBe(false);
  });

  it("should never be in themselves", () => {
    expect(canHold(prefabs, "b1", "b1")).toBe(false);
    expect(canHold(prefabs, "b1", "page")).toBe(false);
    expect(canHold(prefabs, "page", "b1")).toBe(true);
    expect(canHold(prefabs, "card", "gone")).toBe(true);
  });

  it("should come to an end where they are in each other all the same, as two windows can bring about", () => {
    const loop = new Map([card, { ...BUTTON, document: put(draw(), card) }].map(prefab => [prefab.id, prefab]));

    expect(holdsPrefab(loop, "card", "card")).toBe(true);
    expect(holdsPrefab(loop, "card", "other")).toBe(false);
  });
});
