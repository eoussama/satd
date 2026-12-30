import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HUD_OFFERS } from "../../../core/consts/hud.const.ts";
import { showAllHud } from "../../../core/hud/parts.helper.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import HudButton from "./HudButton.tsx";



describe("the button of what the game shows", () => {
  it("should open the menu of every part, with all of them and none, and the clients", async () => {
    render(<TooltipProvider><HudButton /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "HUD" }));

    const menu = within(await screen.findByRole("menu"));

    expect(menu.getAllByRole("menuitemcheckbox").map(item => item.textContent)).toEqual(HUD_OFFERS.map(offer => offer.title));
    expect(menu.getAllByRole("menuitem").map(item => item.textContent)).toEqual(["Show all", "Hide all"]);
    expect(menu.getAllByRole("menuitemradio")).toHaveLength(3);
  });

  it("should be bright once anything shows, and dim while nothing does", () => {
    render(<TooltipProvider><HudButton /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "HUD" });

    expect(button.classList).not.toContain("text-foreground");
    act(() => showAllHud(true));
    expect(button.classList).toContain("text-foreground");
    act(() => showAllHud(false));
    expect(button.classList).not.toContain("text-foreground");
  });

  it("should say in its tooltip what it is about", async () => {
    render(<TooltipProvider><HudButton /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button", { name: "HUD" }));

    expect(await screen.findByText("What the game shows over the screen")).toBeTruthy();
  });
});
