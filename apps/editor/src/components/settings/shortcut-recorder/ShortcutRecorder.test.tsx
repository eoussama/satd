import type { IShortcut } from "@satd/keymap";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../../state/announce.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ShortcutRecorder from "./ShortcutRecorder.tsx";



/**
 * @description
 * Render a recorder that shows a shortcut, or the plus of the one that adds
 *
 * @param label - The shortcut it shows, or null for the one that adds
 * @returns What is called with the shortcut recorded
 */
function mount(label: string | null = "Ctrl+Z"): ReturnType<typeof vi.fn<(shortcut: IShortcut) => void>> {
  const onRecord = vi.fn<(shortcut: IShortcut) => void>();

  render(
    <TooltipProvider>
      <ShortcutRecorder label={label} name="Change Ctrl+Z, a shortcut of Undo" onRecord={onRecord} />
    </TooltipProvider>,
  );

  return onRecord;
}

/**
 * @description
 * Find the button of the recorder
 *
 * @returns The button
 */
function button(): HTMLElement {
  return screen.getByRole("button", { name: "Change Ctrl+Z, a shortcut of Undo" });
}

describe("the shortcut recorder", () => {
  it("should show the shortcut it is given, under the name it is given", () => {
    mount();

    expect(button().textContent).toBe("Ctrl+Z");
    expect(button().hasAttribute("data-recording")).toBe(false);
  });

  it("should show a plus where a shortcut is added", () => {
    mount(null);

    expect(button().textContent).toBe("");
    expect(button().querySelector("svg")).not.toBeNull();
  });

  it("should ask for a shortcut once it is clicked", () => {
    mount();
    fireEvent.click(button());

    expect(button().textContent).toBe("Press a shortcut");
    expect(button().hasAttribute("data-recording")).toBe(true);
  });

  it("should tell the shortcut that is pressed, and show its shortcut again", () => {
    const onRecord = mount();

    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: "u", code: "KeyU", ctrlKey: true });

    expect(onRecord).toHaveBeenCalledExactlyOnceWith({ mod: true, alt: false, shift: false, key: "u" });
    expect(button().textContent).toBe("Ctrl+Z");
  });

  it("should tell a screen reader what it asks for and what was recorded, and nothing when it is given up", () => {
    const said = (): Array<string> => useAnnounceStore.getState().said.map(({ message }) => message);

    mount();
    fireEvent.click(button());
    expect(said()).toEqual(["Press a shortcut. Escape gives up."]);

    fireEvent.keyDown(button(), { key: "u", code: "KeyU", ctrlKey: true });
    expect(said().at(-1)).toBe("Ctrl+U recorded");

    fireEvent.click(button());
    fireEvent.click(button());
    expect(said()).toHaveLength(3);
  });

  it("should go on waiting while only a modifier is held", () => {
    const onRecord = mount();

    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: "Control", code: "ControlLeft", ctrlKey: true });

    expect(onRecord).not.toHaveBeenCalled();
    expect(button().hasAttribute("data-recording")).toBe(true);
  });

  it("should give the recording up on Escape, and tell nothing", () => {
    const onRecord = mount();

    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: "Escape", code: "Escape" });

    expect(onRecord).not.toHaveBeenCalled();
    expect(button().textContent).toBe("Ctrl+Z");
  });

  it("should give the recording up when it is clicked again, and when it is left", () => {
    const onRecord = mount();

    fireEvent.click(button());
    fireEvent.click(button());

    expect(button().hasAttribute("data-recording")).toBe(false);

    fireEvent.click(button());
    fireEvent.blur(button());

    expect(button().hasAttribute("data-recording")).toBe(false);
    expect(onRecord).not.toHaveBeenCalled();
  });

  it("should keep the keys it records to itself, and leave Tab to the browser", () => {
    mount();
    fireEvent.click(button());

    const onWindow = vi.fn();

    window.addEventListener("keydown", onWindow);

    expect(fireEvent.keyDown(button(), { key: "Tab", code: "Tab" })).toBe(true);
    expect(onWindow).toHaveBeenCalledOnce();
    expect(fireEvent.keyDown(button(), { key: "s", code: "KeyS", ctrlKey: true })).toBe(false);
    expect(onWindow).toHaveBeenCalledOnce();

    window.removeEventListener("keydown", onWindow);
  });

  it("should leave every key alone while it records nothing", () => {
    const onRecord = mount();

    expect(fireEvent.keyDown(button(), { key: "u", code: "KeyU", ctrlKey: true })).toBe(true);
    expect(onRecord).not.toHaveBeenCalled();
  });

  it("should keep the key that ended a recording from clicking the button as it comes up", () => {
    mount();
    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: " ", code: "Space" });

    expect(fireEvent.keyUp(button(), { key: " ", code: "Space" })).toBe(false);
    expect(fireEvent.keyUp(button(), { key: " ", code: "Space" })).toBe(true);
  });
});
