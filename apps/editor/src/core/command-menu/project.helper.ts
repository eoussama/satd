import type { IMenuItem, IMenuText } from "../types/menu.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { SCRIPT_ACCEPT } from "../consts/import.const.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { openScriptFile } from "../import/source.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/session.helper.ts";
import { formatAge, formatCount } from "../project/time.helper.ts";
import { exportSettings, importSettings, resetSettings, resetShortcuts } from "../settings/file.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * The name of the project, which is that of its document
 */
export const PROJECT_NAME_CONTROL: IMenuText = {
  id: "project:name",
  group: EMenuGroup.COMMANDS,
  title: "Rename the project",
  place: "Document menu",
  words: "project name, document name, title",
  kind: EMenuControl.TEXT,
  isFreeName: true,
  read: () => useDocumentStore.getState().history.present.state.name,
  check: name => name.trim() === "" ? "A project needs a name" : null,
  write: name => useDocumentStore.getState().change("Rename document", document => renameDocument(document, name)),
};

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
 * What is done with the project that is open, beside what has a command
 */
export const PROJECT_ITEMS: ReadonlyArray<IMenuItem> = [
  { id: "project:duplicate", group: EMenuGroup.COMMANDS, title: "Duplicate the project", place: "Document menu", words: "copy, clone", run: () => void duplicateProject() },
  { id: "project:delete", group: EMenuGroup.COMMANDS, title: "Delete the project", place: "Document menu", words: "remove, erase, trash", run: () => void removeProject() },
  { id: "project:script", group: EMenuGroup.COMMANDS, title: "Import a script file…", place: "Import from Pawn", words: "open script, pwn, inc, read code", run: () => void importScript() },
];

/**
 * @description
 * List the projects the browser keeps but the one that is open, the one edited last first, each to open
 */
export const listProjectItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useProjectStore.getState().projects, useProjectStore.getState().id],
  () => {
    const { id, projects } = useProjectStore.getState();
    const now = Date.now();

    return projects.filter(project => project.id !== id).map((project): IMenuItem => ({
      id: `project:open:${project.id}`,
      title: project.name,
      group: EMenuGroup.PROJECTS,
      words: "open project, recent",
      value: `${formatCount(project.count)}, ${formatAge(project.updatedAt, now)}`,
      noted: "list:projects",
      run: () => void switchProject(project.id),
      said: () => `Opening ${project.name}`,
    }));
  },
);

/**
 * @description
 * List what is done with all of the settings: taking them from a file, saving them to one, and putting them back to their defaults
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
  ];
}
