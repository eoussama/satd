import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { findRow, toRows } from "../../test/menu.ts";
import { SETUP_PART, TOUR_PART } from "../consts/part.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { openScriptFile } from "../import/source.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/manage.helper.ts";
import { showStart } from "../project/session.helper.ts";
import { resetSettings, resetShortcuts } from "../settings/file.helper.ts";
import { toControlPage } from "./control.helper.ts";
import { listOpenItems, listProjectActions, listProjectItems, listSettingsActions, toProjectNameControl } from "./project.helper.ts";
import { ROOT_PAGE } from "./root.helper.ts";



vi.mock(import("../file/file.helper.ts"), async original => ({ ...await original(), pickFile: vi.fn() }));
vi.mock(import("../import/source.helper.ts"), async original => ({ ...await original(), openScriptFile: vi.fn() }));
vi.mock(import("../project/manage.helper.ts"), async original => ({ ...await original(), duplicateProject: vi.fn(), removeProject: vi.fn(), switchProject: vi.fn() }));
vi.mock(import("../settings/file.helper.ts"), async original => ({ ...await original(), resetSettings: vi.fn(), resetShortcuts: vi.fn() }));

describe("the projects in the command menu", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should rename the project as one step, and not to nothing", () => {
    const page = toControlPage(toProjectNameControl());

    expect(page.start).toBe("Untitled");
    expect(toRows(page.list("  "))[0]?.problem).toBe("A project needs a name");

    toRows(page.list("Server hud"))[0]?.run?.();

    expect(useDocumentStore.getState().history.present.state.name).toBe("Server hud");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should copy and delete it the way the File menu does, which asks before it deletes", () => {
    findRow(listProjectActions(), "project:duplicate").run?.();
    findRow(listProjectActions(), "project:delete").run?.();

    expect(duplicateProject).toHaveBeenCalledTimes(1);
    expect(removeProject).toHaveBeenCalledTimes(1);
  });

  it("should rename nothing while the start page shows, under which there is no project yet", () => {
    showStart("one");

    expect(toRows(toControlPage(toProjectNameControl()).list("Server hud"))[0]?.problem).toBe("Begin a project first");
  });

  it("should call a prefab one while that is on, as the File menu does", () => {
    const say = (): Array<string> => [toProjectNameControl(), ...listProjectActions()].map(({ title }) => title);

    expect(say()).toEqual(["Rename project", "Duplicate project", "Delete project", "Import a script file…"]);

    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });

    expect(say()).toEqual(["Rename prefab", "Duplicate prefab", "Delete prefab", "Import a script file…"]);
    expect(toRows(toControlPage(toProjectNameControl()).list(" "))[0]?.problem).toBe("A prefab needs a name");
  });

  it("should show what can be imported of a script that is picked, and nothing when none is", async () => {
    const script = new File(["new Text:gTime;"], "hud.pwn");

    vi.mocked(pickFile).mockResolvedValueOnce(null);
    listProjectActions().find(item => item.id === "project:script")?.run?.();
    await Promise.resolve();

    expect(openScriptFile).not.toHaveBeenCalled();

    vi.mocked(pickFile).mockResolvedValueOnce(script);
    listProjectActions().find(item => item.id === "project:script")?.run?.();

    await vi.waitFor(() => expect(openScriptFile).toHaveBeenCalledWith(script));
  });

  it("should list the others and open one the way the File menu does", () => {
    const { id } = useProjectStore.getState();

    useProjectStore.getState().list([{ id, name: "This one", count: 1, updatedAt: Date.now() }, { id: "other", name: "Login screen", count: 12, updatedAt: Date.now() }]);

    expect(listProjectItems()).toHaveLength(1);
    expect(listProjectItems()[0]).toMatchObject({ title: "Login screen", value: "12 TextDraws, just now" });

    listProjectItems()[0]?.run?.();

    expect(switchProject).toHaveBeenCalledWith("other");
  });

  it("should list the ones that are open first, in the order of their tabs, also one the browser never kept", () => {
    const { id } = useProjectStore.getState();
    const [on] = useTabsStore.getState().tabs;

    useProjectStore.getState().list([{ id: "other", name: "Login screen", count: 12, updatedAt: Date.now() }, { id: "hud", name: "Hud", count: 3, updatedAt: 1 }]);
    useTabsStore.getState().arrange([{ ...on!, id: "new", name: "Untitled 2" }, on!, { ...on!, id: "hud", name: "Hud" }]);

    expect(useProjectStore.getState().id).toBe(id);
    expect(listProjectItems().map(({ title, value }) => [title, value])).toEqual([
      ["Untitled 2", "Open, 0 TextDraws"],
      ["Hud", "Open, 3 TextDraws"],
      ["Login screen", "12 TextDraws, just now"],
    ]);
    expect(listOpenItems().map(({ title }) => title)).toEqual(["Untitled 2", "Hud"]);
    expect(ROOT_PAGE.list("").sections[0]).toMatchObject({ title: "Open projects", rows: [{ title: "Untitled 2" }, { title: "Hud" }] });

    listOpenItems()[1]?.run?.();
    expect(switchProject).toHaveBeenLastCalledWith("hud");
  });

  it("should put the settings back the way the settings do, which asks first", () => {
    expect(findRow(listSettingsActions(), "settings:reset-shortcuts").problem).toBe("No shortcut was changed");

    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] });

    expect(findRow(listSettingsActions(), "settings:reset-shortcuts").problem).toBeNull();

    findRow(listSettingsActions(), "settings:reset-shortcuts").run?.();
    findRow(listSettingsActions(), "settings:reset").run?.();

    expect(resetShortcuts).toHaveBeenCalledTimes(1);
    expect(resetSettings).toHaveBeenCalledTimes(1);
  });

  it("should start the setup and the tour again, found by what other programs call them too", async () => {
    for (const [typed, id] of [["onboarding", "settings:setup"], ["wizard", "settings:setup"], ["first steps", "settings:tour"], ["introduction", "settings:tour"]] as const) {
      expect(toRows(ROOT_PAGE.list(typed))[0]?.id, typed).toBe(id);
    }

    // What they show is loaded by then, as it is from a moment after the editor shows.
    await Promise.all([SETUP_PART.load(), TOUR_PART.load()]);
    findRow(listSettingsActions(), "settings:setup").run?.();
    await vi.waitFor(() => expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP));

    useDialogStore.getState().closeDialog();
    findRow(listSettingsActions(), "settings:tour").run?.();
    await vi.waitFor(() => expect(useDialogStore.getState().tour).toBe(0));
  });
});
