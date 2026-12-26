import { EHudClient } from "@satd/hud";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HUD_GROUPS, HUD_OFFERS } from "../../../core/consts/hud.const.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import HudMenu from "./HudMenu.tsx";



/**
 * @description
 * Open the menu it is in, and then the menu itself
 *
 * @returns A promise that settles with the menu
 */
async function openMenu(): Promise<HTMLElement> {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>View</DropdownMenuTrigger>
      <DropdownMenuContent><HudMenu /></DropdownMenuContent>
    </DropdownMenu>,
  );
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "HUD" }));

  return waitFor(() => {
    const menu = screen.getAllByRole("menu").find(item => within(item).queryByText("SA-MP") !== null);

    expect(menu).toBeDefined();

    return menu!;
  });
}

describe("the menu of the HUD", () => {
  it("should have every part under the name of what shows it, with those that show checked", async () => {
    useSettingsStore.getState().setHud({ parts: { ...useSettingsStore.getState().settings.hud.parts, money: true } });

    const menu = await openMenu();
    const items = within(menu).getAllByRole("menuitemcheckbox");

    expect(HUD_GROUPS.every(group => within(menu).queryByText(group.name) !== null)).toBe(true);
    expect(items.map(item => item.textContent)).toEqual(HUD_OFFERS.map(offer => offer.title));
    expect(items.filter(item => item.getAttribute("aria-checked") === "true").map(item => item.textContent)).toEqual(["Money"]);
  });

  it("should stay open while parts are turned on, and show all of them at once", async () => {
    const menu = await openMenu();

    fireEvent.click(within(menu).getByRole("menuitemcheckbox", { name: "Map" }));
    fireEvent.click(within(menu).getByRole("menuitemcheckbox", { name: "Chat" }));

    expect(useSettingsStore.getState().settings.hud.parts).toMatchObject({ map: true, chat: true, money: false });

    fireEvent.click(within(menu).getByRole("menuitem", { name: "Show all" }));

    expect(Object.values(useSettingsStore.getState().settings.hud.parts).every(Boolean)).toBe(true);
  });

  it("should pick the client the parts are shown as", async () => {
    const menu = await openMenu();

    fireEvent.click(within(menu).getByRole("menuitemradio", { name: "Map stretched" }));

    expect(useSettingsStore.getState().settings.hud.client).toBe(EHudClient.STRETCHED);
  });
});
