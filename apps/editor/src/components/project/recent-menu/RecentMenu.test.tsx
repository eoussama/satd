import type { IFakeIndexedDb } from "../../../test/indexeddb.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PROJECT_STORAGE_KEY } from "../../../core/consts/storage-prefix.const.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../../../core/consts/storage.const.ts";
import { keepProject } from "../../../core/project/autosave.helper.ts";
import { createProject } from "../../../core/project/project.helper.ts";
import { restoreSession } from "../../../core/project/session.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { writeProject } from "../../../core/storage/projects.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import RecentMenu from "./RecentMenu.tsx";



const MINUTE = 60 * 1000;
const NOW = 1_800_000_000_000;

let fake: IFakeIndexedDb;

/**
 * @description
 * Render the submenu in a menu, and open both
 */
function mount(): void {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Document</DropdownMenuTrigger>

      <DropdownMenuContent>
        <RecentMenu />
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Document" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Open recent" }));
}

/**
 * @description
 * List what the items of the open submenu say
 *
 * @returns What each item says
 */
function items(): Array<string> {
  return screen.getAllByRole("menuitem").map(item => item.textContent).filter(text => text !== "Open recent");
}

describe("the menu of the recent projects", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    await writeProject("one", createProject(createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "A" })] })), NOW - 5 * MINUTE);
    await writeProject("two", createProject(createDocument({ name: "Menu" })), NOW - 26 * 60 * MINUTE);
    await writeProject("three", createProject(createDocument({ name: "Scoreboard", textdraws: [createTextDraw({ id: "a", name: "A" }), createTextDraw({ id: "b", name: "B" })] })), NOW - 30_000);
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("should say so when the browser keeps no other project", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.clear();
    await act(async () => restoreSession());
    mount();

    expect(items()).toEqual(["No other project"]);
    expect(screen.getByRole("menuitem", { name: "No other project" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should list the projects the browser keeps, the one edited last first, with their TextDraws and their age", async () => {
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"new\"");
    await act(async () => restoreSession());
    mount();

    expect(items()).toEqual([
      "Scoreboard2 TextDraws · just now",
      "Speedometer1 TextDraw · 5 minutes ago",
      "Menu0 TextDraws · yesterday",
    ]);
  });

  it("should leave out the project being edited", async () => {
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
    await act(async () => restoreSession());
    mount();

    expect(items()).toEqual(["Scoreboard2 TextDraws · just now", "Menu0 TextDraws · yesterday"]);
  });

  it("should open the one that is picked on a tab of its own, and say which are open", async () => {
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"three\"");
    await act(async () => restoreSession());
    mount();

    fireEvent.click(screen.getByRole("menuitem", { name: /^Speedometer/ }));
    await vi.waitFor(() => expect(useProjectStore.getState().id).toBe("one"));

    expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
    expect(useTabsStore.getState().tabs.map(tab => tab.name)).toEqual(["Scoreboard", "Speedometer"]);

    cleanup();
    mount();

    expect(items()).toEqual(["Scoreboard2 TextDraws · open", "Menu0 TextDraws · yesterday"]);
  });
});
