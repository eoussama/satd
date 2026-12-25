import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SettingGroup from "./SettingGroup.tsx";



describe("a group of the settings", () => {
  it("should hold its settings under a heading that names them", () => {
    render(<SettingGroup title="Snapping"><button type="button">Snap</button></SettingGroup>);

    const group = screen.getByRole("region", { name: "Snapping" });

    expect(within(group).getByRole("heading", { name: "Snapping", level: 3 })).toBeDefined();
    expect(within(group).getByRole("button", { name: "Snap" })).toBeDefined();
  });
});
