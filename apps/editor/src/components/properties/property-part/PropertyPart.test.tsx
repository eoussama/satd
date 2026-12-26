import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import PropertyPart from "./PropertyPart.tsx";



describe("the field of one of two properties in a row", () => {
  it("should show while the game reads it", () => {
    const { container } = render(<PropertyPart ignored={null}><input /></PropertyPart>);

    expect(screen.getByRole("textbox")).toBeDefined();
    expect(container.firstElementChild?.hasAttribute("data-ignored")).toBe(false);
  });

  it("should leave its place empty while the game ignores it, for the other field to stay as wide as it is", () => {
    const { container } = render(<PropertyPart ignored="The outline replaces the shadow."><input /></PropertyPart>);

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(container.firstElementChild?.classList.contains("flex-1")).toBe(true);
  });

  it("should be dimmed by itself until it is pointed at or edited, when the settings have it shown", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });

    const { container } = render(<PropertyPart ignored="The outline replaces the shadow."><input /></PropertyPart>);

    expect(screen.getByRole<HTMLInputElement>("textbox").disabled).toBe(false);
    expect(["opacity-50", "hover:opacity-100", "focus-within:opacity-100", "contrast-more:opacity-100"].every(name => container.firstElementChild?.classList.contains(name))).toBe(true);
  });
});
