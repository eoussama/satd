import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keepProject } from "../../../core/project/autosave.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { openTabs, readOnTab } from "../../../test/tabs.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import ProjectsMenu from "./ProjectsMenu.tsx";



/**
 * @description
 * Render the submenu in a menu that is open
 */
function mount(): void {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>View</DropdownMenuTrigger>
      <DropdownMenuContent>
        <ProjectsMenu />
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  fireEvent.click(screen.getByRole("button", { name: "View" }));
}

describe("the menu of the open projects", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should not be there while one project is open", async () => {
    await openTabs("one");
    mount();

    expect(screen.queryByRole("menuitem", { name: "Open projects" })).toBeNull();
  });

  it("should list the projects in the order of their tabs, with the shortcut of each place, and check the one that is on", async () => {
    await openTabs("one", "two", "three");
    mount();
    fireEvent.click(screen.getByRole("menuitem", { name: "Open projects" }));

    const items = screen.getAllByRole("menuitemradio");

    expect(items.map(item => item.textContent)).toEqual(["oneAlt+Shift+1", "twoAlt+Shift+2", "threeAlt+Shift+3"]);
    expect(items.map(item => item.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
  });

  it("should go to the one that is picked", async () => {
    await openTabs("one", "two", "three");
    mount();
    fireEvent.click(screen.getByRole("menuitem", { name: "Open projects" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /^two/ }));

    await vi.waitFor(() => expect(readOnTab()).toBe("two"));
  });
});
