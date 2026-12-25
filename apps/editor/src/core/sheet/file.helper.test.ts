import { createDocument, createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import * as files from "../file/file.helper.ts";
import { copyAsText, saveAsText } from "./file.helper.ts";



const TEXT = "@name \"Bank: 1\";\n\na {\n  shadow: 1;\n}\n";

describe("the text of the document on its way out", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useDocumentStore.getState().open(createDocument({ name: "Bank: 1", textdraws: [createTextDraw({ id: "a", name: "a", shadow: 1 })] }));
  });

  it("should be copied whole, printed when the document has none", async () => {
    const clipboard = giveClipboard();

    await copyAsText();
    vi.unstubAllGlobals();

    expect(clipboard.text).toBe(TEXT);
  });

  it("should be saved as a file named after the document, that nothing is tied to", async () => {
    const save = vi.spyOn(files, "saveFile").mockResolvedValue([null, { name: "Bank- 1.tds", modifiedAt: 0, handle: null }]);

    await saveAsText();

    expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ extension: ".tds" }), "Bank- 1.tds", TEXT, null);
  });
});
