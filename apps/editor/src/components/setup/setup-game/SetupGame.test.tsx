import { EHudClient, EHudPart } from "@satd/hud";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { showHudPart } from "../../../core/hud/parts.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { pickOption } from "../../../test/select.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupGame from "./SetupGame.tsx";



/**
 * @description
 * Render the step
 */
function mount(): void {
  render(<TooltipProvider><SetupGame /></TooltipProvider>);
}

/**
 * @description
 * List the parts that show
 *
 * @returns Which they are
 */
function listShown(): ReadonlyArray<string> {
  return Object.entries(useSettingsStore.getState().settings.hud.parts).filter(([, isShown]) => isShown).map(([part]) => part);
}

describe("the screen of the game, in the setup", () => {
  it("should ask for the server, what lies behind, what shows and the client", () => {
    mount();

    expect(within(screen.getByRole("group", { name: "Server", description: "What the code of new projects is written for." })).getAllByRole("button")).toHaveLength(2);
    expect(within(screen.getByRole("group", { name: "Background", description: "Behind the TextDraws of new projects." })).getByRole("button", { name: "Black" })).toBeDefined();
    expect(screen.getByRole("group", { name: "What the game shows", description: "Over the screen, to lay things out around." })).toBeDefined();
  });

  it("should have three switches for what shows, on for what does already, each for its own", () => {
    showHudPart(EHudPart.KILLS, true);
    mount();

    expect(screen.getAllByRole("switch").map(item => [item.getAttribute("aria-label"), item.getAttribute("aria-checked")])).toEqual([["HUD", "false"], ["Chat", "false"], ["Kill list", "true"]]);

    fireEvent.click(screen.getByRole("switch", { name: "HUD" }));
    fireEvent.click(screen.getByRole("switch", { name: "Kill list" }));

    expect(listShown()).toEqual([EHudPart.MAP, EHudPart.HEALTH, EHudPart.MONEY, EHudPart.WEAPON, EHudPart.CLOCK, EHudPart.STARS]);

    fireEvent.click(screen.getByRole("switch", { name: "Chat" }));
    fireEvent.click(screen.getByRole("switch", { name: "HUD" }));

    expect(listShown()).toEqual([EHudPart.CHAT]);
  });

  it("should show it as the client that is picked, and say which that is", () => {
    mount();

    expect(screen.getByRole("group", { name: "Client", description: "0.3.7-R3 to R5. The map keeps its shape on wide screens." })).toBeDefined();

    pickOption("Client", "Map stretched");

    expect(useSettingsStore.getState().settings.hud.client).toBe(EHudClient.STRETCHED);
    expect(screen.getByRole("group", { name: "Client", description: "The game alone, 0.3.7-R1 and R2, or /hudscalefix off." })).toBeDefined();
  });
});
