import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { takeTyped } from "../../../core/command-menu/field.helper.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import LayerName from "./LayerName.tsx";



const onClose = vi.fn<(left: boolean) => void>();

/**
 * @description
 * Render the field the TextDraw Frame is renamed in
 *
 * @returns The field
 */
function field(): HTMLInputElement {
  render(<LayerName unit={toTextDrawUnit("a")} name="Frame" onClose={onClose} />);

  return screen.getByRole<HTMLInputElement>("textbox", { name: "TextDraw name" });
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

describe("the layer name", () => {
  beforeEach(() => {
    onClose.mockClear();
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "Frame" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "Needle" })));
  });

  it("should open on the name of the TextDraw, focused, with all of it selected", () => {
    const input = field();

    expect(input.value).toBe("Frame");
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(5);
  });

  it("should rename the TextDraw on Enter, as one step, and close", () => {
    const input = field();

    fireEvent.change(input, { target: { value: "Dial" } });

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(names()).toEqual(["Dial", "Needle"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename");
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])("should rename on Enter with %o held too, and let the editor hear it, which is a shortcut then", (held) => {
    const input = field();
    const heard: Array<string> = [];
    const hear = (event: KeyboardEvent): number => heard.push(event.key);

    window.addEventListener("keydown", hear);

    fireEvent.change(input, { target: { value: "Dial" } });
    fireEvent.keyDown(input, { key: "a" });

    expect(fireEvent.keyDown(input, { key: "Enter", ...held })).toBe(true);

    window.removeEventListener("keydown", hear);

    expect(heard).toEqual(["Enter"]);
    expect(names()).toEqual(["Dial", "Needle"]);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should rename the TextDraw when the field is left, and say that it was left", () => {
    const input = field();

    fireEvent.change(input, { target: { value: " Dial " } });
    act(() => input.blur());

    expect(names()).toEqual(["Dial", "Needle"]);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("should give up on Escape, and change nothing", () => {
    const input = field();
    const { history } = useDocumentStore.getState();

    fireEvent.change(input, { target: { value: "Dial" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(useDocumentStore.getState().history).toBe(history);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should add no step when the name is left as it was", () => {
    const input = field();
    const { history } = useDocumentStore.getState();

    fireEvent.keyDown(input, { key: "Enter" });

    expect(useDocumentStore.getState().history).toBe(history);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("should say that the name of another TextDraw is taken as it is typed, and why", () => {
    const input = field();

    fireEvent.change(input, { target: { value: "Needle" } });

    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("Another TextDraw is named Needle.");
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);

    fireEvent.change(input, { target: { value: "Needle2" } });

    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should say that an empty name is no name", () => {
    const input = field();

    fireEvent.change(input, { target: { value: " " } });

    expect(screen.getByRole("alert").textContent).toBe("A TextDraw needs a name.");
  });

  it("should stay open on Enter while the name cannot be taken", () => {
    const input = field();

    fireEvent.change(input, { target: { value: "Needle" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onClose).not.toHaveBeenCalled();
    expect(names()).toEqual(["Frame", "Needle"]);
  });

  it("should give up when it is left with a name that cannot be taken", () => {
    const input = field();
    const { history } = useDocumentStore.getState();

    fireEvent.change(input, { target: { value: "Needle" } });
    act(() => input.blur());

    expect(useDocumentStore.getState().history).toBe(history);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("should give a group any name that says something, and leave it the one it has for one that does not", () => {
    editNest("b", { Card: ["a"] });
    render(<LayerName unit={toGroupUnit("Card")} name="Card" onClose={onClose} />);

    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Group name" });

    fireEvent.change(input, { target: { value: "Price & buttons" } });

    expect(input.getAttribute("aria-invalid")).not.toBe("true");

    fireEvent.keyDown(input, { key: "Enter" });

    expect(toNest()).toEqual(["b", { "Price & buttons": ["a"] }]);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should keep its keys from what it is in", () => {
    const onKeyDown = vi.fn();

    render(<div onKeyDown={onKeyDown}><LayerName unit={toTextDrawUnit("a")} name="Frame" onClose={onClose} /></div>);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Delete" });

    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("should end as with Enter where it still has the focus and is only asked for what was typed, as before the project is saved", () => {
    const input = field();

    fireEvent.change(input, { target: { value: "Dial" } });
    act(() => takeTyped());

    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ name }) => name)).toContain("Dial");
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should let the editor hear what can be a shortcut, as the browser would save the page otherwise", () => {
    const heard = vi.fn((event: KeyboardEvent) => event.key);

    window.addEventListener("keydown", heard);
    render(<LayerName unit={toTextDrawUnit("a")} name="Frame" onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "s", metaKey: true });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "k", ctrlKey: true });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "F5" });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "s" });
    window.removeEventListener("keydown", heard);

    expect(heard.mock.results.map(({ value }) => value as string)).toEqual(["s", "k", "F5"]);
  });

  it("should leave Enter to an input method that is composing what is typed", () => {
    const input = field();

    fireEvent.change(input, { target: { value: "Dial" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });

    expect(onClose).not.toHaveBeenCalled();
  });
});
