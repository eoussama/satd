import type { JSX } from "react";

import type { INumberFieldProps } from "../../../core/types/props/number-field.props.type.ts";

import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { turnOverInFirefox } from "../../../test/wheel.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import NumberField from "./NumberField.tsx";



const onSet = vi.fn<(value: number) => void>();
const onStep = vi.fn<(delta: number, burst: string) => void>();
const onScrubStart = vi.fn<() => void>();
const onScrub = vi.fn<(delta: number) => void>();
const onScrubEnd = vi.fn<(keep: boolean) => void>();

/**
 * @description
 * Render a field for the x of a position, which is 320
 *
 * @param change - What differs from that field
 * @returns The field the number is typed in
 */
function field(change: Partial<INumberFieldProps> = {}): HTMLInputElement {
  render(
    <TooltipProvider delay={0}>
      <NumberField
        label="X"
        title="Position X"
        value={320}
        step={1}
        onSet={onSet}
        onStep={onStep}
        onScrubStart={onScrubStart}
        onScrub={onScrub}
        onScrubEnd={onScrubEnd}
        {...change}
      />
    </TooltipProvider>,
  );

  return screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" });
}

/**
 * @description
 * Enter a field and type in it, in place of what it held
 *
 * @param input - The field
 * @param text - What to type
 */
function type(input: HTMLInputElement, text: string): void {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
}

/**
 * @description
 * Press a key in a field at a given time. The test DOM stamps an event with the time it is made at,
 * so the time is put on the event by hand.
 *
 * @param input - The field
 * @param key - The key that is pressed
 * @param extra - What else the press says: the keys held with it, whether it repeats a held key, and when it happened
 * @param extra.shiftKey - Whether Shift is held
 * @param extra.repeat - Whether the press is a repeat of a key that is held down
 * @param extra.timeStamp - When the key was pressed, in milliseconds
 */
function press(input: HTMLInputElement, key: string, extra: { shiftKey?: boolean; repeat?: boolean; timeStamp: number }): void {
  const { timeStamp, ...init } = extra;
  const event = createEvent.keyDown(input, { key, ...init });

  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  fireEvent(input, event);
}

/**
 * @description
 * Turn the wheel over a field. The test DOM leaves out of a wheel event what a browser reads from the keyboard and the clock,
 * so those are put on the event by hand.
 *
 * @param input - The field
 * @param deltaY - How far the wheel is turned, which is below zero away from the user
 * @param extra - What else the turn of the wheel says: the keys held with it, and when it happened
 * @param extra.shiftKey - Whether Shift is held
 * @param extra.altKey - Whether Alt is held
 * @param extra.ctrlKey - Whether Control is held, as a browser says of a pinch
 * @param extra.deltaX - How far the wheel is turned sideways
 * @param extra.deltaMode - The unit it is told in: 0 for pixels, 1 for lines
 * @param extra.timeStamp - When the wheel was turned, in milliseconds
 * @returns False when the turn was kept from scrolling the panel, true otherwise
 */
function wheel(input: HTMLInputElement, deltaY: number, extra: { shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; deltaX?: number; deltaMode?: number; timeStamp?: number } = {}): boolean {
  const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });

  for (const [name, value] of Object.entries({ shiftKey: false, altKey: false, ctrlKey: false, ...extra })) {
    Object.defineProperty(event, name, { value });
  }

  return input.dispatchEvent(event);
}

describe("the number field", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("showing", () => {
    it("should show the number, under the name it is given", () => {
      expect(field().value).toBe("320");
    });

    it("should show a number with its decimals, and no more than it has", () => {
      expect(field({ value: 0.48 }).value).toBe("0.48");
    });

    it("should be empty and say Mixed for numbers that differ", () => {
      const input = field({ value: MIXED });

      expect(input.value).toBe("");
      expect(input.placeholder).toBe("Mixed");
      expect([input.getAttribute("aria-valuetext"), input.getAttribute("aria-valuenow")]).toEqual(["Mixed", null]);
    });

    it("should ask for as much room as the number takes, and more for a longer one, also while it is typed", () => {
      const input = field({ value: 12 });
      const short = Number.parseFloat(input.style.flexBasis.slice("calc(".length));

      type(input, "-135");

      expect(Number.parseFloat(input.style.flexBasis.slice("calc(".length))).toBeCloseTo(short * 2, 6);
    });

    it("should have a number that is cut whole in its tooltip, and none for one that is not", () => {
      const input = field({ value: -135.25 });

      Object.defineProperty(input, "clientWidth", { value: 30 });
      Object.defineProperty(input, "scrollWidth", { value: 50, configurable: true });
      fireEvent.pointerEnter(input);

      expect(input.title).toBe("-135.25");

      Object.defineProperty(input, "scrollWidth", { value: 30 });
      fireEvent.pointerEnter(input);

      expect(input.title).toBe("");
    });

    it("should follow the number", () => {
      const { rerender } = render(<NumberField label="X" title="Position X" value={1} step={1} onSet={onSet} onStep={onStep} onScrubStart={onScrubStart} onScrub={onScrub} onScrubEnd={onScrubEnd} />);

      rerender(<NumberField label="X" title="Position X" value={2} step={1} onSet={onSet} onStep={onStep} onScrubStart={onScrubStart} onScrub={onScrub} onScrubEnd={onScrubEnd} />);

      expect(screen.getByRole<HTMLInputElement>("spinbutton").value).toBe("2");
    });

    it("should say its name and what it is for in the tooltip of its label", async () => {
      field({ hint: "Where the text is anchored." });
      fireEvent.focus(screen.getByText("X"));

      expect(await screen.findByText("Position X: drag to change")).toBeDefined();
      expect(screen.getByText("Where the text is anchored.")).toBeDefined();
    });
  });

  describe("typing", () => {
    it("should select the whole number when it is entered, so that typing replaces it", () => {
      const input = field();

      act(() => input.focus());

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(3);
    });

    it("should select the whole number with a double click too, wherever a browser has a word of it end", () => {
      const input = field();

      act(() => input.focus());
      input.setSelectionRange(1, 2);
      fireEvent.doubleClick(input);

      expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);
    });

    it("should set what was typed on Enter, and keep the field", () => {
      const input = field();

      type(input, "101.25");

      expect(onSet).not.toHaveBeenCalled();
      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
      expect(onSet).toHaveBeenCalledExactlyOnceWith(101.25);
      expect(document.activeElement).toBe(input);
    });

    it("should have the whole number selected again once it was set, also where a limit took the place of what was typed, and once it was stepped", async () => {
      const Owner = (): JSX.Element => {
        const [value, setValue] = useState(320);

        return (
          <TooltipProvider>
            <NumberField label="X" title="Position X" value={value} step={1} max={640} onSet={setValue} onStep={delta => setValue(last => last + delta)} onScrubStart={onScrubStart} onScrub={onScrub} onScrubEnd={onScrubEnd} />
          </TooltipProvider>
        );
      };

      render(<Owner />);

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" });
      const read = async (): Promise<unknown> => {
        await act(async () => Promise.resolve());

        return [input.value, input.selectionStart, input.selectionEnd];
      };

      type(input, "9000");
      input.setSelectionRange(4, 4);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(await read()).toEqual(["640", 0, 3]);

      input.setSelectionRange(3, 3);
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(await read()).toEqual(["639", 0, 3]);

      input.setSelectionRange(3, 3);
      fireEvent.wheel(input, { deltaY: 100 });
      expect(await read()).toEqual(["638", 0, 3]);
    });

    it("should set what was typed when the field is left", () => {
      const input = field();

      type(input, "-12");
      act(() => input.blur());

      expect(onSet).toHaveBeenCalledExactlyOnceWith(-12);
    });

    it("should set nothing when the field is entered and left with nothing typed", () => {
      const input = field();

      act(() => input.focus());
      act(() => input.blur());
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).not.toHaveBeenCalled();
    });

    it("should give up on what was typed on Escape, and leave the field", () => {
      const input = field();

      type(input, "999");

      expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
      expect(onSet).not.toHaveBeenCalled();
      expect(input.value).toBe("320");
      expect(document.activeElement).not.toBe(input);
    });

    it("should keep an Escape that gives up on something typed to itself, and let one through when nothing was typed", () => {
      const input = field();
      const heard = vi.fn();

      document.addEventListener("keydown", heard);
      type(input, "999");
      fireEvent.keyDown(input, { key: "Escape" });

      expect(heard).not.toHaveBeenCalled();

      fireEvent.keyDown(input, { key: "Escape" });
      document.removeEventListener("keydown", heard);

      expect(heard).toHaveBeenCalledOnce();
    });

    it("should change nothing for what is not a number, say so on Enter, and show the number again once the field is left", () => {
      const input = field();

      type(input, "wide");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).not.toHaveBeenCalled();
      expect(input.value).toBe("wide");
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")).toBe(screen.getByRole("alert"));

      fireEvent.change(input, { target: { value: "wid" } });

      expect(screen.queryByRole("alert")).toBeNull();

      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
      expect(input.value).toBe("320");
    });

    it("should tell a screen reader its number and its limits", () => {
      const input = field({ min: 0, max: 640 });

      expect(["aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-valuetext"].map(name => input.getAttribute(name))).toEqual(["320", "0", "640", null]);
    });

    it("should tell a screen reader the number it shows, and not the longer one a float of the game holds", () => {
      const input = field({ value: Math.fround(0.48) });

      expect(input.value).toBe("0.48");
      expect(input.getAttribute("aria-valuenow")).toBe("0.48");
    });

    it("should stop a number beyond the limits at them, and round where only whole numbers are kept", () => {
      const input = field({ value: 2, min: -128, max: 127, integer: true });

      type(input, "300");
      fireEvent.keyDown(input, { key: "Enter" });
      type(input, "1.6");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet.mock.calls).toEqual([[127], [2]]);
    });

    it("should set one number for all of several that differ", () => {
      const input = field({ value: MIXED });

      type(input, "50");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).toHaveBeenCalledExactlyOnceWith(50);
    });

    it("should give up on what was typed when the number changes under it, as it does when something else is selected", () => {
      const props = { label: "X", title: "Position X", step: 1, onSet, onStep, onScrubStart, onScrub, onScrubEnd };
      const { rerender } = render(<NumberField {...props} value={10} />);
      const input = screen.getByRole<HTMLInputElement>("spinbutton");

      type(input, "999");
      rerender(<NumberField {...props} value={20} />);

      expect(input.value).toBe("20");

      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
    });

    it("should say that nothing is typed in it until something is, and again once that is set", () => {
      const input = field();

      expect(input.dataset.settled).toBe("");

      type(input, "100");

      expect(input.dataset.settled).toBeUndefined();

      fireEvent.keyDown(input, { key: "Enter" });

      expect(input.dataset.settled).toBe("");
    });

    it("should take the typing as undone once the browser's own undo brings back the number it shows", () => {
      const input = field();

      type(input, "100");
      fireEvent.input(input, { target: { value: "320" }, inputType: "historyUndo" });

      expect(input.dataset.settled).toBe("");

      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
    });

    it("should still take the number it shows as typed when it is typed again", () => {
      const input = field();

      type(input, "32");
      type(input, "320");

      expect(input.dataset.settled).toBeUndefined();
    });

    it("should leave Enter to an input method that is composing what is typed", () => {
      const input = field();

      type(input, "5");
      fireEvent.keyDown(input, { key: "Enter", isComposing: true });
      fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });

      expect(onSet).not.toHaveBeenCalled();
    });
  });

  describe("the arrow keys", () => {
    it("should add a step with the arrow up, and take one away with the arrow down", () => {
      const input = field();

      expect(fireEvent.keyDown(input, { key: "ArrowUp" })).toBe(false);
      expect(fireEvent.keyDown(input, { key: "ArrowDown" })).toBe(false);
      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([1, -1]);
    });

    it("should take ten steps with Shift, and a tenth of one with Alt", () => {
      const input = field();

      fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });
      fireEvent.keyDown(input, { key: "ArrowDown", altKey: true });

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([10, -0.1]);
    });

    it("should step by the step of the field, without the noise floats leave", () => {
      const input = field({ value: 0.48, step: 0.01 });

      fireEvent.keyDown(input, { key: "ArrowUp" });
      fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });
      fireEvent.keyDown(input, { key: "ArrowUp", altKey: true });

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([0.01, 0.1, 0.001]);
    });

    it("should take no step finer than one for a number that only holds whole values", () => {
      const input = field({ integer: true });

      fireEvent.keyDown(input, { key: "ArrowUp", altKey: true });

      expect(onStep.mock.calls[0]?.[0]).toBe(1);
    });

    it("should tell the repeats of a held key as one burst, however long the key is held", () => {
      const input = field();

      press(input, "ArrowUp", { timeStamp: 1000 });
      press(input, "ArrowUp", { repeat: true, timeStamp: 1900 });
      press(input, "ArrowUp", { repeat: true, timeStamp: 2800 });

      const [first, second, third] = onStep.mock.calls.map(([, burst]) => burst);

      expect(second).toBe(first);
      expect(third).toBe(first);
    });

    it("should tell the presses that follow one another within a moment as one burst, and a press after a rest as another", () => {
      const input = field();

      press(input, "ArrowUp", { timeStamp: 1000 });
      press(input, "ArrowUp", { timeStamp: 1300 });
      press(input, "ArrowDown", { shiftKey: true, timeStamp: 1700 });
      press(input, "ArrowUp", { timeStamp: 2400 });

      const [first, second, third, fourth] = onStep.mock.calls.map(([, burst]) => burst);

      expect(second).toBe(first);
      expect(third).toBe(first);
      expect(fourth).not.toBe(first);
    });

    it("should tell a notch of the wheel right after a press as part of the same burst", () => {
      const input = field();

      act(() => input.focus());
      press(input, "ArrowUp", { timeStamp: 1000 });
      wheel(input, -100, { timeStamp: 1200 });

      expect(onStep.mock.calls[1]?.[1]).toBe(onStep.mock.calls[0]?.[1]);
    });

    it("should never call two bursts the same, whichever fields they come from", () => {
      const first = field();

      fireEvent.keyDown(first, { key: "ArrowUp" });

      const second = field({ title: "Position Y" });

      fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Position Y" }), { key: "ArrowUp" });

      expect(second).toBe(first);
      expect(onStep.mock.calls[1]?.[1]).not.toBe(onStep.mock.calls[0]?.[1]);
    });

    it("should set what was typed before it steps", () => {
      const input = field();

      type(input, "100");
      fireEvent.keyDown(input, { key: "ArrowUp" });

      expect(onSet).toHaveBeenCalledExactlyOnceWith(100);
      expect(onSet.mock.invocationCallOrder[0]).toBeLessThan(onStep.mock.invocationCallOrder[0] ?? 0);
    });

    it("should leave the other keys alone", () => {
      const input = field();

      expect(fireEvent.keyDown(input, { key: "ArrowLeft" })).toBe(true);
      expect(fireEvent.keyDown(input, { key: "a" })).toBe(true);
      expect(onStep).not.toHaveBeenCalled();
    });
  });

  describe("the wheel", () => {
    it("should step the number while the field has the focus, and keep the panel from scrolling", () => {
      const input = field();

      act(() => input.focus());

      expect(wheel(input, -100)).toBe(false);
      expect(wheel(input, 100)).toBe(false);
      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([1, -1]);
    });

    it("should be left alone while the field does not have the focus", () => {
      const input = field();

      expect(wheel(input, -100)).toBe(true);
      expect(onStep).not.toHaveBeenCalled();
    });

    it("should take ten steps with Shift, and a tenth of one with Alt", () => {
      const input = field();

      act(() => input.focus());
      wheel(input, -100, { shiftKey: true });
      wheel(input, -100, { altKey: true });

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([10, 0.1]);
    });

    it("should tell the notches of one turn as one burst, and a turn after a rest as another", () => {
      const input = field();

      act(() => input.focus());
      wheel(input, -100, { timeStamp: 1000 });
      wheel(input, -100, { timeStamp: 1100 });
      wheel(input, -100, { timeStamp: 1300 });
      wheel(input, -100, { timeStamp: 2000 });

      const [first, second, third, fourth] = onStep.mock.calls.map(([, burst]) => burst);

      expect(second).toBe(first);
      expect(third).toBe(first);
      expect(fourth).not.toBe(first);
    });

    it("should follow how far the wheel turned, however many turns a trackpad tells it in", () => {
      const input = field();

      act(() => input.focus());

      for (let index = 0; index < 70; index++) {
        expect(wheel(input, -5, { timeStamp: 1000 + index * 16 })).toBe(false);
      }

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([1, 1, 1]);

      // What is left of a turn is forgotten once the wheel rests.
      wheel(input, -60, { timeStamp: 9000 });
      expect(onStep).toHaveBeenCalledTimes(3);

      wheel(input, -60, { timeStamp: 9100 });
      expect(onStep).toHaveBeenCalledTimes(4);
    });

    it("should step once for a notch, whatever a browser tells it in", () => {
      const input = field();

      act(() => input.focus());
      wheel(input, 3, { deltaMode: 1, timeStamp: 1000 });
      wheel(input, 120, { timeStamp: 3000 });
      wheel(input, 400, { timeStamp: 5000 });

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([-1, -1, -1]);
    });

    it("should step for a notch in Firefox, however few lines the system gives one", () => {
      const input = field();

      act(() => input.focus());
      turnOverInFirefox(input, 3);

      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([-1]);
    });

    it("should take a wheel that Shift turns sideways for what it is", () => {
      const input = field();

      act(() => input.focus());

      expect(wheel(input, 0, { deltaX: -100, shiftKey: true })).toBe(false);
      expect(onStep.mock.calls.map(([delta]) => delta)).toEqual([10]);
    });

    it("should leave the number alone for a pinch", () => {
      const input = field();

      act(() => input.focus());
      wheel(input, -100, { ctrlKey: true });

      expect(onStep).not.toHaveBeenCalled();
    });

    it("should do nothing for a turn sideways", () => {
      const input = field();

      act(() => input.focus());

      expect(wheel(input, 0)).toBe(true);
      expect(onStep).not.toHaveBeenCalled();
    });
  });

  describe("scrubbing the label", () => {
    it("should add a step for each pixel the label is dragged sideways, as one gesture", () => {
      field();

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 125 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 90 });
      fireEvent.pointerUp(label, { pointerId: 1, clientX: 90 });

      expect(onScrubStart).toHaveBeenCalledOnce();
      expect(onScrub.mock.calls).toEqual([[10], [25], [-10]]);
      expect(onScrubEnd).toHaveBeenCalledExactlyOnceWith(true);
    });

    it("should scrub by the step of the field, ten times as fast with Shift and a tenth as fast with Alt", () => {
      field({ value: 0.48, step: 0.01 });

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 107 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 107, shiftKey: true });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 107, altKey: true });

      expect(onScrub.mock.calls).toEqual([[0.07], [0.7], [0.007]]);
    });

    it("should not tell of a move that adds nothing more", () => {
      field();

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110, clientY: 0 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110, clientY: 40 });

      expect(onScrub).toHaveBeenCalledOnce();
    });

    it("should enter the field after a click on the label that scrubbed nothing", () => {
      const input = field();
      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 101 });
      fireEvent.pointerUp(label, { pointerId: 1, clientX: 101 });

      expect(onScrubStart).not.toHaveBeenCalled();
      expect(onScrubEnd).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(input);
    });

    it("should give the scrub up on Escape, and keep the key from the shortcuts", () => {
      field();

      const label = screen.getByText("X");
      const heard = vi.fn();

      window.addEventListener("keydown", heard);
      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });

      expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(false);
      expect(onScrubEnd).toHaveBeenCalledExactlyOnceWith(false);
      expect(heard).not.toHaveBeenCalled();

      fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });
      fireEvent.pointerUp(label, { pointerId: 1, clientX: 130 });
      window.removeEventListener("keydown", heard);

      expect(onScrub).toHaveBeenCalledOnce();
      expect(onScrubEnd).toHaveBeenCalledOnce();
    });

    it("should give the scrub up when the pointer is taken away", () => {
      field();

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });
      fireEvent.pointerCancel(label, { pointerId: 1 });

      expect(onScrubEnd).toHaveBeenCalledExactlyOnceWith(false);
    });

    it("should not scrub with another button than the main one", () => {
      field();

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 2, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });

      expect(onScrubStart).not.toHaveBeenCalled();
    });

    it("should not scrub with Control held on a Mac, which opens a menu and never tells that the button was let go of", () => {
      vi.stubGlobal("navigator", { platform: "MacIntel" });
      field();

      const label = screen.getByText("X");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100, ctrlKey: true });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });

      expect(onScrubStart).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it("should set what was typed before it scrubs", () => {
      const input = field();
      const label = screen.getByText("X");

      type(input, "100");
      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });

      expect(onSet).toHaveBeenCalledExactlyOnceWith(100);
      expect(onSet.mock.invocationCallOrder[0]).toBeLessThan(onScrubStart.mock.invocationCallOrder[0] ?? 0);
    });
  });
});
