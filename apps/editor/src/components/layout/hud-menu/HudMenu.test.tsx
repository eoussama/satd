import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HUD_OFFERS } from "../../../core/consts/hud.const.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import HudMenu from "./HudMenu.tsx";



describe("the menu of the HUD inside another menu", () => {
  it("should open beside its item, with a switch for each part", async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>View</DropdownMenuTrigger>
        <DropdownMenuContent><HudMenu /></DropdownMenuContent>
      </DropdownMenu>,
    );
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "HUD" }));

    await waitFor(() => expect(within(screen.getAllByRole("menu").at(-1)!).getAllByRole("menuitemcheckbox")).toHaveLength(HUD_OFFERS.length));
  });
});
