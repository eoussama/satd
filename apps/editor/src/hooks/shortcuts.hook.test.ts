import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { runCommand } from "../core/commands/command.helper.ts";
import { EAway } from "../core/enums/away.enum.ts";
import { ECommand } from "../core/enums/command.enum.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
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
    runCommand(ECommand.NEW_TEXTDRAW);

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(0);

    fireEvent.keyDown(document.body, { key: "y", code: "KeyY", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should run a command with the shortcut the user gave it, and no longer with the one it started with", () => {
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);
    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] });

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);

    fireEvent.keyDown(document.body, { key: "u", code: "KeyU", ctrlKey: true });

    expect(count()).toBe(0);
  });

  it("should run no command while the editor asks a question", () => {
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);
    void useDialogStore.getState().ask({ title: "Delete?", message: "It is gone.", confirm: "Delete", destructive: true, alternative: null });

    expect(fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false);
    expect(count()).toBe(1);
  });

  it("should run no command while another window has the project", () => {
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);
    useProjectStore.getState().leave(EAway.TAKEN);
    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should keep the press of a shortcut from the browser, and leave any other key to it", () => {
    renderHook(() => useShortcuts());

    expect(fireEvent.keyDown(document.body, { key: "d", code: "KeyD", ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: "q", code: "KeyQ" })).toBe(true);
  });

  it("should not run a command while the user types in a field", () => {
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);

    const input = document.body.appendChild(document.createElement("input"));

    expect(fireEvent.keyDown(input, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(input, { key: "Backspace", code: "Backspace" })).toBe(true);
    expect(count()).toBe(1);
  });

  it("should run undo from a field in which nothing is being typed", () => {
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);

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
    runCommand(ECommand.NEW_TEXTDRAW);

    const button = document.body.appendChild(document.createElement("button"));

    button.addEventListener("keydown", event => event.preventDefault());
    fireEvent.keyDown(button, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });

  it("should stop listening when what uses it goes away", () => {
    const { unmount } = renderHook(() => useShortcuts());

    runCommand(ECommand.NEW_TEXTDRAW);
    unmount();
    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);

    const input = document.body.appendChild(document.createElement("input"));

    expect(input.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true }))).toBe(true);
  });

  it("should run a command once however many times it is used", () => {
    renderHook(() => useShortcuts());
    renderHook(() => useShortcuts());
    runCommand(ECommand.NEW_TEXTDRAW);
    runCommand(ECommand.NEW_TEXTDRAW);

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(count()).toBe(1);
  });
});
