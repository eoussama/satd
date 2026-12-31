import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { readProjectMark } from "../project/mark.helper.ts";
import { amendDocument } from "./amend.helper.ts";



const DOCUMENT = createDocument({ name: "Bank", textdraws: ["a", "b"].map(id => createTextDraw({ id, name: id })) });
const GROUPED = createDocument({ ...DOCUMENT, groups: [{ id: "g", name: "g", group: null }], textdraws: DOCUMENT.textdraws.map(textdraw => ({ ...textdraw, group: "g" })) });

describe("amending a document", () => {
  it("should be no step, and leave what is selected, hidden and locked", () => {
    useDocumentStore.getState().open(DOCUMENT, ["a"], ["b"]);
    useDocumentStore.getState().select(["b"]);
    amendDocument(GROUPED);

    const { hidden, history, locked, selection } = useDocumentStore.getState();

    expect(history.present.state).toBe(GROUPED);
    expect(history.past).toEqual([]);
    expect([[...hidden], [...locked], selection]).toEqual([["a"], ["b"], ["b"]]);
  });

  it("should leave a project that is kept, and one that is as its file, as it was", () => {
    useDocumentStore.getState().open(DOCUMENT);
    useProjectStore.getState().settle(readProjectMark(), null);

    const mark = readProjectMark();

    useProjectStore.setState({ file: { handle: null, name: "bank.satd", mark, left: { ...mark, document: GROUPED } } as never });
    amendDocument(GROUPED);

    const { file, kept } = useProjectStore.getState();

    expect(kept?.document).toBe(GROUPED);
    expect(file?.mark.document).toBe(GROUPED);
    expect(file?.left?.document).toBe(GROUPED);
  });

  it("should take one for kept as well that a step made another of, with nothing in it other", () => {
    useDocumentStore.getState().open(DOCUMENT);
    useProjectStore.getState().settle(readProjectMark(), null);
    useDocumentStore.getState().change("Rename palette", document => ({ ...document }));
    amendDocument(GROUPED);

    expect(useProjectStore.getState().kept?.document).toBe(GROUPED);
  });
});
