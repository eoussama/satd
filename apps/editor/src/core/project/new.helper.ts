import type { IProject } from "../types/project.type.ts";

import { createDocument } from "@satd/model";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { isSameBackground } from "../view/background.helper.ts";
import { createProject } from "./project.helper.ts";



/**
 * @description
 * Make a new project: an empty document, with what the settings start a project with. Its code is written for the server they say,
 * and what they say lies behind its TextDraws. This is the one place they are used: a project that is read, from the browser or from a file,
 * and says nothing of either is for open.mp and over black, whatever they are.
 *
 * @param name - What the project is called
 * @returns The project, which says what differs from what a project that says nothing has, and nothing else
 */
export function createNewProject(name: string): IProject {
  const { background, server } = useSettingsStore.getState().settings.editor;

  return createProject(createDocument({ name }), {
    background: isSameBackground(background, DEFAULT_BACKGROUND) ? null : background,
    export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, target: server } },
  });
}
