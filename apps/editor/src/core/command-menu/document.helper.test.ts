import { ESeverity } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { fillDocument, findRow } from "../../test/menu.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { listIssueItems, listTextDrawItems } from "./document.helper.ts";



describe("going to things from the command menu", () => {
  beforeEach(() => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 });
    fillDocument({ id: "Speedo", text: "120 km/h, fast", position: { x: 20, y: 20 } }, { id: "Far", text: "Away", position: { x: 6000, y: 6000 } });
    useDocumentStore.getState().select([]);
  });

  it("should list the TextDraws in the order of the layers, with what each shows", () => {
    expect(listTextDrawItems().map(item => [item.title, item.value])).toEqual([["Far", "Away"], ["Speedo", "120 km/h, fast"]]);
  });

  it("should list them anew only once they are others", () => {
    const items = listTextDrawItems();

    useDocumentStore.getState().select(["Speedo"]);

    expect(listTextDrawItems()).toBe(items);

    fillDocument({ id: "Third" });

    expect(listTextDrawItems()).toHaveLength(3);
  });

  it("should select a TextDraw alone and bring it into view", () => {
    const { camera } = useViewStore.getState();

    findRow(listTextDrawItems(), "textdraw:Speedo").run?.();

    expect(useDocumentStore.getState().selection).toEqual(["Speedo"]);
    expect(useLayersStore.getState().active).toBe("Speedo");
    expect(useViewStore.getState().camera).toBe(camera);

    findRow(listTextDrawItems(), "textdraw:Far").run?.();

    expect(useDocumentStore.getState().selection).toEqual(["Far"]);
    expect(useViewStore.getState().camera).not.toBe(camera);
  });

  it("should go to an issue: to its TextDraw, with the list of issues shown", () => {
    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
    useIssuesStore.getState().report([
      { code: "text-length" as never, severity: ESeverity.ERROR, message: "The text is too long.", textdrawId: "Far" },
      { code: "limit" as never, severity: ESeverity.WARNING, message: "There are too many.", textdrawId: null },
    ]);

    expect(listIssueItems().map(item => [item.title, item.value])).toEqual([["Far", "The text is too long."], ["Document", "There are too many."]]);

    listIssueItems()[0]?.run?.();

    expect(useDocumentStore.getState().selection).toEqual(["Far"]);
    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(false);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });
});
