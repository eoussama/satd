import { createDocument, createTextDraw } from "@satd/model";
import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { loadEngine, readKeptText, settleTyping, watchText } from "./engine.helper.ts";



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

  it("should take up the text of a project that was kept with one, though the panel is closed", async () => {
    stop = watchText();
    open("// Mine\na { }\n");

    await waitFor(() => expect(useSheetStore.getState().said?.document).toBe(useDocumentStore.getState().history.present.state));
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
