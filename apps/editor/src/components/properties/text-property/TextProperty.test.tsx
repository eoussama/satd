import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw, EFont } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import TextProperty from "./TextProperty.tsx";



/**
 * @description
 * The field of the text of what is selected, as the properties panel renders it
 *
 * @returns The rendered field
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <TextProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} />;
}

/**
 * @description
 * Render the field of the text for a selection
 *
 * @param ids - The ids of the TextDraws to select
 * @returns The field
 */
function field(ids: ReadonlyArray<string>): HTMLTextAreaElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);

  return screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" });
}

/**
 * @description
 * Read the text of each TextDraw of the store's document
 *
 * @returns The texts, in the order of the document
 */
function texts(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.text);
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

describe("the text property", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", text: "~r~Wasted" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "b", text: "Busted" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "s", name: "s", text: "hud:radardisc", font: EFont.SPRITE })));
  });

  it("should show the text as a script passes it, tokens included, in a field of several lines", () => {
    const input = field(["a"]);

    expect(input.value).toBe("~r~Wasted");
    expect(input.tagName).toBe("TEXTAREA");
    expect(input.getAttribute("rows")).toBe("3");
  });

  it("should apply what is typed at once, to every selected TextDraw", () => {
    const input = field(["a", "b"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "~g~Passed" } });

    expect(texts()).toEqual(["~g~Passed", "~g~Passed", "hud:radardisc"]);
    expect(input.value).toBe("~g~Passed");
  });

  it("should make one step of everything typed in one stay in the field, and another of the next stay", () => {
    const input = field(["a"]);
    const before = steps();

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "W" } });
    fireEvent.change(input, { target: { value: "Wa" } });
    fireEvent.change(input, { target: { value: "Was" } });

    expect(steps()).toBe(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Edit text");

    act(() => input.blur());
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Wast" } });

    expect(steps()).toBe(before + 2);

    act(() => useDocumentStore.getState().undo());

    expect(texts()[0]).toBe("Was");

    act(() => useDocumentStore.getState().undo());

    expect(texts()[0]).toBe("~r~Wasted");
  });

  it("should type the token of a line break on Enter, where the caret is", () => {
    const input = field(["b"]);

    act(() => input.focus());
    input.setSelectionRange(3, 3);

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(texts()[1]).toBe("Bus~n~ted");
    expect(input.value).toBe("Bus~n~ted");
  });

  it("should put the token in place of what is selected", () => {
    const input = field(["b"]);

    act(() => input.focus());
    input.setSelectionRange(1, 5);
    fireEvent.keyDown(input, { key: "Enter" });

    expect(texts()[1]).toBe("B~n~d");
  });

  it("should turn a line break that is pasted into the token", () => {
    const input = field(["b"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Line one\nLine two\r\nLine three" } });

    expect(texts()[1]).toBe("Line one~n~Line two~n~Line three");
  });

  it("should leave Enter to an input method that is composing what is typed", () => {
    const input = field(["b"]);

    act(() => input.focus());
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(texts()[1]).toBe("Busted");
  });

  it("should count the bytes of the text against what the game takes", () => {
    field(["a"]);

    expect(screen.getByText("9 / 799")).toBeDefined();
    expect(screen.getByLabelText("9 of 799 bytes")).toBeDefined();
  });

  it("should count the text of a sprite against the 63 a texture's name can be", () => {
    field(["s"]);

    expect(screen.getByText("13 / 63")).toBeDefined();
  });

  it("should show the count as an error once the text is longer than the game takes", () => {
    const input = field(["a"]);

    expect(screen.getByText("9 / 799").classList.contains("text-destructive")).toBe(false);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "x".repeat(800) } });

    expect(screen.getByText("800 / 799").classList.contains("text-destructive")).toBe(true);
  });

  it("should be empty and say Mixed for texts that differ, and give one text to all when it is typed in", () => {
    const input = field(["a", "b"]);

    expect(input.value).toBe("");
    expect(input.placeholder).toBe("Mixed");
    expect(screen.getByLabelText("The texts differ").textContent).toBe("Mixed");

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Same" } });

    expect(texts().slice(0, 2)).toEqual(["Same", "Same"]);
    expect(screen.getByText("4 / 799")).toBeDefined();
  });

  it("should say what Enter does", () => {
    field(["a"]);

    expect(screen.getByText("Enter types ~n~, a new line")).toBeDefined();
  });
});
