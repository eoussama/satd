import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SettingRow from "./SettingRow.tsx";



describe("a row of the settings", () => {
  it("should name the setting and show its control", () => {
    render(<SettingRow label="Nudge"><input aria-label="Nudge" /></SettingRow>);

    expect(screen.getByText("Nudge")).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Nudge" })).toBeDefined();
  });

  it("should say what the setting does under its name, when it is told", () => {
    render(<SettingRow label="Nudge" hint="How far an arrow key moves the selection."><input aria-label="Nudge" /></SettingRow>);

    expect(screen.getByText("How far an arrow key moves the selection.")).toBeDefined();
  });

  it("should tell a screen reader what the setting does with what it is called", () => {
    render(<SettingRow label="Nudge" hint="How far an arrow key moves the selection."><input aria-label="Nudge" /></SettingRow>);

    const row = screen.getByRole("group", { name: "Nudge" });

    expect(document.getElementById(row.getAttribute("aria-describedby") ?? "")?.textContent).toBe("How far an arrow key moves the selection.");
  });

  it("should say nothing under the name otherwise", () => {
    render(<SettingRow label="Nudge"><input aria-label="Nudge" /></SettingRow>);

    expect(document.querySelectorAll("[data-slot=setting-row] span")).toHaveLength(1);
  });
});
