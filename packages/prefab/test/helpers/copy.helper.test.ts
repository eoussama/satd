import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { readParts } from "../../src/index.ts";
import { edit, put } from "../fixtures/prefab.fixture.ts";
import { CARD } from "../fixtures/setting.fixture.ts";



describe("what of a copy is a part of its prefab", () => {
  it("should be read once for a document, however many copies somebody asks for one after the other", () => {
    const shop = put(createDocument({ name: "Shop" }), CARD);
    const parts = readParts(shop);
    const other = edit(shop, "price", { text: "$5" });

    expect(readParts(shop)).toBe(parts);
    expect(readParts(other).get("Card")?.textdraws.get("price")?.text).toBe("$5");
    expect(readParts(shop)).toEqual(parts);
  });
});
