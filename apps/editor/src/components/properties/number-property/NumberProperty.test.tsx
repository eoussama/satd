import type { ITextDraw } from "@satd/model";
import type { JSX } from "react";

import type { INumberField } from "../../../core/types/property.type.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import NumberProperty from "./NumberProperty.tsx";



/**
 * @description
 * The field of a number of what is selected, as the properties panel renders it
 *
 * @param props - The props of the field
 * @param props.field - The number the field is for
 * @returns The rendered field
 */
function Selected(props: { field: INumberField }): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <NumberProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} field={props.field} />;
}

/**
 * @description
 * Render the field of a number for a selection
 *
 * @param field - The number the field is for
 * @param ids - The ids of the TextDraws to select
 * @returns The field the number is typed in
 */
function field(field: INumberField, ids: ReadonlyArray<string>): HTMLInputElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected field={field} />);

  return screen.getByRole<HTMLInputElement>("spinbutton", { name: field.title });
}

/**
 * @description
 * Press a key in a field at a given time. The test DOM stamps an event with the time it is made at,
 * so the time is put on the event by hand.
 *
 * @param input - The field
 * @param key - The key that is pressed
 * @param timeStamp - When the key was pressed, in milliseconds
 * @param repeat - Whether the press is a repeat of a key that is held down
 */
function press(input: HTMLInputElement, key: string, timeStamp: number, repeat: boolean = false): void {
  const event = createEvent.keyDown(input, { key, repeat });

  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  fireEvent(input, event);
}

/**
 * @description
 * Read the TextDraws of the store's document
 *
 * @returns The TextDraws
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * Count the steps the history can undo
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("the number property", () => {
  beforeEach(() => {
    for (const [id, x] of [["a", 10], ["b", 10], ["c", 50]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, position: { x, y: 0 }, shadow: 2 })));
    }
  });

  it("should show the number of the selected TextDraw, under the name of its field", () => {
    expect(field(NUMBER_FIELDS.positionX, ["c"]).value).toBe("50");
  });

  it("should show the number several TextDraws share, and Mixed when they differ", () => {
    const shared = field(NUMBER_FIELDS.positionX, ["a", "b"]);

    expect(shared.value).toBe("10");

    act(() => useDocumentStore.getState().select(["a", "c"]));

    expect(shared.value).toBe("");
    expect(shared.placeholder).toBe("Mixed");
  });

  it("should set a typed number on every selected TextDraw, as one step named after the change", () => {
    const input = field(NUMBER_FIELDS.positionX, ["a", "c"]);
    const before = steps();

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "120" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([120, 10, 120]);
    expect(steps()).toBe(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
    expect(input.value).toBe("120");

    act(() => useDocumentStore.getState().undo());

    expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([10, 10, 50]);
  });

  it("should add no step when the number that is typed is the one it has", () => {
    const input = field(NUMBER_FIELDS.positionX, ["a"]);
    const before = steps();

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "10" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(steps()).toBe(before);
  });

  it("should add a step of the arrow keys to the number each TextDraw has, so that numbers that differ stay apart", () => {
    const input = field(NUMBER_FIELDS.positionX, ["a", "c"]);

    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });

    expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([21, 10, 61]);
  });

  it("should make a run of presses of the arrow keys one step, the repeats of a held key with it, and a press after a rest another", () => {
    const input = field(NUMBER_FIELDS.positionX, ["a"]);
    const before = steps();

    press(input, "ArrowUp", 1000);
    press(input, "ArrowUp", 1300, true);
    press(input, "ArrowUp", 1600);

    expect(steps()).toBe(before + 1);
    expect(textdraws()[0]?.position.x).toBe(13);

    press(input, "ArrowDown", 3000);

    expect(steps()).toBe(before + 2);

    act(() => useDocumentStore.getState().undo());

    expect(textdraws()[0]?.position.x).toBe(13);

    act(() => useDocumentStore.getState().undo());

    expect(textdraws()[0]?.position.x).toBe(10);
  });

  it("should stop a step at the limits of the number", () => {
    const input = field(NUMBER_FIELDS.shadow, ["a"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "126" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });

    expect(textdraws()[0]?.shadow).toBe(127);
  });

  it("should scrub every selected TextDraw from what it was, as one gesture that one undo takes back", () => {
    field(NUMBER_FIELDS.positionX, ["a", "c"]);

    const label = screen.getByText("X");
    const before = steps();

    fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });

    expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([40, 10, 80]);

    fireEvent.pointerUp(label, { pointerId: 1, clientX: 130 });

    expect(steps()).toBe(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");

    act(() => useDocumentStore.getState().undo());

    expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([10, 10, 50]);
  });

  it("should take back a scrub that Escape gives up, and add no step", () => {
    field(NUMBER_FIELDS.positionX, ["a"]);

    const label = screen.getByText("X");
    const before = steps();

    fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });
    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(textdraws()[0]?.position.x).toBe(10);
    expect(steps()).toBe(before);
  });

  it("should step a letter size by a hundredth, without the noise floats leave", () => {
    const input = field(NUMBER_FIELDS.letterX, ["a"]);

    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp" });

    expect(textdraws()[0]?.letterSize.x).toBe(0.5);
    expect(input.value).toBe("0.5");
  });

  it("should go along with a drag on the canvas without rendering, and show the number again when the drag is given up", () => {
    const { hold } = useToolStore.getState();
    const { beginGesture, updateGesture, cancelGesture, commitGesture, select } = useDocumentStore.getState();

    /**
     * @description
     * Move what is selected as a drag does, by as much from where it was when the drag began
     *
     * @param distance - How far, in canvas units
     */
    const move = (distance: number): void => {
      updateGesture(document => ({
        ...document,
        textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { ...textdraw.position, x: textdraw.position.x + distance } })),
      }));
    };

    let renders = 0;

    act(() => select(["a"]));
    render(<Profiler id="field" onRender={() => renders++}><NumberProperty textdraws={[textdraws()[0]!]} field={NUMBER_FIELDS.positionX} /></Profiler>);

    const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" });
    const before = renders;

    hold(useDocumentStore.getState());
    beginGesture("Move");
    move(5);

    expect(input.value).toBe("15");

    move(7);

    expect(input.value).toBe("17");
    expect(renders).toBe(before);

    cancelGesture();
    hold(null);

    expect(input.value).toBe("10");

    hold(useDocumentStore.getState());
    beginGesture("Move");
    move(1);
    commitGesture();
    hold(null);

    expect(input.value).toBe("11");
  });
});
