import { deferred, tryCatch, withTimeout } from "@eoussama/core";
import { useDialogStore } from "../../state/dialog.state.ts";
import { HANDOVER_WAIT } from "../consts/window.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { listenToWindows, tellWindows, WINDOW_ID } from "./channel.helper.ts";
import { holdProject } from "./hold.helper.ts";



/**
 * @description
 * Ask the window that has a project to keep what it has yet to keep of it, and wait until it has
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether the project can be taken over: it cannot when the other window says that
 * its changes could not be kept. One that does not answer is asleep or gone, and has nothing it did not keep.
 */
async function askHolder(id: string): Promise<boolean> {
  const answer = deferred<boolean>();
  const stop = listenToWindows((note) => {
    if (note.kind === EWindowMessage.ANSWER && note.project === id && note.to === WINDOW_ID) {
      answer.resolve(note.isKept);
    }
  });

  tellWindows({ kind: EWindowMessage.ASK, project: id, from: WINDOW_ID });

  const [, isKept] = await tryCatch<Error, boolean>(async () => withTimeout(answer.promise, HANDOVER_WAIT));

  stop();

  return isKept ?? true;
}

/**
 * @description
 * Have this window be the one that edits a project, whichever window does now. A window that has it keeps what it has yet to keep first,
 * and then leaves it. One that could not keep its last changes does not leave it: they would be lost, and that is said.
 *
 * @param id - The id of the project
 * @param name - What the project is called, to say what became of it
 * @returns A promise that settles with whether this window has the project now
 */
export async function takeProject(id: string, name: string): Promise<boolean> {
  if (await holdProject(id)) {
    return true;
  }

  if (await askHolder(id)) {
    return holdProject(id, { steal: true });
  }

  notify(`${name} stays in the other window. Its last changes could not be kept there: go to that window and save them to a file first.`, { tone: EToastTone.ERROR });

  return false;
}

/**
 * @description
 * Have this window be the one that edits a project it is about to show, and ask first when another window does
 *
 * @param id - The id of the project
 * @param name - What the project is called
 * @returns A promise that settles with whether this window has the project now, which it does not when the user left it where it is
 */
export async function claimProject(id: string, name: string): Promise<boolean> {
  if (await holdProject(id)) {
    return true;
  }

  const answer = await useDialogStore.getState().ask({
    title: `${name} is open in another window`,
    message: "One window edits a project at a time, so that neither writes over the other. Going on with it here keeps every change made there first.",
    confirm: "Go on here",
    destructive: false,
    alternative: null,
  });

  return answer === EAnswer.CONFIRM && takeProject(id, name);
}
