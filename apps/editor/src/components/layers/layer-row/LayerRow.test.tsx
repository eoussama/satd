import type { ITextDraw } from "@satd/model";

import type { ILayerRowProps } from "../../../core/types/props/layer-row.props.type.ts";

import { createTextDraw, EFont, ESeverity } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
        position={2}
        count={5}
        selected={false}
        active={false}
        severity={null}
        renaming={false}
        dragged={false}
        onRenamed={() => {}}
        {...change}
      />
    </TooltipProvider>,
  );

  return screen.getByRole("option");
}

describe("the layer row", () => {
  it("should be an option named after its TextDraw, which says where it is in the list", () => {
    const option = row();

    expect(option.getAttribute("aria-label")).toBe("Score");
    expect(option.getAttribute("aria-posinset")).toBe("2");
    expect(option.getAttribute("aria-setsize")).toBe("5");
    expect(option.id).toBe("layer-a");
    expect(option.style.top).toBe("56px");
  });

  it("should show the name of its TextDraw and its text, tokens included", () => {
    const option = row();

    expect(option.textContent).toContain("Score");
    expect(option.textContent).toContain("~y~Score: 100");
  });

  it("should show the name of the model of a preview once the game's names are known", () => {
    const option = row(createTextDraw({ id: "p", name: "Bin", font: EFont.PREVIEW, preview: { model: 1337, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] } }));

    expect(option.textContent).toContain("Model 1337");
    act(() => useModelStore.getState().take(new Map([[1337, "BinNt07_LA"]])));
    expect(option.textContent).toContain("BinNt07_LA (1337)");
  });

  it("should say its name and its text whole in their tooltips, since what is too long for the row is cut", () => {
    const option = row(createTextDraw({ id: "a", name: "Speedometer_needle", text: "~r~A long text that the row cuts" }));

    expect(screen.getByText("Speedometer_needle").title).toBe("Speedometer_needle");
    expect(screen.getByText("~r~A long text that the row cuts").title).toBe("~r~A long text that the row cuts");
    expect(option.title).toBe("");
  });

  it("should show the icon of the kind of its TextDraw", () => {
    const option = row(createTextDraw({ id: "s", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc" }));

    expect(option.querySelector("[data-kind]")?.getAttribute("data-kind")).toBe("sprite");
  });

  it("should say whether its TextDraw is selected", () => {
    expect(row(TEXT, { selected: true }).getAttribute("aria-selected")).toBe("true");
  });

  it("should not be selected unless told", () => {
    expect(row().getAttribute("aria-selected")).toBe("false");
  });

  it("should be lit while the pointer is over its TextDraw, here or on the canvas", () => {
    const option = row();

    expect(option.hasAttribute("data-hovered")).toBe(false);

    act(() => useHoverStore.getState().hover("a"));

    expect(option.hasAttribute("data-hovered")).toBe(true);

    act(() => useHoverStore.getState().hover("b"));

    expect(option.hasAttribute("data-hovered")).toBe(false);
  });

  it("should hide its TextDraw in the editor from its button, and show it again", () => {
    const option = row();
    const button = screen.getByRole("button", { name: "Hide Score" });

    expect(button.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(button);

    expect(useDocumentStore.getState().hidden.has("a")).toBe(true);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(option.hasAttribute("data-hidden")).toBe(true);

    fireEvent.click(button);

    expect(useDocumentStore.getState().hidden.has("a")).toBe(false);
  });

  it("should lock its TextDraw in the editor from its button, and unlock it", () => {
    const option = row();
    const button = screen.getByRole("button", { name: "Lock Score" });

    fireEvent.click(button);

    expect(useDocumentStore.getState().locked.has("a")).toBe(true);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(option.hasAttribute("data-locked")).toBe(true);

    fireEvent.click(button);

    expect(useDocumentStore.getState().locked.has("a")).toBe(false);
  });

  it("should keep its buttons out of the order of the Tab key, which the list is one stop of", () => {
    row();

    for (const button of screen.getAllByRole("button")) {
      expect(button.getAttribute("tabindex")).toBe("-1");
    }
  });

  it("should carry no mark while its TextDraw has no issue", () => {
    expect(row().querySelector("[data-severity]")).toBeNull();
  });

  it("should carry the mark of the worst issue of its TextDraw", () => {
    expect(row(TEXT, { severity: ESeverity.WARNING }).querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("warning");
  });

  it("should select its TextDraw and show the list of issues from its mark", () => {
    row(TEXT, { severity: ESeverity.ERROR });
    fireEvent.click(screen.getByRole("button", { name: "Show the issues of Score" }));

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should turn its name into a field while its TextDraw is renamed, and tell when that is over", () => {
    const onRenamed = vi.fn();

    row(TEXT, { renaming: true, onRenamed });

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "TextDraw name" });

    expect(field.value).toBe("Score");

    fireEvent.keyDown(field, { key: "Escape" });

    expect(onRenamed).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should say that it is the row the keyboard is on, and that it is dragged", () => {
    const option = row(TEXT, { active: true, dragged: true });

    expect(option.hasAttribute("data-active")).toBe(true);
    expect(option.classList.contains("opacity-50")).toBe(true);
  });
});
