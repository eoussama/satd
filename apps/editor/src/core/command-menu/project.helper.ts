import type { IMenuItem, IMenuText } from "../types/menu.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { chooseNewPicture } from "../background/new-picture.helper.ts";
import { FIRST_STEPS } from "../consts/first-steps.const.ts";
import { SCRIPT_ACCEPT } from "../consts/import.const.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { openScriptFile } from "../import/source.helper.ts";
import { listPlain } from "../prefab/plain.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/manage.helper.ts";
import { renameProject, toProjectWord } from "../project/rename.helper.ts";
import { formatAge, formatCount } from "../project/time.helper.ts";
import { exportSettings, importSettings, resetSettings, resetShortcuts } from "../settings/file.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * How much sooner than another one that is found as well a project comes that is open
 */
const OPEN_WEIGHT = 8;

/**
 * @description
 * Make what sets the name of the project or the prefab that is on, which is that of its document
 *
 * @returns The control
 */
export function toProjectNameControl(): IMenuText {
  const word = toProjectWord(useProjectStore.getState());

  return {
    id: "project:name",
    group: EMenuGroup.COMMANDS,
    title: `Rename the ${word}`,
    place: "File menu",
    words: "project name, document name, title",
    kind: EMenuControl.TEXT,
    isFreeName: true,
    read: () => useDocumentStore.getState().history.present.state.name,
    check: name => name.trim() === "" ? `A ${word} needs a name` : null,
    write: renameProject,
  };
}

/**
 * @description
 * Ask the user for a script, and show what can be imported of it
 *
 * @returns A promise that settles once the dialog that imports shows it, the file was refused, or the user gave up
 */
async function importScript(): Promise<void> {
  const file = await pickFile(SCRIPT_ACCEPT);

  if (file !== null) {
    await openScriptFile(file);
  }
}

/**
 * @description
 * List what is done with the project or the prefab that is on, beside what has a command
 *
 * @returns The items
 */
export function listProjectActions(): ReadonlyArray<IMenuItem> {
  const word = toProjectWord(useProjectStore.getState());

  return [
    { id: "project:duplicate", group: EMenuGroup.COMMANDS, title: `Duplicate the ${word}`, place: "File menu", words: "copy, clone, project", run: () => void duplicateProject() },
    { id: "project:delete", group: EMenuGroup.COMMANDS, title: `Delete the ${word}`, place: "File menu", words: "remove, erase, trash, project", run: () => void removeProject() },
    { id: "project:script", group: EMenuGroup.COMMANDS, title: "Import a script file…", place: "Import from Pawn", words: "open script, pwn, inc, read code", run: () => void importScript() },
  ];
}

/**
 * @description
 * Make the row that goes to a project, whether it is open or is opened by it
 *
 * @param id - The id of the project
 * @param title - What it is called
 * @param value - What there is to say of it
 * @param isOpen - Whether it is open
 * @returns The item
 */
function toProjectItem(id: string, title: string, value: string, isOpen: boolean): IMenuItem {
  return {
    id: `project:open:${id}`,
    title,
    group: EMenuGroup.PROJECTS,
    words: isOpen ? "go to project, switch, tab, open" : "open project, recent",
    value,
    // One that is open is what is looked for sooner than one that is not.
    weight: isOpen ? OPEN_WEIGHT : undefined,
    noted: "list:projects",
    run: () => void switchProject(id),
    // Going to one that is open is told by what shows then.
    said: isOpen ? undefined : () => `Opening ${title}`,
  };
}

/**
 * @description
 * List the projects that are open but the one that is on, in the order of their tabs, each to go to
 */
export const listOpenItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useProjectStore.getState().projects, useProjectStore.getState().id, useTabsStore.getState().tabs],
  () => {
    const { id, projects } = useProjectStore.getState();
    const counts = new Map(projects.map(project => [project.id, project.count]));

    return useTabsStore.getState().tabs.filter(tab => tab.id !== id).map((tab) => {
      const count = tab.work?.document.history.present.state.textdraws.length ?? counts.get(tab.id) ?? 0;

      return toProjectItem(tab.id, tab.name, `Open, ${formatCount(count)}`, true);
    });
  },
);

/**
 * @description
 * List the projects there are but the one that is on, each to go to: those that are open first, in the order of their tabs,
 * and then the others the browser keeps, the one edited last first
 */
export const listProjectItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useProjectStore.getState().projects, useProjectStore.getState().id, useTabsStore.getState().tabs],
  () => {
    const open = new Set(useTabsStore.getState().tabs.map(tab => tab.id));
    const now = Date.now();
    const others = listPlain(useProjectStore.getState().projects).filter(project => !open.has(project.id));

    return [...listOpenItems(), ...others.map(project => toProjectItem(project.id, project.name, `${formatCount(project.count)}, ${formatAge(project.updatedAt, now)}`, false))];
  },
);

/**
 * @description
 * List what is done with all of the settings: taking them from a file, saving them to one, putting them back to their defaults, choosing the picture for new projects,
 * and going through the first of them again as on the first use, with the tour that comes after it there
 *
 * @returns The items
 */
export function listSettingsActions(): ReadonlyArray<IMenuItem> {
  const isChanged = Object.keys(useSettingsStore.getState().settings.shortcuts).length > 0;
  const base = { group: EMenuGroup.SETTINGS, place: "Settings" };

  return [
    { ...base, id: "settings:import", title: "Import settings", words: "load, read, restore, file", run: () => void importSettings() },
    { ...base, id: "settings:export", title: "Export settings", words: "save, back up, file", run: () => void exportSettings() },
    { ...base, id: "settings:reset", title: "Reset settings", words: "defaults, restore", run: () => void resetSettings() },
    { ...base, id: "settings:reset-shortcuts", title: "Reset all shortcuts", place: "Settings, Shortcuts", words: "defaults, restore, keys", problem: isChanged ? null : "No shortcut was changed", run: () => void resetShortcuts() },
    { ...base, id: "settings:new-picture", title: "Choose a picture for new projects…", place: "Settings, Editor, New projects", words: "default background, your own picture, image, wallpaper, screenshot", run: () => void chooseNewPicture(background => useSettingsStore.getState().setEditor({ background })) },
    ...FIRST_STEPS.map(({ id, start, title, words }): IMenuItem => ({ ...base, id: `settings:${id}`, title, place: "Settings, Editor", words, run: () => void start() })),
  ];
}
