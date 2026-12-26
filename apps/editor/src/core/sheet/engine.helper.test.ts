import { createDocument, createTextDraw } from "@satd/model";
import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { takeWork } from "../tabs/work.helper.ts";
import { loadEngine, readKeptText, settleKeptText, settleTyping, watchText } from "./engine.helper.ts";



let stop: () => void = () => {};

/**
 * @description
 * Open a project that was kept with a text
 *
 * @param text - The text
 */
function open(text: string): void {
  useSheetStore.getState().open(text);
  useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));
}

describe("the way to the text of the document", () => {
  afterEach(() => {
    stop();
  });

  it("should have a text once the panel is opened, and none before", async () => {
    stop = watchText();

    expect(useSheetStore.getState().said).toBeNull();

    useSettingsStore.getState().togglePanel(EPanel.SHEET);

    await waitFor(() => expect(useSheetStore.getState().said?.reading.source).toBe("@name \"Untitled\";\n"));
  });

  it("should have none while the panel shows the Pawn code, until it is asked for the text", async () => {
    stop = watchText();
    useSettingsStore.getState().setEditor({ sheetTab: ESheetTab.PAWN });
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    await loadEngine();

    expect(useSheetStore.getState().said).toBeNull();

    useSettingsStore.getState().setEditor({ sheetTab: ESheetTab.TEXT });

    await waitFor(() => expect(useSheetStore.getState().said?.reading.source).toBe("@name \"Untitled\";\n"));
  });

  it("should take up the text of a project that was kept with one, though the panel is closed", async () => {
    stop = watchText();
    open("// Mine\na { }\n");

    await waitFor(() => expect(useSheetStore.getState().said?.document).toBe(useDocumentStore.getState().history.present.state));
  });

  it("should be said to be missing by the panel alone where that shows the text, and in a toast where only the project has one", async () => {
    const { toasts, stop: stopRecording } = recordToasts();
    const load = vi.spyOn(ENGINE_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);
    const get = vi.spyOn(ENGINE_PART, "get").mockReturnValue(null);

    stop = watchText();
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());

    expect(toasts).toEqual([]);

    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    open("// Mine\na { }\n");

    await vi.waitFor(() => expect(toasts.map(toast => toast.description)).toEqual(["The text of the document could not be loaded. Check the connection and try again."]));

    load.mockRestore();
    get.mockRestore();
    stopRecording();
  });

  describe("what is kept with the project", () => {
    it("should be nothing while the user typed none of it", async () => {
      expect(readKeptText()).toBeNull();

      stop = watchText();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());

      expect(readKeptText()).toBeNull();
    });

    it("should be the text it was opened with, until it is taken up", () => {
      open("// Mine\na { }\n");

      expect(readKeptText()).toBe("// Mine\na { }\n");
    });

    it("should have what was done on the canvas in it, though the panel is closed", async () => {
      stop = watchText();
      open("// Mine\na { }\n");
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());
      useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "a", shadow: 0 })] }));

      expect(readKeptText()).toBe("// Mine\na { shadow: 0; }\n");
    });

    it("should be the text of the user's again once it is redone with the panel closed", async () => {
      const engine = await loadEngine();
      const typed = "@name \"Untitled\";\n// Mine\na { }\n";

      stop = watchText();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());
      engine?.typeSheet(typed, { start: 18, end: 18, text: typed.slice(18) }, { key: null, joins: false, from: 18, to: 18 });
      useDocumentStore.getState().undo();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(readKeptText()).toBeNull();

      useDocumentStore.getState().redo();

      expect(readKeptText()).toBe(typed);
    });

    it("should be read of a project whose tab is not on from what the window has of it, whatever is on by then", async () => {
      stop = watchText();
      open("// Mine\na { }\n");

      const untaken = takeWork();

      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());
      useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "a", shadow: 0 })] }));

      const aside = takeWork();

      open("// Another\na { }\n");

      expect(readKeptText(aside)).toBe("// Mine\na { shadow: 0; }\n");
      expect(readKeptText(untaken)).toBe("// Mine\na { }\n");

      // One that was undone before it was left has the text the user typed for it.
      expect(readKeptText({ ...aside, document: { ...aside.document, history: { ...aside.document.history, past: [], present: aside.document.history.past[0]! } } })).toBe("// Mine\na { }\n");
    });

    it("should be nothing for a project whose tab is not on while the user typed none of it", async () => {
      stop = watchText();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());

      expect(readKeptText(takeWork())).toBeNull();
    });

    it("should be brought to the document of a project whose tab is not on a slice at a time, and be there for when it is on again", async () => {
      stop = watchText();
      open("// Mine\na { }\n");
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: Array.from({ length: 300 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, shadow: 0 })) }));

      const aside = takeWork();

      await settleKeptText(aside);

      expect(readKeptText(aside)?.match(/shadow: 0/g)).toHaveLength(300);
    });

    it("should be without what is half typed, which stays to be typed on", async () => {
      const engine = await loadEngine();

      stop = watchText();
      open("a { }\n");
      await waitFor(() => expect(useSheetStore.getState().said).not.toBeNull());
      engine?.typeSheet("a  }\n", { start: 2, end: 3, text: "" }, { key: null, joins: true, from: 2, to: 2 });

      expect(readKeptText()).toBe("a { }\n");
      expect(useSheetStore.getState().draft?.source).toBe("a  }\n");

      settleTyping();

      expect(useSheetStore.getState().draft).toBeNull();
      expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
      expect(readKeptText()).toBe("a  }\n");
    });
  });
});
