import { createTextDraw, EFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { layGuides } from "../../test/guides.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { editContentCommand } from "./edit-content.command.ts";



describe("the edit content command", () => {
  beforeEach(() => {
    const textdraws = [
      createTextDraw({ id: "text", name: "text", text: "Text" }),
      createTextDraw({ id: "titled", name: "titled", text: "Text", useBox: true }),
      createTextDraw({ id: "box", name: "box", text: "_", useBox: true }),
      createTextDraw({ id: "sprite", name: "sprite", font: EFont.SPRITE }),
      createTextDraw({ id: "preview", name: "preview", font: EFont.PREVIEW }),
    ];

    for (const textdraw of textdraws) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, textdraw));
    }
  });

  it("should be available while one TextDraw is selected, and not for none or several", () => {
    const available = [[], ["text"], ["text", "box"], ["sprite"]].map((ids) => {
      useDocumentStore.getState().select(ids);

      return editContentCommand.isAvailable();
    });

    expect(available).toEqual([false, true, false, true]);
  });

  it("should ask for what makes the TextDraw what it is", () => {
    const asked = ["text", "titled", "box", "sprite", "preview"].map((id) => {
      useDocumentStore.getState().select([id]);
      editContentCommand.run();

      return usePropertiesStore.getState().asked;
    });

    expect(asked).toEqual([EAsk.TEXT, EAsk.TEXT, EAsk.BOX_COLOR, EAsk.SPRITE, EAsk.MODEL]);
  });

  it("should ask for the number of the guide that is selected", () => {
    layGuides([EAxis.X, 320]);
    useDocumentStore.getState().select([]);
    useGuideStore.getState().select("x320");

    expect(editContentCommand.isAvailable()).toBe(true);

    editContentCommand.run();

    expect(usePropertiesStore.getState().asked).toBe(EAsk.GUIDE);
  });

  it("should put one in the middle first while a tool is taken up that draws, and ask for what makes that one what it is", () => {
    useDocumentStore.getState().select([]);
    useToolStore.getState().take(ETextDrawKind.SPRITE);

    expect(editContentCommand.isAvailable()).toBe(true);

    editContentCommand.run();

    const { history, selection } = useDocumentStore.getState();
    const added = history.present.state.textdraws.at(-1);

    expect(history.present.state.textdraws).toHaveLength(6);
    expect(added).toMatchObject({ font: EFont.SPRITE, position: { x: 288, y: 192 } });
    expect(selection).toEqual([added?.id]);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.SPRITE);
    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should open the properties for it", () => {
    useSettingsStore.getState().togglePanel(EPanel.PROPERTIES);
    useDocumentStore.getState().select(["text"]);
    editContentCommand.run();

    expect(useSettingsStore.getState().settings.panels[EPanel.PROPERTIES].collapsed).toBe(false);

    editContentCommand.run();

    expect(useSettingsStore.getState().settings.panels[EPanel.PROPERTIES].collapsed).toBe(false);
  });
});
