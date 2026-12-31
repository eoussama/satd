import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PIECE_TITLES } from "../../../core/consts/piece.const.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import PrefabItems from "./PrefabItems.tsx";



/**
 * @description
 * What comes ready-made, in the order it is offered
 */
const READY = Object.values(PIECE_TITLES);

/**
 * @description
 * Open a menu with the items
 */
function open(): void {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
      <DropdownMenuContent><PrefabItems /></DropdownMenuContent>
    </DropdownMenu>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
}

describe("the prefabs in the menu of the canvas", () => {
  it("should have what comes ready-made while there is none, and put that where it is picked", async () => {
    editNest();
    open();
    act(() => screen.getByRole("menuitem", { name: "Prefab" }).click());

    expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual(["Prefab", ...READY]);
    expect(screen.queryByRole("separator")).toBeNull();

    act(() => screen.getByRole("menuitem", { name: "Progress bar" }).click());

    expect(toNest()).toEqual([{ "Progress bar": ["bar_back", "bar_fill"] }]);
  });

  it("should each be put on the canvas as it is picked", async () => {
    editNest();
    knowPrefabs(makePrefab("p1", "Card"), makePrefab("p2", "Button"));
    open();
    act(() => screen.getByRole("menuitem", { name: "Prefab" }).click());

    expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual(["Prefab", ...READY, "Button", "Card"]);
    expect(screen.getAllByRole("separator")).toHaveLength(1);

    act(() => screen.getByRole("menuitem", { name: "Card" }).click());

    expect(toNest()).toEqual([{ Card: ["back", "label", { art: ["icon"] }] }]);
  });
});
