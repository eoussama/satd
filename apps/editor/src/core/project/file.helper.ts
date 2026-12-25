import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { saveFile, toFileName } from "../file/file.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { serializeProject } from "./project.helper.ts";
import { isFileBehind, snapshotProject } from "./snapshot.helper.ts";



/**
 * @description
 * Save the project being edited as a file, and tie the project to the file: from then on the status bar says
 * whether the file has the project as it is, and saving writes to the same file again.
 *
 * - A project tied to a file the browser can write back to is written there, and nothing is asked.
 * - Otherwise the user is asked where to save where the browser can ask, and the file is downloaded elsewhere:
 *   under the name of the file the project is tied to, or under the name of the project when it has none.
 * - Saving anew forgets the file the project is tied to first, so the user is asked, or handed a file named after the project.
 *
 * A file that cannot be written is said so, and the project stays tied to what it was tied to.
 *
 * @param anew - Whether to save somewhere new whatever file the project is tied to, which it is not unless given
 * @returns A promise that settles with whether the project was saved, which it was not if the user gave up or the writing failed
 */
export async function saveProjectFile(anew: boolean = false): Promise<boolean> {
  const { file } = useProjectStore.getState();
  const tied = anew ? null : file;
  const project = snapshotProject();
  const mark = readProjectMark();
  const name = toFileName(tied?.name ?? project.document.name, PROJECT_FILE);
  const [error, saved] = await saveFile(PROJECT_FILE, name, serializeProject(project), tied?.handle ?? null);

  if (error !== null) {
    notify(`${name} could not be saved. ${error.message}`, { tone: EToastTone.ERROR });

    return false;
  }

  if (saved === null) {
    return false;
  }

  useProjectStore.getState().attach({ name: saved.name, handle: saved.handle, mark });
  notify(`Saved to ${saved.name}`);

  return true;
}

/**
 * @description
 * Make sure the file of the project being edited is not left behind without the user knowing, before the project is left.
 * When the file is behind and the settings have the editor ask, the user is asked whether to save it first:
 * saving goes on once the file is written, not saving goes on at once, and cancelling stays.
 * Whatever the answer, the browser keeps the project as it is: only the file is at stake.
 *
 * @returns A promise that settles with whether the project can be left
 */
export async function settleFile(): Promise<boolean> {
  const { file } = useProjectStore.getState();
  const { confirmations } = useSettingsStore.getState().settings.editor;

  if (file === null || !isFileBehind() || !confirmations[EConfirmation.LEAVE_FILE]) {
    return true;
  }

  const answer = await useDialogStore.getState().ask({
    title: `Save the changes to ${file.name}?`,
    message: "The project has changes the file does not. This browser keeps them either way, and the file stays as it was last saved unless you save it now.",
    confirm: "Save",
    destructive: false,
    alternative: "Don't save",
  });

  if (answer === EAnswer.CONFIRM) {
    return saveProjectFile();
  }

  return answer === EAnswer.ALTERNATIVE;
}
