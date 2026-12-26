import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { findRow, toRows } from "../../test/menu.ts";
import { ECommand } from "../enums/command.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { openScriptFile } from "../import/source.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/session.helper.ts";
import { resetSettings, resetShortcuts } from "../settings/file.helper.ts";
import { toControlPage } from "./control.helper.ts";
import { listProjectItems, listSettingsActions, PROJECT_ITEMS, PROJECT_NAME_CONTROL } from "./project.helper.ts";



vi.mock(import("../file/file.helper.ts"), async original => ({ ...await original(), pickFile: vi.fn() }));
vi.mock(import("../import/source.helper.ts"), async original => ({ ...await original(), openScriptFile: vi.fn() }));
vi.mock(import("../project/session.helper.ts"), async original => ({ ...await original(), duplicateProject: vi.fn(), removeProject: vi.fn(), switchProject: vi.fn() }));
vi.mock(import("../settings/file.helper.ts"), async original => ({ ...await original(), resetSettings: vi.fn(), resetShortcuts: vi.fn() }));

describe("the projects in the command menu", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should rename the project as one step, and not to nothing", () => {
    const page = toControlPage(PROJECT_NAME_CONTROL);

    expect(page.start).toBe("Untitled");
    expect(toRows(page.list("  "))[0]?.problem).toBe("A project needs a name");

    toRows(page.list("Server hud"))[0]?.run?.();

    expect(useDocumentStore.getState().history.present.state.name).toBe("Server hud");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should copy and delete it the way the document menu does, which asks before it deletes", () => {
    findRow(PROJECT_ITEMS, "project:duplicate").run?.();
    findRow(PROJECT_ITEMS, "project:delete").run?.();

    expect(duplicateProject).toHaveBeenCalledTimes(1);
    expect(removeProject).toHaveBeenCalledTimes(1);
  });

  it("should show what can be imported of a script that is picked, and nothing when none is", async () => {
    const script = new File(["new Text:gTime;"], "hud.pwn");

    vi.mocked(pickFile).mockResolvedValueOnce(null);
    PROJECT_ITEMS.find(item => item.id === "project:script")?.run?.();
    await Promise.resolve();

    expect(openScriptFile).not.toHaveBeenCalled();

    vi.mocked(pickFile).mockResolvedValueOnce(script);
    PROJECT_ITEMS.find(item => item.id === "project:script")?.run?.();

    await vi.waitFor(() => expect(openScriptFile).toHaveBeenCalledWith(script));
  });

  it("should list the others and open one the way the document menu does", () => {
    const { id } = useProjectStore.getState();

    useProjectStore.getState().list([{ id, name: "This one", count: 1, updatedAt: Date.now() }, { id: "other", name: "Login screen", count: 12, updatedAt: Date.now() }]);

    expect(listProjectItems()).toHaveLength(1);
    expect(listProjectItems()[0]).toMatchObject({ title: "Login screen", value: "12 TextDraws, just now" });

    listProjectItems()[0]?.run?.();

    expect(switchProject).toHaveBeenCalledWith("other");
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
});
