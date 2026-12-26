import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import PropertySection from "./PropertySection.tsx";



describe("the property section", () => {
  it("should be a region named by its heading, which holds its rows", () => {
    render(<PropertySection title="Layout"><p>Rows</p></PropertySection>);

    const region = screen.getByRole("region", { name: "Layout" });

    expect(region.contains(screen.getByRole("heading", { level: 3, name: "Layout" }))).toBe(true);
    expect(region.contains(screen.getByText("Rows"))).toBe(true);
  });

  it("should carry no mark while the game reads something of it", () => {
    render(<PropertySection title="Layout"><p>Rows</p></PropertySection>);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should leave out a section the game ignores as a whole", () => {
    const { container } = render(<PropertySection title="Model preview" ignored="Only a model preview reads it."><p>Rows</p></PropertySection>);

    expect(container.firstElementChild).toBeNull();
  });

  it("should mark a section the game ignores as a whole, with why, when the settings have it shown", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });
    render(<PropertySection title="Model preview" ignored="Only a model preview reads it."><p>Rows</p></PropertySection>);

    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Model preview: ignored by the game. Only a model preview reads it.");
    expect(screen.getByRole("region").hasAttribute("data-ignored")).toBe(true);
    expect(["*:opacity-50", "hover:*:opacity-100", "focus-within:*:opacity-100"].every(name => screen.getByRole("region").classList.contains(name))).toBe(true);
  });

  it("should have what goes for all of it at the end of its heading, and stand with that alone", () => {
    render(<PropertySection title="Box" action={<input aria-label="Use box" type="checkbox" />} />);

    const heading = screen.getByRole("heading", { level: 3, name: "Box" });

    expect(heading.parentElement?.contains(screen.getByRole("checkbox", { name: "Use box" }))).toBe(true);
  });
});
