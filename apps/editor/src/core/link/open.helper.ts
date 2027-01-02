import type { TNullable, TResult } from "@eoussama/core";
import type { IPackedScreen, LinkError } from "@satd/link";

import { t } from "@satd/language";
import { ELinkForm, ELinkProblem } from "@satd/link";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useLinkStore } from "../../state/link.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { SHEET_FILE } from "../consts/file.const.ts";
import { LINK_PART, OPENING_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { isLinked, takeAddress } from "./address.helper.ts";



/**
 * @description
 * What is said of a link whose screen cannot be had, by what is wrong with it. One with another password is said where that is typed.
 */
const PROBLEMS = {
  [ELinkProblem.DAMAGED]: t("link.theLinkIsDamaged"),
  [ELinkProblem.UNKNOWN_FORM]: t("link.theLinkIsOfANewerVersion"),
  [ELinkProblem.TOO_LARGE]: t("link.theLinkHoldsMoreThanAScreen"),
  [ELinkProblem.WRONG_PASSWORD]: t("link.thatIsNotThePassword"),
} as const;

/**
 * @description
 * Show a screen that came by link as a project of its own, on its own tab. What is open stays as it is, and a link that was opened before goes back to the project it made,
 * as long as that is as the link has it.
 *
 * @param text - The screen, as text
 * @returns A promise that settles once it shows, or the user was told why it does not
 */
async function showLinked(text: string): Promise<void> {
  const opener = await askForPart(OPENING_PART, t("project.whatOpensFiles"), () => void showLinked(text));

  await opener?.openText({ name: `${t("link.sharedScreen")}${SHEET_FILE.extension}`, text, modifiedAt: Date.now(), handle: null });
}

/**
 * @description
 * Take what came of opening a link
 *
 * @param opened - The text of the screen, or what is wrong with the link
 * @returns A promise that settles once the screen shows, or the user was told why it does not
 */
async function takeOpened(opened: TResult<LinkError, string>): Promise<void> {
  const [error, text] = opened;

  if (error === null) {
    await showLinked(text);
  }
  else {
    notify(PROBLEMS[error.problem], { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Open a screen that was shared by link. One with a password asks for that first.
 *
 * @param address - The link
 * @returns A promise that settles once it shows, asks for its password, or the user was told why it does neither
 */
export async function openLinked(address: string): Promise<void> {
  const links = await askForPart(LINK_PART, t("link.whatOpensLinks"), () => void openLinked(address));

  if (links === null) {
    return;
  }

  const [error, screen] = links.readLink(address);

  if (error !== null) {
    await takeOpened([error, null]);
  }
  else if (screen?.form === ELinkForm.LOCKED) {
    useLinkStore.getState().hold(screen);
    useDialogStore.getState().openDialog(EDialog.OPEN_LINK);
  }
  else if (screen !== null) {
    await takeOpened(await links.openLink(screen));
  }
}

/**
 * @description
 * Open the screen that waits for its password
 *
 * @param screen - The screen
 * @param password - What was typed
 * @param isAsked - Tells whether it is still to open once the password was tried, which it always is unless given
 * @returns A promise that settles with whether that is the password. The screen shows by then, and the dialog that asked is gone. Nothing is said of a password nobody asks about anymore.
 */
export async function unlockScreen(screen: IPackedScreen, password: string, isAsked: () => boolean = () => true): Promise<boolean> {
  const links = await askForPart(LINK_PART, t("link.whatOpensLinks"));
  const opened: TNullable<TResult<LinkError, string>> = await links?.openLink(screen, password) ?? null;

  if (!isAsked()) {
    return true;
  }

  if (opened?.[0]?.problem === ELinkProblem.WRONG_PASSWORD) {
    return false;
  }

  useDialogStore.getState().closeDialog();

  if (opened !== null) {
    await takeOpened(opened);
  }

  return true;
}

/**
 * @description
 * Open the screen the page was opened with, and each that comes by a link that is put into its address while it is open.
 * The address is the plain one right after, so that a reload does not open it again.
 *
 * @returns Stops the watching
 */
export function watchLinks(): () => void {
  const take = (): void => {
    if (isLinked()) {
      void openLinked(takeAddress());
    }
  };

  take();
  window.addEventListener("hashchange", take);

  return () => window.removeEventListener("hashchange", take);
}
