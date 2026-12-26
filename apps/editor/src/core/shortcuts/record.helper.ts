import type { TPlatform } from "@satd/keymap";

import type { IRecordingStep } from "../types/shortcut.type.ts";
import type { IToldPress } from "./press.helper.ts";

import { readShortcut } from "@satd/keymap";
import { ERecording } from "../enums/recording.enum.ts";
import { toKeyPress } from "./press.helper.ts";



/**
 * @description
 * Tell what a key pressed while a shortcut is recorded does to the recording.
 *
 * - Escape alone gives the recording up. So it is the one key that cannot be recorded alone, and can with a modifier.
 * - Tab, alone or with Shift, is left to the browser: it moves the focus on, which ends the recording,
 *   so that whoever uses the keyboard alone is never caught in one. Nor should Tab run a command.
 * - A press that makes no shortcut, a modifier alone for one, leaves the recording waiting for the key.
 * - Any other press is the shortcut, read the way the keymap package reads every press.
 *
 * @param press - The key press, as the browser tells of it
 * @param platform - The kind of platform the key is pressed on
 * @returns What the press does, with the shortcut when it makes the one to take
 */
export function readRecording(press: IToldPress, platform: TPlatform): IRecordingStep {
  const shortcut = readShortcut(toKeyPress(press, platform), platform);

  if (shortcut === null) {
    return { step: ERecording.WAIT, shortcut: null };
  }

  const bare = !shortcut.mod && !shortcut.alt;

  if (bare && !shortcut.shift && shortcut.key === "escape") {
    return { step: ERecording.CANCEL, shortcut: null };
  }

  if (bare && shortcut.key === "tab") {
    return { step: ERecording.LEAVE, shortcut: null };
  }

  return { step: ERecording.TAKE, shortcut };
}
