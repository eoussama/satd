import { createTextDraw, EFont } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { editTextCommand } from "./edit-text.command.ts";



describe("the edit text command", () => {
  beforeEach(() => {
    for (const [id, font] of [["a", EFont.SUBTITLES], ["b", EFont.MENU], ["sprite", EFont.SPRITE]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, font })));
    }
  });

  it("should be available while one text is selected, and not for none, several or a sprite", () => {
    const available = [[], ["a"], ["a", "b"], ["sprite"]].map((ids) => {
      useDocumentStore.getState().select(ids);

      return editTextCommand.isAvailable();
    });

    expect(available).toEqual([false, true, false, false]);
  });

  it("should ask the field of the text to take the caret, and open the properties for it", () => {
    useSettingsStore.getState().togglePanel(EPanel.PROPERTIES);
    useDocumentStore.getState().select(["a"]);
    editTextCommand.run();

    expect(usePropertiesStore.getState().typing).toBe(true);
    expect(useSettingsStore.getState().settings.panels[EPanel.PROPERTIES].collapsed).toBe(false);

    editTextCommand.run();

    expect(useSettingsStore.getState().settings.panels[EPanel.PROPERTIES].collapsed).toBe(false);
  });
});
