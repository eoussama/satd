import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { typed } from "../../test/typing.ts";
import { addTextDraw, renameDocument } from "../document/document.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { readShownDocument } from "./shown.helper.ts";



describe("the document as it is drawn", () => {
  beforeEach(() => {
    for (const [id, text] of [["a", "Item ~y shop"], ["b", "Other"]] as const) {
      useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id, name: id, text })));
    }
  });

  it("should be the very document while nothing is typed, and while all of what is typed is drawn", () => {
    const document = useDocumentStore.getState().history.present.state;

    expect(readShownDocument()).toBe(document);

    useTypingStore.getState().show(typed("Item"));
    expect(readShownDocument()).toBe(document);
  });

  it("should have the text that is typed without what is left out of it, and everything else as it is", () => {
    const document = useDocumentStore.getState().history.present.state;

    useTypingStore.getState().show(typed("Item ~y shop", 7));

    const shown = readShownDocument();

    expect(shown.textdraws.map(({ text }) => text)).toEqual(["Item  shop", "Other"]);
    expect(shown.textdraws[1]).toBe(document.textdraws[1]);
    expect(document.textdraws[0]?.text).toBe("Item ~y shop");
  });

  it("should have it left out of every other text that says the same, as of those that take one setting of a prefab", () => {
    useDocumentStore.getState().change("Edit text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, text: "Item ~y shop" })) }));
    useTypingStore.getState().show(typed("Item ~y shop", 7));

    expect(readShownDocument().textdraws.map(({ text }) => text)).toEqual(["Item  shop", "Item  shop"]);
  });

  it("should be the same one until what is drawn or the document changes, whatever the caret does", () => {
    useTypingStore.getState().show(typed("Item ~y shop", 7));

    const shown = readShownDocument();

    useTypingStore.getState().show(typed("Item ~y shop", 7, 7, { isLit: false }));
    expect(readShownDocument()).toBe(shown);

    useTypingStore.getState().show(typed("Item ~y shop", 0));
    expect(readShownDocument()).not.toBe(shown);

    const next = readShownDocument();

    useDocumentStore.getState().change("Rename", document => renameDocument(document, "Other name"));
    expect(readShownDocument()).not.toBe(next);
    expect(readShownDocument().name).toBe("Other name");
  });

  it("should be what is laid out, so that the letters and the frame are where they were", () => {
    useTypingStore.getState().show(typed("Item ~y shop", 7));

    const { layouts } = readScreenLayout();

    useTypingStore.getState().show(null);

    // The message the client puts in place of the text is another text altogether.
    expect(JSON.stringify(layouts.get("a")?.bounds)).not.toBe(JSON.stringify(readScreenLayout().layouts.get("a")?.bounds));
  });
});
