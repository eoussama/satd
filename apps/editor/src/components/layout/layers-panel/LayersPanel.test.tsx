import { createTextDraw, EIssueCode, ESeverity } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { ISSUES_PART } from "../../../core/consts/part.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { EHalf } from "../../../core/enums/half.enum.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayersPanel from "./LayersPanel.tsx";



/**
 * @description
 * Render the layers of the side panel for a document with one TextDraw, which has an issue
 */
function panel(): void {
  act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "Score", text: "" }))));
  act(() => useIssuesStore.getState().report([{ code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "The text is empty." }]));
  render(<TooltipProvider><LayersPanel /></TooltipProvider>);
}

describe("the layers of the side panel", () => {
  // What looks for issues is there before the editor shows.
  beforeAll(async () => {
    await ISSUES_PART.load();
  });

  it("should be the panel named Layers, with a tab for the layers and one for the issues", () => {
    panel();

    const region = screen.getByRole("complementary", { name: "Layers" });

    expect(region.contains(screen.getByRole("tab", { name: "Layers" }))).toBe(true);
    expect(region.contains(screen.getByRole("tab", { name: /Issues/ }))).toBe(true);
  });

  it("should show the list of layers first", () => {
    panel();

    expect(screen.getByRole("tab", { name: "Layers" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tree", { name: "Layers" })).toBeDefined();
  });

  it("should show the list of issues from its tab, and the layers again from theirs", () => {
    panel();
    fireEvent.click(screen.getByRole("tab", { name: /Issues/ }));

    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
    expect(screen.getByRole("list", { name: "Issues" })).toBeDefined();
    expect(screen.queryByRole("tree", { name: "Layers" })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Layers" }));

    expect(screen.getByRole("tree", { name: "Layers" })).toBeDefined();
  });

  it("should show the tab the layers store says, wherever that was set from", () => {
    panel();

    act(() => useLayersStore.getState().showTab(ELayersTab.ISSUES));

    expect(screen.getByRole("tab", { name: /Issues/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("list", { name: "Issues" })).toBeDefined();
  });

  it("should say how many issues there are on their tab, and nothing while there is none", () => {
    panel();

    expect(screen.getByRole("tab", { name: /Issues/ }).textContent).toBe("Issues1");

    act(() => useIssuesStore.getState().report([]));

    expect(screen.getByRole("tab", { name: /Issues/ }).textContent).toBe("Issues");
  });

  it("should say how many TextDraws there are at the end of its header", () => {
    panel();

    expect(document.querySelector("[data-slot=layer-count]")?.textContent).toBe("TextDraws: 1");
  });

  it("should keep the list that is not shown as it was left", () => {
    panel();
    fireEvent.click(screen.getByRole("tab", { name: /Issues/ }));

    expect(screen.getByRole("treeitem", { name: /^Score[ ,]/, hidden: true })).toBeDefined();
  });

  it("should still say in its header how many layers and issues there are once it is collapsed, and open on the tab that is pressed", () => {
    panel();

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(screen.queryByRole("treeitem", { hidden: true })).toBeNull();
    expect(screen.getByRole("tab", { name: /Issues/ }).textContent).toBe("Issues1");
    expect(screen.getByRole("tab", { name: "Layers" }).hasAttribute("aria-controls")).toBe(false);
    expect(document.querySelector("[data-slot=layer-count]")?.textContent).toBe("TextDraws: 1");

    // The tab it was left on opens it as well.
    fireEvent.click(screen.getByRole("tab", { name: "Layers" }));

    expect(screen.getByRole("treeitem", { name: /^Score[ ,]/ })).toBeDefined();

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));
    fireEvent.click(screen.getByRole("tab", { name: /Issues/ }));

    expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();
    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });
});
