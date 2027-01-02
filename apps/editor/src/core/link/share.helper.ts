import type { TNullable } from "@eoussama/core";

import type { ICopy } from "../types/copy.type.ts";

import { formatWhole, t } from "@satd/language";
import { LINK_EASY_LENGTH, LINK_MAX_LENGTH } from "@satd/link";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { copyMade } from "../clipboard/text.helper.ts";
import { ENGINE_PART, LINK_PART } from "../consts/part.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { loadEngine } from "../sheet/engine.helper.ts";
import { saveAsText } from "../sheet/file.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Check if there is anything on the screen that could be shared
 *
 * @returns True if there is, false otherwise
 */
export function canShare(): boolean {
  return useDocumentStore.getState().history.present.state.textdraws.length > 0;
}

/**
 * @description
 * Tell what is copied of a link, and what is said then: a long one says that a file goes where it does not
 *
 * @param link - The link
 * @returns What is copied, or null for a link that is too long to open anywhere, which the user is told
 */
function toCopy(link: string): TNullable<ICopy> {
  const action = { label: t("commands.saveAsText"), run: () => void saveAsText() };

  if (link.length > LINK_MAX_LENGTH) {
    notify(t("link.thisScreenIsTooLargeForALink"), { tone: EToastTone.ERROR, action });

    return null;
  }

  return link.length > LINK_EASY_LENGTH
    ? { text: link, said: t("link.longLinkCopied", { count: formatWhole(link.length), most: formatWhole(LINK_EASY_LENGTH) }), action }
    : { text: link, said: t("link.linkCopied") };
}

/**
 * @description
 * Copy a link to the screen, which has all of it behind the address of the editor. Nothing is sent anywhere.
 *
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyLink(): Promise<void> {
  return copyMade(() => {
    const [engine, links] = [ENGINE_PART.get(), LINK_PART.get()];

    return engine !== null && links !== null ? toCopy(links.createLink(window.location.href, engine.readText())) : makeLink(null);
  });
}

/**
 * @description
 * Make a link to the screen once what makes it is loaded
 *
 * @param password - The password it is to open with, or null for one that is for everybody
 * @returns A promise that settles with what is copied, or with null when it could not be made, which the user was told
 */
async function makeLink(password: TNullable<string>): Promise<TNullable<ICopy>> {
  const [engine, links] = await Promise.all([loadEngine(), askForPart(LINK_PART, t("link.whatMakesLinks"))]);

  if (engine === null || links === null) {
    return null;
  }

  const [address, text] = [window.location.href, engine.readText()];

  return toCopy(password === null ? links.createLink(address, text) : await links.createLockedLink(address, text, password));
}

/**
 * @description
 * Copy a link to the screen that opens with a password only, and close the dialog that asked for it
 *
 * @param password - The password
 * @param isAsked - Tells whether it is still to be copied once it is made, which it always is unless given
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyLockedLink(password: string, isAsked: () => boolean = () => true): Promise<void> {
  await copyMade(async () => {
    const copy = await makeLink(password);

    return isAsked() ? copy : null;
  });

  if (isAsked()) {
    useDialogStore.getState().closeDialog();
  }
}
