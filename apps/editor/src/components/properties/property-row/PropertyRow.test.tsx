import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import PropertyRow from "./PropertyRow.tsx";



describe("the property row", () => {
  it("should show the name of the property and its fields", () => {
    render(<PropertyRow label="Position"><input aria-label="Position X" /></PropertyRow>);

    expect(screen.getByText("Position")).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Position X" })).toBeDefined();
  });

  it("should carry no mark for a property the game reads", () => {
    const { container } = render(<PropertyRow label="Position"><input /></PropertyRow>);

    expect(screen.queryByRole("button")).toBeNull();
    expect(container.firstElementChild?.hasAttribute("data-ignored")).toBe(false);
  });

  it("should leave out a property the game ignores", () => {
    const { container } = render(<PropertyRow label="Box color" ignored="The box is off."><input /></PropertyRow>);

    expect(container.firstElementChild).toBeNull();
  });

  it("should mark a property the game ignores, with why, when the settings have it shown", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });

    const { container } = render(<PropertyRow label="Box color" ignored="The box is off."><input /></PropertyRow>);

    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Box color: ignored by the game. The box is off.");
    expect(container.firstElementChild?.hasAttribute("data-ignored")).toBe(true);
  });

  it("should dim a property the game ignores as a whole, its name included, until it is pointed at or edited, and still let it be edited", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });

    const { container } = render(<PropertyRow label="Box color" ignored="The box is off."><input aria-label="Box color" /></PropertyRow>);
    const row = container.querySelector("[data-slot=property-row]");

    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Box color" });

    expect(row?.contains(screen.getByText("Box color"))).toBe(true);
    expect(["opacity-50", "hover:opacity-100", "focus-within:opacity-100", "contrast-more:opacity-100"].every(name => row?.classList.contains(name))).toBe(true);
    expect(input.disabled).toBe(false);
  });

  it("should dim nothing of a property the game reads", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });

    const { container } = render(<PropertyRow label="Box color"><input /></PropertyRow>);

    expect(container.innerHTML).not.toContain("opacity-50");
  });

  it("should have its name take the room where what sets it is one switch at the end", () => {
    const { container } = render(<PropertyRow label="Players can click it" wide><input /></PropertyRow>);

    expect(container.firstElementChild?.className).toContain("grid-cols-[minmax(0,1fr)_auto]");
  });

  it("should have its name beside the first line of fields that are taller than one, and what is noted after it", () => {
    const { container } = render(<PropertyRow label="Picture" tall note={<i>noted</i>}><textarea /></PropertyRow>);

    expect(container.firstElementChild?.classList.contains("items-start")).toBe(true);
    expect(container.firstElementChild?.firstElementChild?.textContent).toBe("Picturenoted");
  });
});
