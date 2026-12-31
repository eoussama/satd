import type { ITestClipboard } from "../../test/clipboard.ts";
import type { IToastRecording } from "../../test/toasts.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { recordToasts } from "../../test/toasts.ts";
import { GUIDE_PART } from "../consts/part.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import * as files from "../file/file.helper.ts";
import { copyAsText, copyGuide, saveAsText } from "./file.helper.ts";
import { buildGuide } from "./guide.helper.ts";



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

  describe("with the guide for AI chats", () => {
    let clipboard: ITestClipboard;
    let toasts: IToastRecording;

    beforeEach(() => {
      clipboard = giveClipboard();
      toasts = recordToasts();
    });

    afterEach(() => {
      toasts.stop();
      vi.unstubAllGlobals();
    });

    it("should be copied behind it, and that is said", async () => {
      await copyGuide();

      expect(clipboard.text).toBe(buildGuide(TEXT));
      expect(toasts.toasts.map(toast => toast.description)).toEqual(["Copied the guide with the text of this screen. Paste it into an AI chat, and say what you want."]);
    });

    it("should be left out while the document has no TextDraw", async () => {
      useDocumentStore.getState().open(createDocument({ name: "Untitled" }));
      await copyGuide();

      expect(clipboard.text).toBe(buildGuide(null));
      expect(toasts.toasts.map(toast => toast.description)).toEqual(["Copied the guide. Paste it into an AI chat, and say what you want."]);
    });

    it("should copy nothing when the guide could not be loaded, which is said", async () => {
      vi.spyOn(GUIDE_PART, "get").mockReturnValueOnce(null);
      vi.spyOn(GUIDE_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
      await copyGuide();

      expect(clipboard.text).toBe("");
      expect(toasts.toasts.map(toast => toast.description)).toEqual(["The guide could not be loaded. Check the connection and try again."]);
    });
  });
});
