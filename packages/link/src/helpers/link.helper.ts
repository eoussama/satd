import type { TNullable, TResult } from "@eoussama/core";

import type { IPackedScreen } from "../types/index.ts";

import { tryCatch, tryCatchSync } from "@eoussama/core";

import { LINK_MARK, LINK_MAX_LENGTH } from "../consts/index.ts";
import { ELinkForm, ELinkProblem } from "../enums/index.ts";
import { LinkError } from "../errors/index.ts";
import { foldSheet } from "./fold.helper.ts";
import { fromLetters, toLetters } from "./letters.helper.ts";
import { lockBytes, unlockBytes } from "./lock.helper.ts";
import { packText, unpackText } from "./pack.helper.ts";
import { unfoldSheet } from "./unfold.helper.ts";



/**
 * @description
 * Write the link to a screen
 *
 * @param address - Where the editor is, such as https://satd.ouss.es/. What stands behind a # in it is left out.
 * @param screen - The packed screen
 * @returns The link
 */
function writeLink(address: string, screen: IPackedScreen): string {
  return `${address.split("#", 1)[0] ?? ""}${LINK_MARK}${screen.form}${toLetters(screen.bytes)}`;
}

/**
 * @description
 * Make the link to a screen, which holds all of it: nothing is kept anywhere else
 *
 * @param address - Where the editor is
 * @param text - The screen, as text
 * @returns The link, however long it is
 */
export function createLink(address: string, text: string): string {
  return writeLink(address, { form: ELinkForm.OPEN, bytes: packText(foldSheet(text)) });
}

/**
 * @description
 * Make the link to a screen that only opens with a password. The password is not in the link, and nobody can find it out from the link but by trying one after the other.
 *
 * @param address - Where the editor is
 * @param text - The screen, as text
 * @param password - The password
 * @returns A promise that settles with the link, however long it is
 */
export async function createLockedLink(address: string, text: string, password: string): Promise<string> {
  return writeLink(address, { form: ELinkForm.LOCKED, bytes: await lockBytes(packText(foldSheet(text)), password) });
}

/**
 * @description
 * Take the packed screen of a link, without looking into it. The link is not trusted.
 *
 * @param link - The link, or what stands in one from the # on
 * @returns The packed screen, null for a link to something else, or an error that says what is wrong with the link
 */
export function readLink(link: string): TResult<LinkError, TNullable<IPackedScreen>> {
  const at = link.indexOf(LINK_MARK);

  if (at === -1) {
    return [null, null];
  }

  if (link.length > LINK_MAX_LENGTH) {
    return [new LinkError(ELinkProblem.TOO_LARGE), null];
  }

  // A chat may put something behind a link that it takes for a part of it, such as the parenthesis or the period after it.
  const [, letter = "", letters = ""] = /^(.?)([\w-]*)/.exec(link.slice(at + LINK_MARK.length)) ?? [];
  const form = Object.values(ELinkForm).find(known => known === letter);

  if (form === undefined) {
    return [new LinkError(letter === "" ? ELinkProblem.DAMAGED : ELinkProblem.UNKNOWN_FORM), null];
  }

  const [error, bytes] = tryCatchSync<Error, Uint8Array<ArrayBuffer>>(() => fromLetters(letters));

  return error === null ? [null, { form, bytes }] : [new LinkError(ELinkProblem.DAMAGED, { cause: error }), null];
}

/**
 * @description
 * Open the packed screen of a link
 *
 * @param screen - The packed screen
 * @param password - The password, for one that is locked
 * @returns A promise that settles with the text of the screen, or with an error that says why it cannot be had
 */
export async function openLink(screen: IPackedScreen, password: string = ""): Promise<TResult<LinkError, string>> {
  return tryCatch<LinkError, string>(async () => unfoldSheet(unpackText(screen.form === ELinkForm.LOCKED ? await unlockBytes(screen.bytes, password) : screen.bytes)));
}
