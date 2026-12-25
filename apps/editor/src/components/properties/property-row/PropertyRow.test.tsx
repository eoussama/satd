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

  it("should dim the fields of a property the game ignores, and still let them be edited", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });
    render(<PropertyRow label="Box color" ignored="The box is off."><input aria-label="Box color" /></PropertyRow>);

    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Box color" });

    expect(input.parentElement?.classList.contains("opacity-50")).toBe(true);
    expect(input.disabled).toBe(false);
  });
});
