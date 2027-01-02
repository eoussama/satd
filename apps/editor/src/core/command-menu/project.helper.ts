import type { IMenuItem, IMenuText } from "../types/menu.type.ts";

import { joinParts, t } from "@satd/language";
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
import { listPlain } from "../project/kind.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/manage.helper.ts";
import { renameProject, toProjectWord } from "../project/rename.helper.ts";
import { formatAge, formatCount } from "../project/time.helper.ts";
import { exportSettings, importSettings, resetSettings, resetShortcuts } from "../settings/file.helper.ts";
import { isAtStart } from "../start/shown.helper.ts";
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
    title: t(word === "prefab" ? "project.renamePrefab" : "project.renameProject"),
    place: t("common.fileMenu"),
    words: t("commandMenu.projectNameDocumentNameTitle"),
    kind: EMenuControl.TEXT,
    isFreeName: true,
    read: () => useDocumentStore.getState().history.present.state.name,
    check: name => name.trim() === "" ? t(word === "prefab" ? "commandMenu.aPrefabNeedsAName" : "commandMenu.aProjectNeedsAName") : null,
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
  // What is under the start page is no project yet.
  const problem = isAtStart() ? t("start.beginAProjectFirst") : null;

  return [
    { id: "project:duplicate", group: EMenuGroup.COMMANDS, title: t(word === "prefab" ? "project.duplicatePrefab" : "project.duplicateProject"), place: t("common.fileMenu"), words: t("commandMenu.copyCloneProject"), problem, run: () => void duplicateProject() },
    { id: "project:delete", group: EMenuGroup.COMMANDS, title: t(word === "prefab" ? "project.deletePrefab" : "project.deleteProject"), place: t("common.fileMenu"), words: t("commandMenu.removeEraseTrashProject"), problem, run: () => void removeProject() },
    { id: "project:script", group: EMenuGroup.COMMANDS, title: t("commandMenu.importAScriptFile"), place: t("common.importFromPawn"), words: t("commandMenu.openScriptPwnIncReadCode"), run: () => void importScript() },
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
    words: isOpen ? t("commandMenu.goToProjectSwitchTabOpen") : t("commandMenu.openProjectRecent"),
    value,
    // One that is open is what is looked for sooner than one that is not.
    weight: isOpen ? OPEN_WEIGHT : undefined,
    noted: "list:projects",
    run: () => void switchProject(id),
    // Going to one that is open is told by what shows then.
    said: isOpen ? undefined : () => t("commandMenu.openingTitle", { title }),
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

      return toProjectItem(tab.id, tab.name, t("commandMenu.project.openCount", { count: formatCount(count) }), true);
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

    return [...listOpenItems(), ...others.map(project => toProjectItem(project.id, project.name, joinParts([formatCount(project.count), formatAge(project.updatedAt, now)]), false))];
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
  const base = { group: EMenuGroup.SETTINGS, place: t("common.settings") };

  return [
    { ...base, id: "settings:import", title: t("common.importSettings"), words: t("commandMenu.loadReadRestoreFile"), run: () => void importSettings() },
    { ...base, id: "settings:export", title: t("common.exportSettings"), words: t("commandMenu.saveBackUpFile"), run: () => void exportSettings() },
    { ...base, id: "settings:reset", title: t("common.resetSettings"), words: t("commandMenu.project.defaultsRestore"), run: () => void resetSettings() },
    { ...base, id: "settings:reset-shortcuts", title: t("commandMenu.resetAllShortcuts"), place: t("commandMenu.project.settingsShortcuts"), words: t("commandMenu.defaultsRestoreKeys"), problem: isChanged ? null : t("commandMenu.noShortcutWasChanged"), run: () => void resetShortcuts() },
    { ...base, id: "settings:new-picture", title: t("commandMenu.chooseAPictureForNewProjects"), place: t("commandMenu.settingsEditorNewProjects"), words: t("commandMenu.yourOwnPictureImageScreenshot"), run: () => void chooseNewPicture(background => useSettingsStore.getState().setEditor({ background })) },
    ...FIRST_STEPS.map(({ id, start, title, words }): IMenuItem => ({ ...base, id: `settings:${id}`, title, place: t("commandMenu.settingsEditor"), words, run: () => void start() })),
  ];
}
