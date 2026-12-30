import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { addNewTextDraw } from "../core/commands/create.helper.ts";
import { EAway } from "../core/enums/away.enum.ts";
import { ECommand } from "../core/enums/command.enum.ts";
import { ETextDrawKind } from "../core/enums/textdraw-kind.enum.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useTabsStore } from "../state/tabs.state.ts";
import { useShortcuts } from "./shortcuts.hook.ts";



/**
 * @description
 * Count the TextDraws of the store's document
 *
 * @returns How many it has
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

describe("useShortcuts", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should run the command of a key pressed anywhere in the window", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(0);

    fireEvent.keyDown(document.body, { key: "y", code: "KeyY", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should run a command with the shortcut the user gave it, and no longer with the one it started with", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);
    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] });

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);

    fireEvent.keyDown(document.body, { key: "u", code: "KeyU", ctrlKey: true });

    expect(count()).toBe(0);
  });

  it("should keep the browser from opening its menus as Alt is let go of after a drag, for as long as the editor is there", () => {
    const { unmount } = renderHook(() => useShortcuts());
    const drag = (): void => {
      fireEvent.pointerDown(document.body, { altKey: true });
      fireEvent.pointerUp(document.body, { altKey: true });
    };

    drag();

    // What the page keeps from the browser comes back as false.
    expect(fireEvent.keyUp(document.body, { key: "Alt" })).toBe(false);

    unmount();
    drag();

    expect(fireEvent.keyUp(document.body, { key: "Alt" })).toBe(true);
  });

  it("should run a command on a switch before the switch hears of the key and presses itself, once and never twice", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);
    addNewTextDraw(ETextDrawKind.TEXT);

    const toggle = document.body.appendChild(document.createElement("span"));
    const heard: Array<boolean> = [];

    toggle.role = "switch";
    toggle.addEventListener("keydown", event => heard.push(event.defaultPrevented));
    fireEvent.keyDown(toggle, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(toggle, { key: "q", code: "KeyQ" });

    expect(heard).toEqual([true, false]);
    expect(count()).toBe(1);
  });

  it("should run no command while the editor asks a question", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);
    void useDialogStore.getState().ask({ title: "Delete?", message: "It is gone.", confirm: "Delete", destructive: true, alternative: null });

    expect(fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false);
    expect(count()).toBe(1);
  });

  it("should run no command while another window has the project", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);
    useProjectStore.getState().leave(EAway.TAKEN);
    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should keep the press of a shortcut from the browser, and leave any other key to it", () => {
    renderHook(() => useShortcuts());

    expect(fireEvent.keyDown(document.body, { key: "d", code: "KeyD", ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: "q", code: "KeyQ", ctrlKey: true })).toBe(true);
  });

  it("should not run a command while the user types in a field", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);

    const input = document.body.appendChild(document.createElement("input"));

    expect(fireEvent.keyDown(input, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(input, { key: "Backspace", code: "Backspace" })).toBe(true);
    expect(count()).toBe(1);
  });

  it("should run undo from a field in which nothing is being typed", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);

    const input = document.body.appendChild(document.createElement("input"));

    input.dataset.settled = "";

    expect(fireEvent.keyDown(input, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false);
    expect(count()).toBe(0);
  });

  it("should keep the browser's own undo in the field that has the focus", () => {
    renderHook(() => useShortcuts());

    const focused = document.body.appendChild(document.createElement("input"));
    const other = document.body.appendChild(document.createElement("input"));

    focused.focus();

    expect(other.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true }))).toBe(false);
    expect(focused.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true }))).toBe(true);
    expect(other.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", bubbles: true, cancelable: true }))).toBe(true);
  });

  it("should leave a key alone when what it is pressed on has handled it", () => {
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);

    const button = document.body.appendChild(document.createElement("button"));

    button.addEventListener("keydown", event => event.preventDefault());
    fireEvent.keyDown(button, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should go to another project while another window has the one that is on, and do nothing to that", () => {
    const { id } = useProjectStore.getState();
    const [on] = useTabsStore.getState().tabs;

    renderHook(() => useShortcuts());
    useTabsStore.getState().arrange([on!, { ...on!, id: "new", isNew: true }]);
    useProjectStore.getState().leave(EAway.TAKEN);
    fireEvent.keyDown(document.body, { key: "t", code: "KeyT" });

    expect(count()).toBe(0);

    fireEvent.keyDown(document.body, { key: "ArrowRight", code: "ArrowRight", altKey: true, shiftKey: true });

    expect(useProjectStore.getState().id).toBe("new");
    expect(useTabsStore.getState().tabs.find(tab => tab.id === id)?.work?.project.away).toBe(EAway.TAKEN);
  });

  it("should stop listening when what uses it goes away", () => {
    const { unmount } = renderHook(() => useShortcuts());

    addNewTextDraw(ETextDrawKind.TEXT);
    unmount();
    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);

    const input = document.body.appendChild(document.createElement("input"));

    expect(input.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true }))).toBe(true);
  });

  it("should run a command once however many times it is used", () => {
    renderHook(() => useShortcuts());
    renderHook(() => useShortcuts());
    addNewTextDraw(ETextDrawKind.TEXT);
    addNewTextDraw(ETextDrawKind.TEXT);

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });
});
