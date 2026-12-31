import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EHalf } from "../../../core/enums/half.enum.ts";
import { useHalvesStore } from "../../../state/halves.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import SideHalf from "./SideHalf.tsx";



describe("a half of the side panel", () => {
  it("should be a region named after what it is, with the button that collapses it at the end of its header", () => {
    render(<SideHalf half={EHalf.LAYERS} header={<p>Tabs</p>} actions={<button type="button">More</button>}><p>Its content</p></SideHalf>);

    const half = screen.getByRole("complementary", { name: "Layers" });

    expect(half.dataset.area).toBe("layers");
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label") ?? button.textContent)).toEqual(["More", "Toggle layers panel"]);
    expect(half.contains(screen.getByText("Its content"))).toBe(true);
  });

  it("should be its header alone while it is collapsed, whoever collapsed it", () => {
    render(<SideHalf half={EHalf.LAYERS} header={<p>Tabs</p>}><p>Its content</p></SideHalf>);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(screen.getByText("Tabs")).toBeDefined();
    expect(screen.queryByText("Its content")).toBeNull();

    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));

    expect(screen.getByText("Its content")).toBeDefined();

    // It gives way in a window too low for both.
    act(() => useHalvesStore.getState().measure(200));

    expect(screen.queryByText("Its content")).toBeNull();
  });

  it("should be opened scrolled to where it was, and at its top where only the other one was scrolled", () => {
    render(
      <>
        <SideHalf half={EHalf.PROPERTIES} header={null}><p>Fields</p></SideHalf>
        <SideHalf half={EHalf.LAYERS} header={null}><p>Rows</p></SideHalf>
      </>,
    );

    screen.getByText("Fields").parentElement!.scrollTop = 120;
    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));
    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));

    expect(screen.getByText("Fields").parentElement!.scrollTop).toBe(120);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));
    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));

    expect(screen.getByText("Rows").parentElement!.scrollTop).toBe(0);
  });

  it("should stay as it is while the other half is collapsed", () => {
    render(<SideHalf half={EHalf.LAYERS} header={null}><p>Its content</p></SideHalf>);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(screen.getByText("Its content")).toBeDefined();
  });

  it("should have the edge of the panel in the upper half, and the line between the two over the lower one", () => {
    render(
      <>
        <SideHalf half={EHalf.PROPERTIES} header={null}><p>Fields</p></SideHalf>
        <SideHalf half={EHalf.LAYERS} header={null}><p>Rows</p></SideHalf>
      </>,
    );

    expect(screen.getByRole("complementary", { name: "Properties" }).contains(screen.getByRole("separator", { name: "Resize side panel" }))).toBe(true);
    expect(screen.getByRole("complementary", { name: "Layers" }).contains(screen.getByRole("separator", { name: "Resize properties and layers" }))).toBe(true);
    expect(screen.getAllByRole("separator")).toHaveLength(2);
  });

  it("should hand the focus on to the button that opens it again when it collapses with it, and leave it alone otherwise", () => {
    render(
      <>
        <SideHalf half={EHalf.PROPERTIES} header={null}><input aria-label="Text" /></SideHalf>
        <SideHalf half={EHalf.LAYERS} header={<button type="button">Tab</button>}><input aria-label="Find a layer" /></SideHalf>
      </>,
    );

    screen.getByRole("textbox", { name: "Find a layer" }).focus();
    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Toggle layers panel" }));

    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));
    screen.getByRole("button", { name: "Tab" }).focus();
    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tab" }));

    screen.getByRole("textbox", { name: "Text" }).focus();
    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));
    act(() => useHalvesStore.getState().measure(200));

    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Text" }));
  });
});
