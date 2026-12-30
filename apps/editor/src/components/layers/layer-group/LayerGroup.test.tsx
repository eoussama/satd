import type { ILayerGroupProps } from "../../../core/types/props/layer-group.props.type.ts";
import type { ILayerGroupRow } from "../../../core/types/layer.type.ts";

import { ESeverity } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LAYER_INDENT } from "../../../core/consts/layers.const.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { getSelectedUnits, toGroupUnit } from "../../../core/group/unit.helper.ts";
import { toLayerRows } from "../../../core/layers/rows.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { editNest } from "../../../test/groups.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerGroup from "./LayerGroup.tsx";



/**
 * @description
 * Render the row of the group Card, which holds b, c and Icon with p1, under the global scope
 *
 * @param change - What differs from a plain row
 * @param row - What differs from what the row is of
 * @returns The row
 */
function group(change: Partial<ILayerGroupProps> = {}, row: Partial<ILayerGroupRow> = {}): HTMLElement {
  const document = useDocumentStore.getState().history.present.state;
  const found = toLayerRows(document).findLast((entry): entry is ILayerGroupRow => entry.type === "group")!;

  render(
    <TooltipProvider>
      <LayerGroup
        row={{ ...found, ...row }}
        top={28}
        selected={false}
        within={false}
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
 * Find one of the marks of the row
 *
 * @param item - The row
 * @param name - What the mark does
 * @returns The mark
 */
function action(item: HTMLElement, name: string): HTMLElement {
  return item.querySelector<HTMLElement>(`[data-row-action=${name}]`)!;
}

describe("the row of a group", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", "c", { Icon: ["p1"] }] });
  });

  it("should be an item of a tree that says its name, how much is in it, how deep it is and whether it is open", () => {
    const item = group();

    expect(item.getAttribute("aria-label")).toBe("Card 2 of 3 TextDraws, group");
    expect(item.getAttribute("aria-expanded")).toBe("false");
    expect(item.getAttribute("aria-level")).toBe("1");
    expect(item.getAttribute("aria-posinset")).toBe("1");
    expect(item.getAttribute("aria-setsize")).toBe("2");
    expect(item.textContent).toContain("Card");
    expect(item.textContent).toContain("2 of 3");
    expect(item.style.top).toBe("28px");
  });

  it("should stand further to the right in another group", () => {
    const flat = Number.parseInt(group().style.paddingLeft, 10);

    screen.getByRole("treeitem").remove();

    expect(Number.parseInt(group({}, { depth: 1 }).style.paddingLeft, 10)).toBe(flat + LAYER_INDENT);
  });

  it("should open and close with its arrow, and select nothing", () => {
    const item = group();

    expect(action(item, "fold").getAttribute("title") ?? action(item, "fold").getAttribute("aria-label")).not.toBe("");

    fireEvent.click(action(item, "fold"));

    expect(useLayersStore.getState().opened.get(useProjectStore.getState().id)).toEqual(new Set(["Card"]));
    expect(getSelectedUnits()).toEqual([]);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });

  it("should lock and hide all that is in it, of both scopes, and say when that is so of some alone", () => {
    const item = group();

    fireEvent.click(action(item, "lock"));

    expect([...useDocumentStore.getState().locked].sort()).toEqual(["b", "c", "p1"]);

    act(() => useDocumentStore.getState().setLocked(["c"], false));

    expect(item.getAttribute("aria-label")).toBe("Card 2 of 3 TextDraws, group, some locked");
    expect(action(item, "lock").querySelector("[data-partial]") ?? action(item, "lock").closest("[data-partial]")).not.toBeNull();

    // One press makes it so of all of them, and the next of none.
    fireEvent.click(action(item, "lock"));

    expect(useDocumentStore.getState().locked.size).toBe(3);

    fireEvent.click(action(item, "lock"));

    expect(useDocumentStore.getState().locked.size).toBe(0);

    fireEvent.click(action(item, "hide"));

    expect([...useDocumentStore.getState().hidden].sort()).toEqual(["b", "c", "p1"]);
    expect(item.dataset.hidden).toBe("true");
  });

  it("should show the worst issue in it, and go to the issues with the group selected", () => {
    const item = group({ severity: ESeverity.WARNING });

    fireEvent.click(action(item, "issues"));

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should be lit while the pointer is over it, here or on the canvas", () => {
    const item = group();

    expect(item.dataset.hovered).toBeUndefined();

    act(() => useHoverStore.getState().hover("b", "Card"));

    expect(item.dataset.hovered).toBe("true");
  });

  it("should leave the place of its name to the field it is renamed in", () => {
    expect(group({ renaming: true }).querySelector("[data-layer-name]")).toBeNull();
  });
});
