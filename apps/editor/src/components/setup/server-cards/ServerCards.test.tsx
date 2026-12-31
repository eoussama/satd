import type { TPawnTarget } from "@satd/pawn";

import { createTextDraw } from "@satd/model";
import { EPawnTarget, exportPawn } from "@satd/pawn";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { startProject } from "../../../core/project/session.helper.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import ServerCards from "./ServerCards.tsx";



describe("the servers in the setup", () => {
  beforeEach(() => startProject());

  it("should each be a button called by the name of the server alone, with the one the settings say on", () => {
    render(<ServerCards />);

    expect(screen.getAllByRole("button").map(card => [card.getAttribute("aria-label"), card.getAttribute("aria-pressed")])).toEqual([["open.mp", "true"], ["SA-MP", "false"]]);
  });

  it("should have new projects be for the one that is picked, the one behind too, and leave it that at another click", () => {
    render(<ServerCards />);
    fireEvent.click(screen.getByRole("button", { name: "SA-MP" }));
    fireEvent.click(screen.getByRole("button", { name: "SA-MP" }));

    expect(useSettingsStore.getState().settings.editor.server).toBe(EPawnTarget.SAMP);
    expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.SAMP);
    expect(screen.getByRole("button", { name: "SA-MP" }).getAttribute("aria-pressed")).toBe("true");
  });

  it.each<[string, TPawnTarget]>([["open.mp", EPawnTarget.OPEN_MP], ["SA-MP", EPawnTarget.SAMP]])("should show for %s what the code of a project has, but for the names in it", (name, target) => {
    render(<ServerCards />);

    const lines = Array.from(screen.getByRole("button", { name }).querySelectorAll(".whitespace-pre"), line => line.textContent);
    const { code } = exportPawn([createTextDraw({ id: "a", name: "title", text: "Bank", color: 0xF2C14EFF, useBox: true })], { target });
    // What a TextDraw and a color are called there is the business of a script.
    const written = code.replaceAll(/\((?:\w|\[|\])+, 0xF2C14EFF\)/g, "(title, gold)").replaceAll(/UseBox\((?:\w|\[|\])+,/g, "UseBox(title,");

    expect(lines).toHaveLength(2);
    lines.forEach(line => expect(written).toContain(line));
  });
});
