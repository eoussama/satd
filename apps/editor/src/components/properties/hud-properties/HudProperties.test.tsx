import type { JSX } from "react";

import { EHudClient } from "@satd/hud";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HUD_OFFERS } from "../../../core/consts/hud.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import HudProperties from "./HudProperties.tsx";



/**
 * @description
 * The section, with what the tooltips need around it
 *
 * @returns The rendered section
 */
function Section(): JSX.Element {
  return <TooltipProvider><HudProperties /></TooltipProvider>;
}

/**
 * @description
 * List the switches that are on
 *
 * @returns What each is called
 */
function listOn(): ReadonlyArray<string | null> {
  return screen.getAllByRole("switch").filter(item => item.getAttribute("aria-checked") === "true").map(item => item.getAttribute("aria-label"));
}

describe("what the game shows, in the properties", () => {
  it("should have a switch for each part, off to start with, and nothing else to set", () => {
    render(<Section />);

    const section = screen.getByRole("region", { name: "What the game shows" });

    expect(within(section).getAllByRole("switch").map(item => item.getAttribute("aria-label"))).toEqual(HUD_OFFERS.map(offer => offer.title));
    expect(listOn()).toEqual([]);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("should turn a part on and off by its switch, as a setting and no step of the history", () => {
    const { history } = useDocumentStore.getState();

    render(<Section />);
    fireEvent.click(screen.getByRole("switch", { name: "Health and armour" }));

    expect(listOn()).toEqual(["Health and armour"]);
    expect(useSettingsStore.getState().settings.hud.parts.health).toBe(true);
    expect(useDocumentStore.getState().history).toBe(history);

    fireEvent.click(screen.getByRole("switch", { name: "Health and armour" }));

    expect(listOn()).toEqual([]);
  });

  it("should show all at once, and hide all once any shows", () => {
    render(<Section />);
    fireEvent.click(screen.getByRole("button", { name: "Show all of the HUD" }));

    expect(listOn()).toHaveLength(HUD_OFFERS.length);

    fireEvent.click(screen.getByRole("button", { name: "Hide all of the HUD" }));

    expect(listOn()).toEqual([]);
    expect(screen.getByRole("button", { name: "Show all of the HUD" })).toBeDefined();
  });

  it("should say which client it is shown as once anything shows", () => {
    useSettingsStore.getState().setHud({ client: EHudClient.STRETCHED });
    render(<Section />);
    fireEvent.click(screen.getByRole("switch", { name: "Map" }));

    expect(screen.getByRole("combobox", { name: "Client" }).textContent).toContain("Map stretched");
    expect(screen.getByText("The game alone, 0.3.7-R1 and R2, or /hudscalefix off.")).toBeDefined();
    expect(screen.queryByRole("spinbutton", { name: /Chat lines/ })).toBeNull();
  });

  it("should take the number of lines of the chat, within what it can have, and the line a player types in, once the chat shows", () => {
    render(<Section />);
    fireEvent.click(screen.getByRole("switch", { name: "Chat" }));

    const field = screen.getByRole("spinbutton", { name: /Chat lines/ });

    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "50" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(useSettingsStore.getState().settings.hud.chatLines).toBe(20);

    fireEvent.click(screen.getByRole("switch", { name: "Typing line" }));

    expect(useSettingsStore.getState().settings.hud.typing).toBe(true);
  });
});
