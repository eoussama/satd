import { EHudPart } from "@satd/hud";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { showHudPart } from "../../../core/hud/parts.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import HudSwitches from "./HudSwitches.tsx";



/**
 * @description
 * List the parts that show
 *
 * @returns Which they are
 */
function listShown(): ReadonlyArray<string> {
  return Object.entries(useSettingsStore.getState().settings.hud.parts).filter(([, isShown]) => isShown).map(([part]) => part);
}

describe("what the game shows in the setup", () => {
  it("should be three switches, on for what shows already", () => {
    showHudPart(EHudPart.KILLS, true);
    render(<HudSwitches />);

    expect(screen.getAllByRole("switch").map(item => [item.getAttribute("aria-label"), item.getAttribute("aria-checked")])).toEqual([["HUD", "false"], ["Chat", "false"], ["Kill list", "true"]]);
  });

  it("should each switch its own", () => {
    render(<HudSwitches />);
    fireEvent.click(screen.getByRole("switch", { name: "HUD" }));

    expect(listShown()).toEqual([EHudPart.MAP, EHudPart.HEALTH, EHudPart.MONEY, EHudPart.WEAPON, EHudPart.CLOCK, EHudPart.STARS]);

    fireEvent.click(screen.getByRole("switch", { name: "Chat" }));
    fireEvent.click(screen.getByRole("switch", { name: "HUD" }));
    fireEvent.click(screen.getByRole("switch", { name: "Kill list" }));

    expect(listShown()).toEqual([EHudPart.CHAT, EHudPart.KILLS]);
  });

  it("should be switched by a click on the words as well", () => {
    render(<HudSwitches />);
    fireEvent.click(screen.getByText("Chat"));

    expect(listShown()).toEqual([EHudPart.CHAT]);
  });
});
