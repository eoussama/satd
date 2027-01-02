import type { TNullable } from "@eoussama/core";

import type { IProject } from "../types/project.type.ts";
import type { IProjectSummary } from "../types/storage.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { copyPicture } from "../background/picture.helper.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { saveFile, toFileName } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { findFreeGroupName } from "../group/name.helper.ts";
import { deleteInTurn } from "../project/autosave.helper.ts";
import { serializeFile } from "../project/content.helper.ts";
import { listTemplates } from "../project/kind.helper.ts";
import { snapshotProject } from "../project/snapshot.helper.ts";
import { deletePicture } from "../storage/pictures.helper.ts";
import { readProject, toProjectRecord, writeProjectRecord } from "../storage/projects.helper.ts";
import { endWork } from "../tabs/show.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { beginWith } from "./begin.helper.ts";



/**
 * @description
 * Read a template of the user's own, and say so where that cannot be done
 *
 * @param template - What the lists show of it
 * @returns A promise that settles with the project it is, or with null
 */
async function readOwn(template: IProjectSummary): Promise<TNullable<IProject>> {
  const [, kept] = await readProject(template.id);

  if (kept === null) {
    notify(t("start.theTemplateCouldNotBeRead"), { tone: EToastTone.ERROR });
  }

  return kept?.project ?? null;
}

/**
 * @description
 * Keep a project as a template, and say so where the browser does not
 *
 * @param id - The id of the template
 * @param project - What it holds
 * @returns A promise that settles with what the lists show of it, or with null
 */
async function writeOwn(id: string, project: IProject): Promise<TNullable<IProjectSummary>> {
  const [error, summary] = await writeProjectRecord({ ...toProjectRecord(id, project, Date.now()), isTemplate: true });

  if (error !== null) {
    notify(t("start.nameCouldNotBeSavedAsATemplate", { name: project.document.name, message: error.message }), { tone: EToastTone.ERROR });
  }

  return summary;
}

/**
 * @description
 * Save the project as a template, which new projects can begin with. The project itself stays as it is, and what is done with it later is none of the template's.
 * One that is called the same is replaced, which is asked first. Where the browser has no room for it that is said.
 *
 * @returns A promise that settles once it is saved, or is not going to be
 */
export async function saveAsTemplate(): Promise<void> {
  endWork();

  const { id: from, projects } = useProjectStore.getState();
  const project = snapshotProject();
  const { name } = project.document;
  const same = listTemplates(projects).find(template => template.name === name);

  if (same !== undefined && await useDialogStore.getState().ask({
    title: t("start.replaceTheTemplateName", { name }),
    message: t("start.projectsThatBeganWithItStay"),
    confirm: t("common.replace"),
    destructive: true,
    alternative: null,
  }) !== EAnswer.CONFIRM) {
    return;
  }

  const id = same?.id ?? createId();
  // Where it was looked at from is of the project, and a new one shows whole.
  const summary = await writeOwn(id, { ...project, editor: { ...project.editor, camera: null } });

  if (summary === null) {
    return;
  }

  // That of the template whose place it takes goes with it, also where the project has none.
  if (same !== undefined) {
    await deletePicture(id);
  }

  await copyPicture(from, id);
  useProjectStore.getState().keep(summary, null);
  notify(t("start.nameIsATemplateNow", { name }));
}

/**
 * @description
 * Begin the project of the tab that is on with a template of the user's own
 *
 * @param template - What the lists show of it
 * @returns A promise that settles with whether the project shows
 */
export async function beginOwn(template: IProjectSummary): Promise<boolean> {
  const { id } = useProjectStore.getState();
  const project = await readOwn(template);

  return project !== null && beginWith(id, project, template.id);
}

/**
 * @description
 * Give a template another name, with a number behind it where another has that: one is replaced by the name. An empty one is none, and it keeps the one it has.
 *
 * @param template - What the lists show of it
 * @param text - What was typed
 * @returns A promise that settles once it has the name, or is not going to have it
 */
export async function renameTemplate(template: IProjectSummary, text: string): Promise<void> {
  const typed = text.trim();

  if (typed === "" || typed === template.name) {
    return;
  }

  const taken = new Set(listTemplates(useProjectStore.getState().projects).filter(({ id }) => id !== template.id).map(({ name }) => name));
  const project = await readOwn(template);
  const summary = project === null ? null : await writeOwn(template.id, { ...project, document: renameDocument(project.document, taken.has(typed) ? findFreeGroupName(taken, typed) : typed) });

  if (summary !== null) {
    useProjectStore.getState().keep(summary, null);
  }
}

/**
 * @description
 * Save a template as a file, which opens as a project anywhere
 *
 * @param template - What the lists show of it
 * @returns A promise that settles once it is saved, or was not
 */
export async function saveTemplate(template: IProjectSummary): Promise<void> {
  const project = await readOwn(template);

  if (project === null) {
    return;
  }

  const [error, saved] = await saveFile(PROJECT_FILE, toFileName(template.name, PROJECT_FILE), serializeFile(project, null), null);

  if (error !== null) {
    notify(t("common.nameCouldNotBeSaved", { name: template.name, reason: describeFileError(error) }), { tone: EToastTone.ERROR });
  }
  else if (saved !== null) {
    notify(t("common.savedToName", { name: saved.name }));
  }
}

/**
 * @description
 * Take a template out of the browser, which is asked first. The projects that began with it stay as they are.
 *
 * @param template - What the lists show of it
 * @returns A promise that settles once it is gone, or stays
 */
export async function removeTemplate(template: IProjectSummary): Promise<void> {
  const { id, name } = template;

  if (await useDialogStore.getState().ask({
    title: t("project.manage.deleteName", { name }),
    message: t("start.projectsThatBeganWithItStay"),
    confirm: t("common.delete"),
    destructive: true,
    alternative: null,
  }) !== EAnswer.CONFIRM) {
    return;
  }

  const error = await deleteInTurn(id);

  if (error !== null) {
    notify(t("common.nameCouldNotBeDeletedMessage", { name, message: error.message }), { tone: EToastTone.ERROR });

    return;
  }

  await deletePicture(id);
}
