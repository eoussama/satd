import type { ITextDraw } from "@satd/model";

import type { ILayerActionProps } from "../../../core/types/props/layer-action.props.type.ts";
import type { ILayerRowProps } from "../../../core/types/props/layer-row.props.type.ts";

import { createTextDraw, EFont, ESeverity } from "@satd/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LAYER_INDENT } from "../../../core/consts/layers.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerRow from "./LayerRow.tsx";



const TEXT = createTextDraw({ id: "a", name: "Score", text: "~y~Score: 100" });

/**
 * @description
 * Render the row of a TextDraw, which the document holds
 *
 * @param textdraw - The TextDraw
 * @param change - What differs from a plain row
 * @returns The row
 */
function row(textdraw: ITextDraw = TEXT, change: Partial<ILayerRowProps> = {}): HTMLElement {
  act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, textdraw)));

  render(
    <TooltipProvider>
      <LayerRow
        textdraw={textdraw}
        top={56}
        depth={0}
        within={false}
        position={2}
        count={5}
        selected={false}
        active={false}
        severity={null}
        renaming={false}
        dragged={false}
        {...change}
      />
    </TooltipProvider>,
  );

  return screen.getByRole("treeitem");
}

/**
 * @description
 * Find one of the marks at the end of a row
 *
 * @param item - The row
 * @param name - What the mark does
 * @returns The mark
 */
function action(item: HTMLElement, name: ILayerActionProps["action"]): HTMLElement {
  return item.querySelector<HTMLElement>(`[data-row-action=${name}]`)!;
}

describe("the layer row", () => {
  it("should be an item of a tree named after its TextDraw and all that the row shows, which says where it is in the list", () => {
    const item = row();

    expect(item.getAttribute("aria-label")).toBe("Score ~y~Score: 100, Text");
    expect(item.getAttribute("aria-posinset")).toBe("2");
    expect(item.getAttribute("aria-setsize")).toBe("5");
    expect(item.getAttribute("aria-level")).toBe("1");
    expect(item.id).toBe("layer-a");
    expect(item.style.top).toBe("56px");
  });

  it("should show the name of its TextDraw and its text, tokens included", () => {
    const item = row();

    expect(item.textContent).toContain("Score");
    expect(item.textContent).toContain("~y~Score: 100");
  });

  it("should show the name of the model of a preview once the game's names are known", () => {
    const item = row(createTextDraw({ id: "p", name: "Bin", font: EFont.PREVIEW, preview: { model: 1337, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] } }));

    expect(item.textContent).toContain("Model 1337");
    act(() => useModelStore.getState().take(new Map([[1337, "BinNt07_LA"]])));
    expect(item.textContent).toContain("BinNt07_LA (1337)");
  });

  it("should say its name and its text whole in their tooltips, since what is too long for the row is cut", () => {
    const item = row(createTextDraw({ id: "a", name: "Speedometer_needle", text: "~r~A long text that the row cuts" }));

    expect(screen.getByText("Speedometer_needle").title).toBe("Speedometer_needle");
    expect(screen.getByText("~r~A long text that the row cuts").title).toBe("~r~A long text that the row cuts");
    expect(item.title).toBe("");
  });

  it("should show the icon of the kind of its TextDraw", () => {
    const item = row(createTextDraw({ id: "s", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc" }));

    expect(item.querySelector("[data-kind]")?.getAttribute("data-kind")).toBe("sprite");
  });

  it("should have a mark when players can click its TextDraw, and say so in its name", () => {
    expect(row().querySelector("[data-slot=click-mark]")).toBeNull();

    cleanup();

    const item = row({ ...TEXT, selectable: true });

    expect(item.querySelector("[data-slot=click-mark]")).not.toBeNull();
    expect(item.getAttribute("aria-label")).toBe("Score ~y~Score: 100, Text, players can click it");
  });

  it("should stand further to the right in a group, and say how deep", () => {
    const flat = Number.parseInt(row().style.paddingLeft, 10);

    cleanup();

    const item = row(TEXT, { depth: 2 });

    expect(Number.parseInt(item.style.paddingLeft, 10)).toBe(flat + LAYER_INDENT * 2);
    expect(item.getAttribute("aria-level")).toBe("3");
  });

  it("should say whether its TextDraw is selected", () => {
    expect(row(TEXT, { selected: true }).getAttribute("aria-selected")).toBe("true");
  });

  it("should not be selected unless told", () => {
    expect(row().getAttribute("aria-selected")).toBe("false");
  });

  it("should be lit while the pointer is over its TextDraw, here or on the canvas", () => {
    const item = row();

    expect(item.hasAttribute("data-hovered")).toBe(false);

    act(() => useHoverStore.getState().hover("a"));

    expect(item.hasAttribute("data-hovered")).toBe(true);

    act(() => useHoverStore.getState().hover("b"));

    expect(item.hasAttribute("data-hovered")).toBe(false);
  });

  it("should hide its TextDraw in the editor from its button, and show it again", () => {
    const item = row();
    const mark = action(item, "hide");

    expect(mark.dataset.shown).toBeUndefined();

    fireEvent.click(mark);

    expect(useDocumentStore.getState().hidden.has("a")).toBe(true);
    expect(mark.dataset.shown).toBe("true");
    expect(item.hasAttribute("data-hidden")).toBe(true);
    expect(item.getAttribute("aria-label")).toBe("Score ~y~Score: 100, Text, hidden");

    fireEvent.click(mark);

    expect(useDocumentStore.getState().hidden.has("a")).toBe(false);
  });

  it("should lock its TextDraw in the editor from its button, and unlock it", () => {
    const item = row();
    const mark = action(item, "lock");

    fireEvent.click(mark);

    expect(useDocumentStore.getState().locked.has("a")).toBe(true);
    expect(mark.dataset.shown).toBe("true");
    expect(item.hasAttribute("data-locked")).toBe(true);

    fireEvent.click(mark);

    expect(useDocumentStore.getState().locked.has("a")).toBe(false);
  });

  it("should hold no button, which a row of a list cannot", () => {
    row(TEXT, { severity: ESeverity.ERROR });

    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(document.querySelectorAll("[tabindex]")).toHaveLength(0);
  });

  it("should carry no mark while its TextDraw has no issue", () => {
    expect(row().querySelector("[data-severity]")).toBeNull();
  });

  it("should carry the mark of the worst issue of its TextDraw", () => {
    expect(row(TEXT, { severity: ESeverity.WARNING }).querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("warning");
  });

  it("should select its TextDraw and show the list of issues from its mark", () => {
    row(TEXT, { severity: ESeverity.ERROR });
    fireEvent.click(action(screen.getByRole("treeitem", { name: /, error$/ }), "issues"));

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should leave the place of its name free while its TextDraw is renamed, for the field the list puts there", () => {
    const item = row(TEXT, { renaming: true });

    expect(item.querySelector("[data-layer-name]")).toBeNull();
    expect(item.getAttribute("aria-label")).toContain("Score");
  });

  it("should say that it is the row the keyboard is on, and that it is dragged", () => {
    const item = row(TEXT, { active: true, dragged: true });

    expect(item.hasAttribute("data-active")).toBe(true);
    expect(item.classList.contains("opacity-50")).toBe(true);
  });
});
