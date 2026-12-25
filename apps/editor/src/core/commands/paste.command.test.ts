import { createDocument, createTextDraw, serializeDocument } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { pasteCommand } from "./paste.command.ts";



describe("the paste command", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should add the TextDraws the clipboard holds", async () => {
    const clipboard = giveClipboard();

    clipboard.text = serializeDocument(createDocument({ name: "One", textdraws: [createTextDraw({ id: "z", name: "z" })] }));

    expect(pasteCommand.isAvailable()).toBe(true);

    pasteCommand.run();

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1));
  });
});
