import type { TNullable } from "@eoussama/core";
import type { IShortcut, TKeymap, TPlatform } from "@satd/keymap";

import type { TCommand } from "../enums/command.enum.ts";
import type { IToldPress } from "../shortcuts/press.helper.ts";
import type { ICommand } from "../types/command.type.ts";

import { ENamedKey, readShortcut, resolveCommand, serializeShortcut } from "@satd/keymap";
import { ECommand } from "../enums/command.enum.ts";
import { toKeyPress } from "../shortcuts/press.helper.ts";
import { isPointerWorked, isPressable } from "../utils/keyboard.ts";
import { findCommand, isNativeShortcut } from "./command.helper.ts";
import { readContexts } from "./context.helper.ts";



/**
 * @description
 * What a character is typed in
 */
const FIELDS = ["input", "textarea", "select", "[contenteditable='']", "[contenteditable='true']"];

/**
 * @description
 * What takes keys for itself: a field being typed in, and a menu, a list, a dialog or a question being browsed.
 * A list of the editor's own, such as the layers, is not one: it says that the shortcuts are welcome in it,
 * since what is selected in it is what the commands act on. Nor is what says that another window has the project: the tabs are gone through beside it.
 * The dots that color the selected words of a text are of that text: a cut from there is never one of the TextDraw.
 */
const KEY_TAKERS = [
  ...FIELDS,
  "[role='menu']",
  "[role='listbox']:not([data-shortcuts])",
  "[role='dialog']",
  "[role='alertdialog']:not([data-shortcuts])",
  "[data-slot='color-dots']",
].join(", ");

/**
 * @description
 * What stands over the editor and is not the document: a dialog, and the question the editor asks.
 * A field in one of them edits something else than the document, so undo and redo do not go through to it from there.
 */
const OVERLAYS = "[role='dialog'], [role='alertdialog']";

/**
 * @description
 * What such a thing says of itself where it changes the document all the same, as the picker of a color beside its field does:
 * each change in it is a step, and undo and redo go through them from in there.
 */
const STEPS = "[data-steps]";

/**
 * @description
 * What a field says of itself while it shows its value and nothing is being typed in it
 */
const SETTLED_FIELD = "[data-settled]";

/**
 * @description
 * The commands that go through the history of the document. They run in a field in which nothing is being typed:
 * the field has no typing for mod+z to undo, so there it undoes the last step, as it does everywhere else.
 */
const HISTORY_COMMANDS: ReadonlyArray<string> = [ECommand.UNDO, ECommand.REDO];

/**
 * @description
 * The changes the browser makes to a field by itself, from its own history of what was typed
 */
const HISTORY_INPUTS: ReadonlyArray<string> = ["historyUndo", "historyRedo"];

/**
 * @description
 * What a control that has the focus and does nothing now says of itself, such as undo once there is nothing left to undo
 */
const RESTING_CONTROL = "[aria-disabled='true']";

/**
 * @description
 * The keys that press the control that has the focus
 */
const PRESSING_KEYS: ReadonlyArray<string> = [ENamedKey.ENTER, ENamedKey.SPACE];

/**
 * @description
 * The letters a field does something with by itself as Control or Command is held: all of it is selected, copied, cut, pasted, undone and redone
 */
const EDITING_KEYS: ReadonlyArray<string> = ["a", "c", "v", "x", "y", "z"];

/**
 * @description
 * What a function key is written as in a shortcut, f1 to f24
 */
const FUNCTION_KEY = /^f\d{1,2}$/;

/**
 * @description
 * Check if what a key is pressed on takes keys for itself, so that a letter typed there is a letter and not a shortcut.
 * It does when it is a field being typed in or is inside one, or is inside a menu, a list or a dialog,
 * unless the list is one that welcomes the shortcuts.
 *
 * @param target - What the key is pressed on, which is what has the focus
 * @returns True if the keys are its own, false otherwise
 */
export function takesKeys(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(KEY_TAKERS) !== null;
}

/**
 * @description
 * Check if something is a field, or is in one, where what is typed or dropped ends up as text
 *
 * @param target - What is typed or dropped on
 * @returns True if it is, false otherwise
 */
export function isField(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(FIELDS.join(", ")) !== null;
}

/**
 * @description
 * Check if a shortcut is one a field needs for itself, whatever command has it. Without Control or Command a key types
 * a character, moves the caret or ends the typing, and only a function key does none of that.
 * Any command can be given any shortcut, so one that runs while typing may be given a letter:
 * it still does not run where the letter is typed.
 *
 * @param shortcut - The shortcut pressed
 * @returns True if a field is to have the press, false otherwise
 */
export function isFieldKey(shortcut: IShortcut): boolean {
  return !shortcut.mod && !FUNCTION_KEY.test(shortcut.key);
}

/**
 * @description
 * Check if a shortcut is one that nothing is done with where keys are taken, but by the browser: it would bookmark the page, or go to another one.
 *
 * @param shortcut - The shortcut of a command that does not run there
 * @returns True if it is, false for a key that is typed, that moves the caret or that edits
 */
function isIdle(shortcut: IShortcut): boolean {
  return shortcut.mod && shortcut.key.length === 1 && !EDITING_KEYS.includes(shortcut.key);
}

/**
 * @description
 * Check if a field shows its value with nothing being typed in it, which a field of the properties says of itself.
 * Such a field has no typing to undo, so undo and redo act on the document from it.
 * A field of a dialog is not one, unless the dialog changes the document: it stands over that, and what it edits is something else.
 *
 * @param target - What a key is pressed on
 * @returns True if it is a field of the editor in which nothing is being typed, false otherwise
 */
export function isSettled(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.matches(SETTLED_FIELD) && target.closest(OVERLAYS)?.matches(STEPS) !== false;
}

/**
 * @description
 * Check if undo and redo go through the steps of the document from something that takes the other keys for itself:
 * a field in which nothing is being typed, and all but the fields of what stands over the editor and changes the document
 *
 * @param target - What a key is pressed on
 * @returns True if they do, false otherwise
 */
function isAmongSteps(target: TNullable<EventTarget>): boolean {
  return isSettled(target) || (target instanceof Element && !isField(target) && target.closest(OVERLAYS)?.matches(STEPS) === true);
}

/**
 * @description
 * Check if the browser is about to undo or redo typing somewhere else than in the field that has the focus.
 * A browser keeps one history of typing for the whole page: once the field with the focus has nothing left to undo,
 * mod+z there goes on to whatever was typed in another field before, however long ago, and moves the focus to it.
 * That is to be kept from happening, since what the other field then shows is no longer what the document has.
 *
 * @param event - What the browser is about to do to a field, as it tells of it before it does
 * @returns True if it is an undo or a redo of the browser's own, in another field than the one that has the focus
 */
export function undoesElsewhere(event: InputEvent): boolean {
  return HISTORY_INPUTS.includes(event.inputType) && event.target !== document.activeElement;
}

/**
 * @description
 * Read what a field holds after a change as what is being typed in it, or as nothing typed
 * when the browser's own undo or redo brought it back to what the field shows anyway
 *
 * @param value - What the field holds after the change
 * @param shown - What the field shows while nothing is typed in it
 * @param inputType - What made the change, as the browser tells of it
 * @returns What is being typed, or null when the typing was undone
 */
export function readTyped(value: string, shown: string, inputType: unknown): TNullable<string> {
  return value === shown && typeof inputType === "string" && HISTORY_INPUTS.includes(inputType) ? null : value;
}

/**
 * @description
 * Check if a key press is for the control it is pressed on: Enter or the space bar on a button the focus was brought to,
 * with the Tab key or by a screen reader.
 * A click leaves the focus on a button too, and the next Enter is then for the canvas, unless the canvas has no use for it.
 *
 * @param shortcut - The shortcut pressed
 * @param target - What the key is pressed on
 * @param command - The command the shortcut would run
 * @returns True if the control is to have the press, false otherwise
 */
function isPress(shortcut: IShortcut, target: TNullable<EventTarget>, command: ICommand): boolean {
  const isPressing = PRESSING_KEYS.includes(shortcut.key) && !shortcut.mod && !shortcut.alt && !shortcut.shift;

  return isPressing && isPressable(target) && (!isPointerWorked() || !command.isAvailable());
}

/**
 * @description
 * Check if a key press is on a control that does nothing now. Such a control keeps the focus, so that whoever pressed it last is not lost,
 * and keeps the browser from doing anything with a key pressed on it. It has no use for the key itself: a shortcut is still a shortcut there.
 *
 * @param target - What the key is pressed on
 * @returns True if it is, false otherwise
 */
function isResting(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.matches(RESTING_CONTROL);
}

/**
 * @description
 * Check if a key press types a character where nothing is typed. The space bar is none: it presses the control that has the focus.
 *
 * @param event - The key press
 * @returns True if it does, false otherwise
 */
function isStray(event: KeyboardEvent): boolean {
  const { altKey, ctrlKey, key, metaKey, target } = event;

  return key.length === 1 && key !== " " && !altKey && !ctrlKey && !metaKey && !isField(target);
}

/**
 * @description
 * Find the command a shortcut runs as things are: one that is bound to something that holds now, or else the one that has it otherwise
 *
 * @param keymap - The keymap in force
 * @param shortcut - The shortcut
 * @returns The command, or null when no command has the shortcut
 */
function findBound(keymap: TKeymap, shortcut: IShortcut): TNullable<ICommand> {
  const usual = resolveCommand(keymap, shortcut);
  const bound = readContexts().map(context => resolveCommand(keymap, shortcut, context)).find(command => command !== usual);

  return findCommand(bound ?? usual ?? "");
}

/**
 * @description
 * Find the command a key press is the shortcut of, for something that has a part in what the shortcuts do or keeps the keys to itself.
 * A key a field needs for itself is of none there, so a letter is always typed.
 *
 * @param event - The key press
 * @param keymap - The keymap in force
 * @param platform - The kind of platform the key is pressed on
 * @returns The command, or null when it is the shortcut of none
 */
export function findPressed(event: KeyboardEvent, keymap: TKeymap, platform: TPlatform): TNullable<ICommand> {
  const shortcut = event.isComposing ? null : readShortcut(toKeyPress(event, platform), platform);

  return shortcut === null || (isFieldKey(shortcut) && isField(event.target)) ? null : findBound(keymap, shortcut);
}

/**
 * @description
 * Check if a key press is the shortcut of a command, for something that keeps the keys to itself and does what the command does
 *
 * @param event - The key press
 * @param command - The id of the command
 * @param keymap - The keymap in force
 * @param platform - The kind of platform the key is pressed on
 * @returns True if the command would run with it, false otherwise
 */
export function isPressOf(event: KeyboardEvent, command: TCommand, keymap: TKeymap, platform: TPlatform): boolean {
  return findPressed(event, keymap, platform)?.id === command;
}

/**
 * @description
 * Check if a key press is the shortcut of a command the editor runs by itself, whatever it is pressed on.
 * One the browser does the work of, as pasting, is none: only a press of the user's own has it do that.
 *
 * @param press - The key press
 * @param keymap - The keymap in force
 * @param platform - The kind of platform the key is pressed on
 * @returns True if it is, false otherwise
 */
export function isOwnShortcut(press: IToldPress, keymap: TKeymap, platform: TPlatform): boolean {
  const shortcut = readShortcut(toKeyPress(press, platform), platform);
  const command = shortcut === null ? null : findBound(keymap, shortcut);

  return shortcut !== null && command !== null && command.native !== serializeShortcut(shortcut);
}

/**
 * @description
 * Run the command a key press stands for, if it stands for one that may run where the key is pressed.
 *
 * - A press something else has already handled, and one that only composes a character, run nothing.
 *   One a control that does nothing now kept from the browser was handled by nothing.
 * - What AltGr types is what it types, and no shortcut with Control and Alt.
 * - A press on what takes keys for itself runs only a command whose shortcuts run while typing.
 *   Any other is left to what it is pressed on, so mod+z in a field undoes the typing. One that does nothing there is kept from the browser all the same.
 * - A field in which nothing is being typed has no typing to undo: undo and redo run from it, and from the picker of a color and the like,
 *   where each change is a step of the document.
 * - Enter and the space bar press the control the focus was brought to, whatever command has them, unless a click left it there.
 * - A press a field needs for itself is left to what takes keys whatever command has it, so a letter is always typed.
 * - A press the browser does the same with by itself is left to it, and nothing runs here: the browser tells of it otherwise.
 *   Once the user took that shortcut from the command it does nothing, and not what the browser would go on doing.
 * - Any other press that stands for a command is kept from the browser, whether the command then runs or not,
 *   so mod+d never opens the browser's bookmarks.
 * - A character that stands for no command is kept from the browser where nothing is typed. Firefox searches the page for what is typed
 *   after a slash and a quote, and for anything once it is told to, and its search then has the keys that were meant for the tools.
 * - A key that is held runs only a command that repeats, and a command that is not available does not run.
 * - While the editor asks a question no command runs at all: the question is answered first.
 * - While another window has the project that is on, only a command runs that does nothing to it.
 * - While a dialog lies over the editor only a command runs from beside it, as from a toast, whose shortcuts run while typing: what lies under it is not at hand.
 *   What one of those opens under the dialog, from wherever it is pressed, is not given the keys: they are the dialog's.
 *
 * @param event - The key press, as the browser tells of it
 * @param keymap - The keymap in force
 * @param platform - The kind of platform the key is pressed on
 * @param asking - Whether the editor is asking a question, which it is not unless given
 * @param away - Whether another window has the project that is on, which it has not unless given
 * @param covered - Whether a dialog, the preview or the like lies over the editor, which none does unless given
 * @returns The command that ran, or null if the press ran none
 */
export function runKeyPress(event: KeyboardEvent, keymap: TKeymap, platform: TPlatform, asking: boolean = false, away: boolean = false, covered: boolean = false): TNullable<ICommand> {
  if ((event.defaultPrevented && !isResting(event.target)) || event.isComposing) {
    return null;
  }

  const shortcut = readShortcut(toKeyPress(event, platform), platform);
  const command = shortcut === null ? null : findBound(keymap, shortcut);

  if (shortcut === null || command === null) {
    if (isStray(event) || (shortcut !== null && isNativeShortcut(serializeShortcut(shortcut)) && !takesKeys(event.target))) {
      event.preventDefault();
    }

    return null;
  }

  const allowed = !isFieldKey(shortcut) && (command.whileTyping || (isAmongSteps(event.target) && HISTORY_COMMANDS.includes(command.id)));

  if ((takesKeys(event.target) && !allowed) || isPress(shortcut, event.target, command)) {
    if (isIdle(shortcut)) {
      event.preventDefault();
    }

    return null;
  }

  // The browser does this one by itself, and says so in an event that is heard elsewhere, unless it was kept from it.
  if (command.native === serializeShortcut(shortcut) && !event.defaultPrevented) {
    return null;
  }

  event.preventDefault();

  if (asking || (covered && !allowed) || (away && command.whileAway !== true) || (event.repeat && !command.repeats) || !command.isAvailable()) {
    return null;
  }

  command.run();

  if (!covered) {
    command.takeKeys?.();
  }

  return command;
}
