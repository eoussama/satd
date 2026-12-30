import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import NameProperty from "./NameProperty.tsx";



/**
 * @description
 * The field of the name of what is selected, as the properties panel renders it
 *
 * @returns The rendered field
 */
function Selected(): JSX.Element {
  const textdraw = useDocumentStore(state => state.history.present.state.textdraws.find(({ id }) => state.selection.includes(id)));

  return <>{textdraw !== undefined && <NameProperty unit={toTextDrawUnit(textdraw.id)} name={textdraw.name} />}</>;
}

/**
 * @description
 * Render the field of the name for a selection
 *
 * @param ids - The ids of the TextDraws to select
 * @returns The field
 */
function field(ids: ReadonlyArray<string>): HTMLInputElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);

  return screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
}

/**
 * @description
 * Read the names of the TextDraws of the store's document
 *
 * @returns The names, in the order of the document
 */
function names(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.name);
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

describe("the name property", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "Frame" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "Needle" })));
  });

  describe("of a group", () => {
    beforeEach(() => {
      editNest({ Card: ["a"] });
      render(<NameProperty unit={toGroupUnit("Card")} name="Card" />);
    });

    it("should take any name, as one step, and be let go of when it holds nothing", () => {
      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });

      type(input, "Price & buttons");

      expect(input.getAttribute("aria-invalid")).not.toBe("true");

      fireEvent.keyDown(input, { key: "Enter" });

      expect(toNest()).toEqual([{ "Price & buttons": ["a"] }]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
    });
  });

  it("should show the name of the selected TextDraw", () => {
    expect(field(["b"]).value).toBe("Needle");
  });

  it("should rename the TextDraw on Enter, as one step, and give the keys back to the canvas", () => {
    const canvas = document.body.appendChild(Object.assign(document.createElement("div"), { tabIndex: 0 }));
    const input = field(["a"]);

    canvas.setAttribute("data-slot", "canvas");

    type(input, " Dial ");

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(names()).toEqual(["Dial", "Needle"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename");
    expect(input.value).toBe("Dial");
    expect(document.activeElement).toBe(canvas);

    canvas.remove();
  });

  it("should rename the TextDraw when the field is left", () => {
    const input = field(["a"]);

    type(input, "Dial");
    act(() => input.blur());

    expect(names()).toEqual(["Dial", "Needle"]);
  });

  it("should give up on Escape, and leave the field", () => {
    const input = field(["a"]);
    const { history } = useDocumentStore.getState();

    type(input, "Dial");

    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(input.value).toBe("Frame");
    expect(document.activeElement).not.toBe(input);
  });

  it("should say that the name of another TextDraw is taken as it is typed, and why", () => {
    const input = field(["a"]);

    type(input, "Needle");

    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("Another TextDraw is named Needle.");

    fireEvent.change(input, { target: { value: "Needle2" } });

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should keep the field as it is on Enter while the name cannot be taken, and give up when it is left", () => {
    const input = field(["a"]);
    const { history } = useDocumentStore.getState();

    type(input, "Needle");
    fireEvent.keyDown(input, { key: "Enter" });

    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Needle");
    expect(useDocumentStore.getState().history).toBe(history);

    act(() => input.blur());

    expect(input.value).toBe("Frame");
    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should add no step when the name is left as it was", () => {
    const input = field(["a"]);
    const { history } = useDocumentStore.getState();

    act(() => input.focus());
    fireEvent.keyDown(input, { key: "Enter" });
    act(() => input.blur());

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should say that nothing is typed in it until something is, and again once the name is given", () => {
    const input = field(["a"]);

    expect(input.dataset.settled).toBe("");

    type(input, "Dial");

    expect(input.dataset.settled).toBeUndefined();

    fireEvent.keyDown(input, { key: "Enter" });

    expect(input.dataset.settled).toBe("");
  });

  it("should take the typing as undone once the browser's own undo brings the name back", () => {
    const input = field(["a"]);
    const name = input.value;

    type(input, "Dial");
    fireEvent.input(input, { target: { value: name }, inputType: "historyUndo" });

    expect(input.dataset.settled).toBe("");
  });

  it("should follow the name when it changes elsewhere", () => {
    field(["a"]);

    act(() => useDocumentStore.getState().undo());
    act(() => useDocumentStore.getState().redo());
    act(() => useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, name: "Dial" } : textdraw) })));

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Dial");
  });

  it("should give up on what was typed for one TextDraw when another is selected", () => {
    const input = field(["a"]);

    type(input, "Dial");
    act(() => useDocumentStore.getState().select(["b"]));

    expect(input.value).toBe("Needle");

    act(() => input.blur());

    expect(names()).toEqual(["Frame", "Needle"]);
  });

  it("should have a name that is too long for it whole in its tooltip", () => {
    expect(field(["a"]).title).toBe(names()[0]);
  });
});
