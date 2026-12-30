import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { editNest, toNest } from "../../../test/groups.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import PrefabItems from "./PrefabItems.tsx";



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
  it("should not be there while there is none", async () => {
    open();

    expect(await screen.findByRole("menu")).toBeDefined();
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("should each be put on the canvas as it is picked", async () => {
    editNest();
    knowPrefabs(makePrefab("p1", "Card"), makePrefab("p2", "Button"));
    open();
    act(() => screen.getByRole("menuitem", { name: "Prefab" }).click());

    expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual(["Prefab", "Button", "Card"]);

    act(() => screen.getByRole("menuitem", { name: "Card" }).click());

    expect(toNest()).toEqual([{ Card: ["back", "label", { art: ["icon"] }] }]);
  });
});
