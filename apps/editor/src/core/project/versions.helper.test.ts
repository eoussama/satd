import { createDocument, createTextDraw, groupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { makePalette } from "../../test/palettes.ts";
import { createProject } from "./project.helper.ts";
import { createVersionQuestion, describeDifference } from "./versions.helper.ts";



const A = createTextDraw({ id: "a", name: "A" });
const B = createTextDraw({ id: "b", name: "B" });
const C = createTextDraw({ id: "c", name: "C" });

/**
 * @description
 * Make a document of some TextDraws
 *
 * @param textdraws - The TextDraws
 * @returns The document
 */
function of(...textdraws: ReadonlyArray<typeof A>): ReturnType<typeof createDocument> {
  return createDocument({ name: "Hud", textdraws });
}

describe("two versions of a project", () => {
  it("should be told apart by the TextDraws only one has, and the ones that are not the same", () => {
    expect(describeDifference(of(A, B), of(A))).toBe("1 TextDraw is only in this browser.");
    expect(describeDifference(of(A), of(A, B, C))).toBe("2 TextDraws are only in the file.");
    expect(describeDifference(of(A), of(A, B), "the clipboard")).toBe("1 TextDraw is only in the clipboard.");
    expect(describeDifference(of(A, B), of({ ...A, text: "x" }, { ...B, text: "y" }))).toBe("2 TextDraws are in both and not the same.");
    expect(describeDifference(of(A, B), of({ ...A, text: "x" }, C)))
      .toBe("1 TextDraw is only in this browser, 1 TextDraw is only in the file, and 1 TextDraw is in both and not the same.");
  });

  it("should be said to differ in the rest when their TextDraws are the same", () => {
    const same = "Their TextDraws are the same. What differs is their order, their groups, the name, the guides, or how the editor shows or exports them.";

    expect(describeDifference(of(A, B), of(B, A))).toBe(same);
    expect(describeDifference(of(A, B), groupMembers(of(A, B), { groups: [], textdraws: [A.id] }, { id: "g", name: "Card" }))).toBe(same);
  });

  it("should be said to differ in their palettes as well where either has any", () => {
    const palettes = [makePalette("shop", { gold: 1 })];

    expect(describeDifference(of(A), { ...of(A), palettes })).toBe("Their TextDraws are the same. What differs is their palettes, their order, their groups, the name, the guides, or how the editor shows or exports them.");
    expect(describeDifference({ ...of({ ...A, color: 1, named: { color: { palette: "shop", color: "gold" } } }), palettes }, of({ ...A, color: 1 }))).toBe("1 TextDraw is in both and not the same.");
  });

  it("should be set side by side with what each holds, and only say that they differ when nothing ties them", () => {
    const file = { name: "hud.satd.json", text: "", modifiedAt: 1000, handle: null };
    const question = createVersionQuestion(file, createProject(of(A)), createProject(of(A, B)), 2000, null);

    expect(question.title).toBe("Which Hud do you want to go on with?");
    expect(question.message).toBe("This browser has the project of hud.satd.json already, and the two are not the same. 1 TextDraw is only in this browser.");
    expect(question.versions).toMatchObject([{ title: "In this browser", name: "Hud", count: 2, changedAt: 2000 }, { title: "In the file", name: "Hud", count: 1, changedAt: 1000 }]);
  });
});
