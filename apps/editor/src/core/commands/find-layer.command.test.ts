import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { findLayerCommand } from "./find-layer.command.ts";



describe("the command that finds a layer", () => {
  it("should be available once there is a TextDraw to find, and while a search is there to be changed", () => {
    expect(findLayerCommand.isAvailable()).toBe(false);

    useLayersStore.getState().search(useProjectStore.getState().id, "buy");

    expect(findLayerCommand.isAvailable()).toBe(true);

    useLayersStore.getState().search(useProjectStore.getState().id, "");
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a" })));

    expect(findLayerCommand.isAvailable()).toBe(true);
  });

  it("should open the layers panel and show its list, whose search it asks for", () => {
    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    findLayerCommand.run();

    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(false);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.LAYERS);
    expect(useLayersStore.getState().sought).toBe(true);
  });

  it("should leave an open panel open, and run from a field that is typed in", () => {
    findLayerCommand.run();

    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(false);
    expect(findLayerCommand.whileTyping).toBe(true);
  });
});
