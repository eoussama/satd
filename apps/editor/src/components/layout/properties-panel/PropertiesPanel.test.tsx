import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { SELECTION_PART } from "../../../core/consts/part.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { EHalf } from "../../../core/enums/half.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PropertiesPanel from "./PropertiesPanel.tsx";



/**
 * @description
 * Render the properties panel of a document with two TextDraws
 */
function panel(): void {
  for (const [id, x] of [["a", 10], ["b", 20]] as const) {
    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, position: { x, y: 0 } }))));
  }

  render(<TooltipProvider><PropertiesPanel /></TooltipProvider>);
}

describe("the properties of the side panel", () => {
  beforeAll(async () => void await SELECTION_PART.load());

  it("should be the panel named Properties", () => {
    panel();

    expect(screen.getByRole("complementary", { name: "Properties" })).toBeDefined();
  });

  it("should show the settings of the document and of the screen while nothing is selected", () => {
    panel();

    expect(screen.getByRole("region", { name: "Document" })).toBeDefined();
    expect(screen.getByRole("region", { name: "Screen" })).toBeDefined();
    expect(screen.queryByRole("region", { name: "Text" })).toBeNull();
    expect(screen.getByText("Nothing selected")).toBeDefined();
  });

  it("should show the properties of what is selected, and the settings again once nothing is", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));

    expect(screen.getByRole("region", { name: "Text" })).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).value).toBe("10");
    expect(screen.queryByRole("region", { name: "Document" })).toBeNull();

    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("region", { name: "Document" })).toBeDefined();
  });

  it("should follow the selection from one TextDraw to another", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));
    act(() => useDocumentStore.getState().select(["b"]));

    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).value).toBe("20");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("b");
  });

  it("should leave nothing half typed for one TextDraw in the field of another", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Position X" }), { target: { value: "999" } });
    act(() => useDocumentStore.getState().select(["b"]));

    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).value).toBe("20");
    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.position.x)).toEqual([10, 20]);
  });

  it("should show the settings again when the selected TextDraw is deleted", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.getByRole("region", { name: "Document" })).toBeDefined();
  });

  it("should keep the focus in the panel when what has it goes away with the properties it was among", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));

    const button = screen.getByRole("button", { name: "Delete" });

    act(() => button.focus());
    fireEvent.click(button);

    expect(screen.getByRole("complementary", { name: "Properties" }).contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Properties of the document" }));
  });

  it("should leave the focus where it is when it is not in the panel", () => {
    panel();

    const outside = document.body.appendChild(document.createElement("button"));

    act(() => useDocumentStore.getState().select(["a"]));
    act(() => outside.focus());
    act(() => useDocumentStore.getState().select([]));

    expect(document.activeElement).toBe(outside);

    outside.remove();
  });

  it("should leave the focus on a field that stays from one selection to the next", () => {
    panel();

    act(() => useDocumentStore.getState().select(["a"]));

    const field = screen.getByRole("spinbutton", { name: "Position X" });

    act(() => field.focus());
    act(() => useDocumentStore.getState().select(["b"]));

    expect(document.activeElement).toBe(field);
  });

  it("should still say in its header what is selected once it is collapsed, and nothing else", () => {
    panel();

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(screen.getByText("Nothing selected")).toBeDefined();
    expect(screen.queryByRole("region")).toBeNull();

    act(() => useDocumentStore.getState().select(["a"]));

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("a");

    act(() => useDocumentStore.getState().select(["a", "b"]));

    expect(screen.getByText("2 selected")).toBeDefined();
    expect(screen.queryByRole("region")).toBeNull();
  });
});
