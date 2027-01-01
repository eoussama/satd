import type { IShortcut } from "@satd/keymap";

import { createKeymap, EPlatform, resolveCommand } from "@satd/keymap";
import { afterEach, describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { COMMAND_DEFAULTS, KEYMAP } from "../consts/keymap.const.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { watchKeyboard } from "../utils/keyboard.ts";
import { runCommand } from "./command.helper.ts";
import { addNewTextDraw } from "./create.helper.ts";
import { isFieldKey, isOwnShortcut, isSettled, readTyped, runKeyPress, takesKeys, undoesElsewhere } from "./shortcut.helper.ts";



/**
 * @description
 * Put an element on the page, inside a parent when one is given, from a line of HTML
 *
 * @param html - The HTML of the element
 * @param parent - The element to put it in, the body unless given
 * @returns The element
 */
function mount(html: string, parent: Element = document.body): Element {
  parent.insertAdjacentHTML("beforeend", html);

  return parent.lastElementChild!;
}

/**
 * @description
 * Press a key on an element, as a browser would tell of it
 *
 * @param init - The key and what is held with it
 * @param target - What the key is pressed on, the body unless given
 * @returns The event, after it was dispatched
 */
function press(init: KeyboardEventInit, target: Element = document.body): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });

  target.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Make a shortcut of a key and what is held with it, nothing unless given
 *
 * @param init - The key, and the modifiers that are held
 * @returns The shortcut
 */
function shortcut(init: Partial<IShortcut> & Pick<IShortcut, "key">): IShortcut {
  return { mod: false, alt: false, shift: false, ...init };
}

/**
 * @description
 * Count the TextDraws of the store's document
 *
 * @returns How many it has
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

describe("the shortcuts", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("what takes keys for itself", () => {
    it("should be a field that is typed in", () => {
      expect(takesKeys(mount("<input />"))).toBe(true);
      expect(takesKeys(mount("<input type=\"number\" />"))).toBe(true);
      expect(takesKeys(mount("<textarea></textarea>"))).toBe(true);
      expect(takesKeys(mount("<select></select>"))).toBe(true);
      expect(takesKeys(mount("<div contenteditable=\"true\"></div>"))).toBe(true);
      expect(takesKeys(mount("<div contenteditable></div>"))).toBe(true);
    });

    it("should be what is inside a menu, a list, a dialog or a question", () => {
      expect(takesKeys(mount("<div role=\"menuitem\"></div>", mount("<div role=\"menu\"></div>")))).toBe(true);
      expect(takesKeys(mount("<div role=\"option\"></div>", mount("<div role=\"listbox\"></div>")))).toBe(true);
      expect(takesKeys(mount("<button></button>", mount("<div role=\"dialog\"></div>")))).toBe(true);
      expect(takesKeys(mount("<button></button>", mount("<div role=\"alertdialog\"></div>")))).toBe(true);
      expect(takesKeys(mount("<span></span>", mount("<div contenteditable=\"true\"></div>")))).toBe(true);
      expect(takesKeys(mount("<button></button>", mount("<div role=\"toolbar\" data-slot=\"color-dots\"></div>")))).toBe(true);
    });

    it("should not be a list that says the shortcuts are welcome in it, though a field in it still is", () => {
      const list = mount("<div role=\"listbox\" data-shortcuts></div>");

      expect(takesKeys(list)).toBe(false);
      expect(takesKeys(mount("<div role=\"option\"></div>", list))).toBe(false);
      expect(takesKeys(mount("<input />", list))).toBe(true);
    });

    it("should not be a button, the page, or what cannot be edited", () => {
      expect(takesKeys(mount("<button></button>"))).toBe(false);
      expect(takesKeys(mount("<div contenteditable=\"false\"></div>"))).toBe(false);
      expect(takesKeys(document.body)).toBe(false);
      expect(takesKeys(window)).toBe(false);
      expect(takesKeys(null)).toBe(false);
    });
  });

  describe("a key press", () => {
    it("should run the command its shortcut stands for, and keep the press from the browser", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const event = press({ key: "z", code: "KeyZ", ctrlKey: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.UNDO);
      expect(count()).toBe(0);
      expect(event.defaultPrevented).toBe(true);
    });

    it("should read mod as Command on Apple's platforms and as Control on the others", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      expect(runKeyPress(press({ key: "z", code: "KeyZ", ctrlKey: true }), KEYMAP, EPlatform.APPLE)).toBeNull();
      expect(runKeyPress(press({ key: "z", code: "KeyZ", metaKey: true }), KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(count()).toBe(1);
      expect(runKeyPress(press({ key: "z", code: "KeyZ", metaKey: true }), KEYMAP, EPlatform.APPLE)?.id).toBe(ECommand.UNDO);
      expect(count()).toBe(0);
    });

    it("should not be a shortcut with Control and Alt where AltGr types a letter, and be the sign it types", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const letter = press({ key: "\u0144", code: "KeyN", ctrlKey: true, altKey: true });

      expect(runKeyPress(letter, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(letter.defaultPrevented).toBe(false);
      expect(runKeyPress(press({ key: "]", code: "Digit9", ctrlKey: true, altKey: true }), KEYMAP, EPlatform.OTHER)?.id ?? null).toBe(resolveCommand(KEYMAP, { mod: false, alt: false, shift: false, key: "]" }));
    });

    it("should run a command by any of its shortcuts", () => {
      addNewTextDraw(ETextDrawKind.TEXT);
      runCommand(ECommand.UNDO);

      expect(runKeyPress(press({ key: "y", code: "KeyY", ctrlKey: true }), KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.REDO);
      expect(count()).toBe(1);

      runCommand(ECommand.UNDO);

      expect(runKeyPress(press({ key: "Z", code: "KeyZ", ctrlKey: true, shiftKey: true }), KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.REDO);
      expect(count()).toBe(1);
    });

    it("should run nothing for a press that stands for no command, and leave it to the browser", () => {
      const event = press({ key: "q", code: "KeyQ", ctrlKey: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(event.defaultPrevented).toBe(false);
    });

    it("should keep a character that stands for no command from the browser, but where one is typed and for the space bar", () => {
      const run = (init: KeyboardEventInit, target?: Element): boolean => {
        const event = press(init, target);

        expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();

        return event.defaultPrevented;
      };

      expect(run({ key: "/", code: "Slash" })).toBe(true);
      expect(run({ key: "'", code: "Quote" })).toBe(true);
      expect(run({ key: "Q", code: "KeyQ", shiftKey: true }, mount("<button></button>"))).toBe(true);

      expect(run({ key: "/", code: "Slash" }, mount("<input>"))).toBe(false);
      expect(run({ key: "/", code: "Slash" }, mount("<div contenteditable='true'></div>"))).toBe(false);
      expect(run({ key: " ", code: "Space" })).toBe(false);
      expect(run({ key: "F3", code: "F3" })).toBe(false);
      expect(run({ key: "f", code: "KeyF", altKey: true })).toBe(false);
    });

    it("should run nothing for a press that makes no shortcut", () => {
      const event = press({ key: "Shift", code: "ShiftLeft", shiftKey: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(event.defaultPrevented).toBe(false);
    });

    it("should keep a press from the browser even when its command is not available", () => {
      const event = press({ key: "d", code: "KeyD", ctrlKey: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(event.defaultPrevented).toBe(true);
    });

    it("should run nothing for a press something else has handled", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const event = press({ key: "z", code: "KeyZ", ctrlKey: true });

      event.preventDefault();

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(count()).toBe(1);
    });

    it("should run the command on a control that does nothing now, which keeps every key from the browser and has no use for any", () => {
      const button = mount("<button aria-disabled='true'>Undo</button>");
      const item = mount("<div role='menuitem' aria-disabled='true' tabindex='-1'>Select all</div>", mount("<div role='menu'></div>"));

      [button, item].forEach(target => target.addEventListener("keydown", event => event.preventDefault()));

      expect(runKeyPress(press({ key: "k", code: "KeyK", ctrlKey: true }, button), KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.COMMAND_MENU);
      useDialogStore.getState().closeMenu();
      expect(runKeyPress(press({ key: "k", code: "KeyK", ctrlKey: true }, item), KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.COMMAND_MENU);
      expect(runKeyPress(press({ key: "t", code: "KeyT" }, button), KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.NEW_TEXTDRAW);
      expect(runKeyPress(press({ key: "t", code: "KeyT" }, item), KEYMAP, EPlatform.OTHER)).toBeNull();
    });

    it("should run nothing while the editor asks a question, and still keep the press from the browser", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const event = press({ key: "z", code: "KeyZ", ctrlKey: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER, true)).toBeNull();
      expect(event.defaultPrevented).toBe(true);
      expect(count()).toBe(1);
    });

    it("should run nothing for a press that composes a character", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const event = press({ key: "z", code: "KeyZ", ctrlKey: true, isComposing: true });

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(count()).toBe(1);
    });
  });

  describe("a key press in a field", () => {
    it("should leave the press to the field, for a command that does not run while typing", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const input = mount("<input />");
      const undo = press({ key: "z", code: "KeyZ", ctrlKey: true }, input);
      const remove = press({ key: "Backspace", code: "Backspace" }, input);
      const all = press({ key: "a", code: "KeyA", ctrlKey: true }, input);

      expect(runKeyPress(undo, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(runKeyPress(remove, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(runKeyPress(all, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(undo.defaultPrevented).toBe(false);
      expect(remove.defaultPrevented).toBe(false);
      expect(all.defaultPrevented).toBe(false);
      expect(count()).toBe(1);
      expect(useDocumentStore.getState().selection).toHaveLength(1);
    });

    it("should run nothing either with a shortcut a field has no use for, and keep it from the browser, which would bookmark the page or go to another", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      for (const target of [mount("<textarea></textarea>"), mount("<div role='menu'><button></button></div>").firstElementChild!]) {
        for (const init of [{ key: "d", code: "KeyD" }, { key: "D", code: "KeyD", shiftKey: true }, { key: "g", code: "KeyG" }, { key: "[", code: "BracketLeft" }, { key: "H", code: "KeyH", shiftKey: true }]) {
          const event = press({ ...init, ctrlKey: true }, target);

          expect(runKeyPress(event, KEYMAP, EPlatform.OTHER), init.key).toBeNull();
          expect(event.defaultPrevented, init.key).toBe(true);
        }
      }

      // What is the shortcut of nothing is the browser's.
      expect(runKeyPress(press({ key: "t", code: "KeyT", ctrlKey: true }), KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(count()).toBe(1);
      expect(useDocumentStore.getState().hidden.size).toBe(0);
    });

    it("should type what AltGr types and run nothing, for any command and any shortcut it was given", () => {
      // Every command that runs while typing is given a shortcut with Control and Alt, which is how a browser of Windows tells of AltGr.
      const keys = ["n", "l", "e", "a", "s", "c", "o", "z", "7", "8", "9", "0", "q"];
      const typing = COMMANDS.filter(command => command.whileTyping);
      const keymap = createKeymap(COMMAND_DEFAULTS, Object.fromEntries(typing.map(({ id }, index) => [id, keys.filter((_, place) => place % typing.length === index).map(key => shortcut({ key, mod: true, alt: true }))])));
      const field = mount("<textarea></textarea>");

      for (const [key, code] of [["\u0144", "KeyN"], ["\u0142", "KeyL"], ["\u0119", "KeyE"], ["{", "Digit7"], ["[", "Digit8"], ["]", "Digit9"], ["}", "Digit0"], ["@", "KeyQ"], ["\\", "Minus"], ["~", "BracketRight"], ["|", "IntlBackslash"]] as const) {
        const event = press({ key, code, ctrlKey: true, altKey: true }, field);

        expect(runKeyPress(event, keymap, EPlatform.OTHER), key).toBeNull();
        expect(event.defaultPrevented, key).toBe(false);
      }
    });

    it("should run undo and redo from a field in which nothing is being typed, and nothing else", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const input = mount("<input data-settled />");
      const remove = press({ key: "Backspace", code: "Backspace" }, input);
      const all = press({ key: "a", code: "KeyA", ctrlKey: true }, input);
      const letter = press({ key: "t", code: "KeyT" }, input);

      expect(runKeyPress(remove, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(runKeyPress(all, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(runKeyPress(letter, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(letter.defaultPrevented).toBe(false);
      expect(count()).toBe(1);

      const undo = press({ key: "z", code: "KeyZ", ctrlKey: true }, input);

      expect(runKeyPress(undo, KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.UNDO);
      expect(undo.defaultPrevented).toBe(true);
      expect(count()).toBe(0);

      const redo = press({ key: "z", code: "KeyZ", ctrlKey: true, shiftKey: true }, input);

      expect(runKeyPress(redo, KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.REDO);
      expect(count()).toBe(1);
    });

    it("should leave undo to a field of a dialog, in which nothing of the document is edited", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const undo = press({ key: "z", code: "KeyZ", ctrlKey: true }, mount("<input data-settled />", mount("<div role=\"dialog\"></div>")));

      expect(runKeyPress(undo, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(undo.defaultPrevented).toBe(false);
      expect(count()).toBe(1);
    });

    it("should undo and redo from what stands over the editor and says that each change in it is a step, but not from a field in it that is typed in", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const picker = mount("<div role=\"dialog\" data-steps></div>");
      const [slider, settled, typed] = [mount("<div role=\"slider\" tabindex=\"0\"></div>", picker), mount("<input data-settled />", picker), mount("<input />", picker)];
      const travel = (target: Element, shiftKey = false): unknown => runKeyPress(press({ key: "z", code: "KeyZ", ctrlKey: true, shiftKey }, target), KEYMAP, EPlatform.OTHER)?.id;

      expect(travel(typed)).toBeUndefined();
      expect([travel(slider), count()]).toEqual([ECommand.UNDO, 0]);
      expect([travel(settled, true), count()]).toEqual([ECommand.REDO, 1]);
      expect([travel(picker), count()]).toEqual([ECommand.UNDO, 0]);
      expect(runKeyPress(press({ key: "a", code: "KeyA", ctrlKey: true }, slider), KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(travel(mount("<div role=\"slider\" tabindex=\"0\"></div>", mount("<div role=\"dialog\"></div>", picker)))).toBeUndefined();
    });

    it("should run a command that runs while typing", () => {
      const event = press({ key: "!", code: "Digit1", ctrlKey: true, shiftKey: true }, mount("<input />"));

      expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.TOGGLE_LAYERS);
      expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.LAYERS);
      expect(event.defaultPrevented).toBe(true);
    });

    it("should leave a letter to the field when a command that runs while typing was given it, and run the command elsewhere", () => {
      const keymap = createKeymap(COMMAND_DEFAULTS, { [ECommand.TOGGLE_LAYERS]: [shortcut({ key: "x" })], [ECommand.UNDO]: [shortcut({ key: "u" })] });
      const typed = press({ key: "x", code: "KeyX" }, mount("<input />"));
      const settled = press({ key: "u", code: "KeyU" }, mount("<input data-settled />"));

      expect(runKeyPress(typed, keymap, EPlatform.OTHER)).toBeNull();
      expect(runKeyPress(settled, keymap, EPlatform.OTHER)).toBeNull();
      expect(typed.defaultPrevented).toBe(false);
      expect(settled.defaultPrevented).toBe(false);
      expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();

      expect(runKeyPress(press({ key: "x", code: "KeyX" }), keymap, EPlatform.OTHER)?.id).toBe(ECommand.TOGGLE_LAYERS);
      expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.LAYERS);
    });

    it("should run a command that runs while typing by a function key it was given, which no field needs", () => {
      const keymap = createKeymap(COMMAND_DEFAULTS, { [ECommand.TOGGLE_LAYERS]: [shortcut({ key: "f9" })] });
      const event = press({ key: "F9", code: "F9" }, mount("<input />"));

      expect(runKeyPress(event, keymap, EPlatform.OTHER)?.id).toBe(ECommand.TOGGLE_LAYERS);
      expect(event.defaultPrevented).toBe(true);
    });

    it("should leave Escape to a menu that is open", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const item = mount("<div role=\"menuitem\" tabindex=\"-1\"></div>", mount("<div role=\"menu\"></div>"));

      expect(runKeyPress(press({ key: "Escape", code: "Escape" }, item), KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(useDocumentStore.getState().selection).toHaveLength(1);
    });
  });

  describe("a shortcut the editor has something to do for", () => {
    it("should be one of a command, whatever it is pressed on, and none the browser does the work of", () => {
      const isOwn = (init: KeyboardEventInit, target?: Element): boolean => isOwnShortcut(press(init, target), KEYMAP, EPlatform.OTHER);
      const field = mount("<input />");

      expect(isOwn({ key: "d", code: "KeyD", ctrlKey: true }, field)).toBe(true);
      expect(isOwn({ key: "F2", code: "F2" })).toBe(true);
      expect(isOwn({ key: "v", code: "KeyV", ctrlKey: true })).toBe(false);
      expect(isOwn({ key: "r", code: "KeyR", ctrlKey: true })).toBe(false);
      expect(isOwn({ key: "F5", code: "F5" })).toBe(false);
    });
  });

  describe("a shortcut a field needs for itself", () => {
    it("should be any key without Control or Command: a letter, a symbol, Enter, an arrow, with Shift or Alt or alone", () => {
      expect(isFieldKey(shortcut({ key: "s" }))).toBe(true);
      expect(isFieldKey(shortcut({ key: "?" }))).toBe(true);
      expect(isFieldKey(shortcut({ key: "enter" }))).toBe(true);
      expect(isFieldKey(shortcut({ key: "arrowleft", shift: true }))).toBe(true);
      expect(isFieldKey(shortcut({ key: "e", alt: true }))).toBe(true);
    });

    it("should not be a key with Control or Command, nor a function key", () => {
      expect(isFieldKey(shortcut({ key: "s", mod: true }))).toBe(false);
      expect(isFieldKey(shortcut({ key: "s", mod: true, alt: true, shift: true }))).toBe(false);
      expect(isFieldKey(shortcut({ key: "f2" }))).toBe(false);
      expect(isFieldKey(shortcut({ key: "f12", shift: true }))).toBe(false);
    });
  });

  describe("a field in which nothing is being typed", () => {
    it("should be one that says so of itself", () => {
      expect(isSettled(mount("<input data-settled />"))).toBe(true);
      expect(isSettled(mount("<input data-settled=\"\" />"))).toBe(true);
    });

    it("should not be a field of a dialog, which edits something else than the document", () => {
      expect(isSettled(mount("<input data-settled />", mount("<div role=\"dialog\"></div>")))).toBe(false);
      expect(isSettled(mount("<input data-settled />", mount("<div role=\"alertdialog\"></div>")))).toBe(false);
    });

    it("should not be any other field, nor what is no field", () => {
      expect(isSettled(mount("<input />"))).toBe(false);
      expect(isSettled(mount("<textarea></textarea>"))).toBe(false);
      expect(isSettled(document.body)).toBe(false);
      expect(isSettled(null)).toBe(false);
    });
  });

  describe("what is being typed in a field", () => {
    it("should be what the field holds after a change", () => {
      expect(readTyped("55", "282", "insertText")).toBe("55");
      expect(readTyped("282", "282", "insertText")).toBe("282");
      expect(readTyped("", "282", "deleteContentBackward")).toBe("");
      expect(readTyped("55", "282", undefined)).toBe("55");
    });

    it("should be nothing once the browser's own undo or redo brought the field back to what it shows", () => {
      expect(readTyped("282", "282", "historyUndo")).toBeNull();
      expect(readTyped("282", "282", "historyRedo")).toBeNull();
    });

    it("should still be what the field holds when an undo leaves something else than what it shows", () => {
      expect(readTyped("5", "282", "historyUndo")).toBe("5");
    });
  });

  describe("an undo of the browser's own", () => {
    /**
     * @description
     * Tell of what the browser is about to do to a field, as it does before it does it
     *
     * @param inputType - What it is about to do
     * @param target - The field it is about to do it to
     * @returns The event, after it was dispatched
     */
    function announce(inputType: string, target: Element): InputEvent {
      const event = new InputEvent("beforeinput", { inputType, bubbles: true, cancelable: true });

      target.dispatchEvent(event);

      return event;
    }

    it("should be told when it is for another field than the one that has the focus", () => {
      const focused = mount("<input />") as HTMLInputElement;
      const other = mount("<input />");

      focused.focus();

      expect(undoesElsewhere(announce("historyUndo", other))).toBe(true);
      expect(undoesElsewhere(announce("historyRedo", other))).toBe(true);
    });

    it("should be let through in the field that has the focus", () => {
      const focused = mount("<input />") as HTMLInputElement;

      focused.focus();

      expect(undoesElsewhere(announce("historyUndo", focused))).toBe(false);
      expect(undoesElsewhere(announce("historyRedo", focused))).toBe(false);
    });

    it("should not be mistaken for typing, wherever that is", () => {
      const focused = mount("<input />") as HTMLInputElement;
      const other = mount("<input />");

      focused.focus();

      expect(undoesElsewhere(announce("insertText", other))).toBe(false);
      expect(undoesElsewhere(announce("deleteContentBackward", focused))).toBe(false);
    });
  });

  describe("a key that is held", () => {
    it("should run a command that repeats again and again", () => {
      addNewTextDraw(ETextDrawKind.TEXT);
      addNewTextDraw(ETextDrawKind.TEXT);

      runKeyPress(press({ key: "z", code: "KeyZ", ctrlKey: true }), KEYMAP, EPlatform.OTHER);
      runKeyPress(press({ key: "z", code: "KeyZ", ctrlKey: true, repeat: true }), KEYMAP, EPlatform.OTHER);

      expect(count()).toBe(0);
    });

    it("should run a command that does not repeat once, and still keep the press from the browser", () => {
      addNewTextDraw(ETextDrawKind.TEXT);

      const first = press({ key: "d", code: "KeyD", ctrlKey: true });
      const held = press({ key: "d", code: "KeyD", ctrlKey: true, repeat: true });

      expect(runKeyPress(first, KEYMAP, EPlatform.OTHER)?.id).toBe(ECommand.DUPLICATE);
      expect(runKeyPress(held, KEYMAP, EPlatform.OTHER)).toBeNull();
      expect(count()).toBe(2);
      expect(held.defaultPrevented).toBe(true);
    });
  });

  describe("enter on a button", () => {
    /**
     * @description
     * Press Enter on a button, with a sprite selected or nothing
     *
     * @param tabbed - Whether the Tab key brought the focus to the button
     * @param selected - Whether a sprite is selected, which Enter changes
     * @returns Whether the press was kept from the button
     */
    function pressEnter(tabbed: boolean, selected: boolean): boolean {
      const unwatch = watchKeyboard();
      const button = mount("<button></button>");

      addNewTextDraw(ETextDrawKind.SPRITE);

      if (!selected) {
        useDocumentStore.getState().select([]);
      }

      if (tabbed) {
        press({ key: "Tab", code: "Tab" });
      }
      else {
        window.dispatchEvent(new PointerEvent("pointerdown"));
      }

      const event = press({ key: "Enter", code: "Enter" }, button);

      runKeyPress(event, KEYMAP, EPlatform.OTHER);
      unwatch();

      return event.defaultPrevented;
    }

    it("should press the button the Tab key brought the focus to", () => {
      expect(pressEnter(true, true)).toBe(false);
      expect(usePropertiesStore.getState().asked).toBeNull();
    });

    it("should be the canvas's on a button a click left the focus on", () => {
      expect(pressEnter(false, true)).toBe(true);
      expect(usePropertiesStore.getState().asked).toBe(EAsk.SPRITE);
    });

    it("should press the button when the canvas has no use for it", () => {
      expect(pressEnter(false, false)).toBe(false);
    });
  });

  it("should leave the paste of the browser to it, which hands over the clipboard without asking, and run any other shortcut for it", () => {
    const event = press({ key: "v", code: "KeyV", ctrlKey: true });

    expect(runKeyPress(event, KEYMAP, EPlatform.OTHER)).toBeNull();
    expect(event.defaultPrevented).toBe(false);

    const other = createKeymap(COMMAND_DEFAULTS, { [ECommand.PASTE]: [shortcut({ key: "f8" })] });
    const moved = press({ key: "F8", code: "F8" });

    expect(runKeyPress(moved, other, EPlatform.OTHER)?.id).toBe(ECommand.PASTE);
    expect(moved.defaultPrevented).toBe(true);
  });

  it("should keep the browser from pasting with a shortcut the user took from the command, but in a field", () => {
    const keymap = createKeymap(COMMAND_DEFAULTS, { [ECommand.PASTE]: [shortcut({ key: "f8" })] });
    const paste = { key: "v", code: "KeyV", ctrlKey: true };
    const onCanvas = press(paste);
    const inField = press(paste, mount("<input>"));

    expect(runKeyPress(onCanvas, keymap, EPlatform.OTHER)).toBeNull();
    expect(onCanvas.defaultPrevented).toBe(true);

    expect(runKeyPress(inField, keymap, EPlatform.OTHER)).toBeNull();
    expect(inField.defaultPrevented).toBe(false);
  });

  it("should take the keys to what a command opens to type in, which a button that runs it does not", () => {
    runCommand(ECommand.TOGGLE_SHEET);

    expect(useSheetStore.getState().asked).toBeNull();

    runCommand(ECommand.TOGGLE_SHEET);
    runKeyPress(press({ key: "j", code: "KeyJ", ctrlKey: true }), KEYMAP, EPlatform.OTHER);

    expect(useSheetStore.getState().asked).toBe("");
  });
});
