import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { listIds, toRenamedId } from "./id.helper.ts";



describe("the id of a TextDraw", () => {
  it("should be listed with those of the others of the document", () => {
    const document = createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "b", name: "B" }), createTextDraw({ id: "a", name: "A" })] });

    expect([...listIds(document)]).toEqual(["b", "a"]);
  });

  it("should follow the name it came from", () => {
    expect(toRenamedId("row", "row", "title", new Set())).toBe("title");
    expect(toRenamedId("row#12", "row", "title", new Set(["title"]))).toBe("title#2");
  });

  it("should stay when it came from elsewhere", () => {
    expect(toRenamedId("4f1c", "row", "title", new Set())).toBe("4f1c");
    expect(toRenamedId("row#", "row", "title", new Set())).toBe("row#");
    expect(toRenamedId("row#2b", "row", "title", new Set())).toBe("row#2b");
    expect(toRenamedId("rows", "row", "title", new Set())).toBe("rows");
  });
});
