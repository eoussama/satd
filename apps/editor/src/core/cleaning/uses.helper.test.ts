import { createDocument, createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { createCustom } from "../../test/custom.ts";
import { createProject } from "../project/project.helper.ts";
import { holdUses, listProjectUses, listUses, listWindowUses, mergeUses } from "./uses.helper.ts";



const PREVIEW = createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW });
const CAR = { ...PREVIEW, preview: { ...PREVIEW.preview, model: 411 } };
const CRATE = { ...PREVIEW, id: "b", name: "B", preview: { ...PREVIEW.preview, model: 1500 } };
const ICON = createTextDraw({ id: "c", name: "C", font: EFont.SPRITE, text: "colt45:colt45icon" });
const TEXT = createTextDraw({ id: "d", name: "D", text: "LD_BEAT:chit" });

describe("what a project uses of what is kept beside it", () => {
  it("should be the models its previews show, the libraries its sprites name and the files of its custom models", () => {
    const project = createProject(createDocument({ name: "Hud", textdraws: [CAR, ICON, TEXT] }), { customs: [createCustom(-2000)] });
    const { models, libraries, customs } = listProjectUses(project);

    expect([...models]).toEqual([411]);
    expect([...libraries]).toEqual(["colt45"]);
    expect([...customs]).toEqual(["shape-2000", "textures-2000"]);
  });

  it("should be the model the game reads for a number no 16 bits hold", () => {
    expect([...listUses([createDocument({ name: "", textdraws: [{ ...CAR, preview: { ...CAR.preview, model: 65536 + 411 } }] })], []).models]).toEqual([411]);
  });

  it("should count what a step of the history had, before the present and after it", () => {
    const { change, undo } = useDocumentStore.getState();

    change("One", document => ({ ...document, textdraws: [CAR] }));
    change("Two", document => ({ ...document, textdraws: [CRATE] }));
    change("Three", document => ({ ...document, textdraws: [ICON] }));
    undo();
    useCustomStore.getState().open([createCustom(-2000)]);

    const { models, libraries, customs } = mergeUses(listWindowUses());

    expect([...models].toSorted()).toEqual([1500, 411]);
    expect([...libraries]).toEqual(["colt45"]);
    expect(customs.size).toBe(2);
  });

  it("should count what can be brought back, for as long as it can", () => {
    const release = holdUses(listUses([], [createCustom(-2001)]));

    expect(mergeUses(listWindowUses()).customs.has("shape-2001")).toBe(true);

    release();

    expect(mergeUses(listWindowUses()).customs.has("shape-2001")).toBe(false);
  });
});
