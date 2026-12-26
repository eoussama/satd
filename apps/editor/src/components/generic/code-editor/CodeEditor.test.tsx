import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { undo } from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import { ESeverity } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CODE_PART } from "../../../core/consts/part.const.ts";
import { findCode, loadParts, readCode, typeCode } from "../../../test/code.ts";
import CodeEditor from "./CodeEditor.tsx";



/**
 * @description
 * What the field is given unless a test says otherwise
 */
const PROPS: ICodeEditorProps = { label: "Pawn code", placeholder: "Paste it here", source: "", caret: 0, marks: [], range: null, onChange: () => {} };

/**
 * @description
 * Show the field, and wait for what it is made with
 *
 * @param props - What to give it other than usual
 * @returns A function that gives it something else
 */
async function show(props: Partial<ICodeEditorProps>): Promise<(next: Partial<ICodeEditorProps>) => void> {
  const { rerender } = render(<CodeEditor {...PROPS} {...props} />);

  await loadParts();

  return next => rerender(<CodeEditor {...PROPS} {...props} {...next} />);
}

describe("the field code is typed in", () => {
  it("should hold the code in colors, and take the focus", async () => {
    await show({ source: "new Text:a; // one\n" });

    const field = screen.getByRole("textbox", { name: "Pawn code" });

    expect(readCode("Pawn code")).toBe("new Text:a; // one\n");
    expect("firstFocus" in field.dataset).toBe(true);
    expect(document.activeElement).toBe(field);
    expect(field.querySelector(".text-code-keyword")?.textContent).toBe("new");
    expect(field.querySelector(".text-code-comment")?.textContent).toBe("// one");
  });

  it("should go on with what was typed while what it is made with was on its way, and with the caret where it was", async () => {
    const onChange = vi.fn();

    vi.spyOn(CODE_PART, "get").mockReturnValueOnce(null);

    const { rerender } = render(<CodeEditor {...PROPS} onChange={onChange} />);
    const draft = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pawn code" });

    expect(draft.dataset.slot).toBe("code-draft");
    expect(draft.placeholder).toBe("Paste it here");

    fireEvent.change(draft, { target: { value: "new Text:a;\n" } });

    const [source, caret] = onChange.mock.lastCall as [string, number];

    expect([source, caret]).toEqual(["new Text:a;\n", 12]);

    rerender(<CodeEditor {...PROPS} source={source} caret={caret} onChange={onChange} />);
    await loadParts();

    expect(readCode("Pawn code")).toBe("new Text:a;\n");
    expect(findCode("Pawn code").state.selection.main.head).toBe(12);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Pawn code" }));
  });

  it("should say what to do with it while it holds nothing", async () => {
    await show({});

    expect(screen.getByRole("textbox", { name: "Pawn code" }).textContent).toBe("Paste it here");
  });

  it("should tell each change of the code, and take it back with a history of its own", async () => {
    const onChange = vi.fn();

    await show({ onChange });
    act(() => typeCode("Pawn code", "x;"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("x;");

    act(() => void undo(findCode("Pawn code")));

    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("should mark the lines it is told to, each with its icon and what is said of it", async () => {
    const update = await show({ source: "a;\nb;\n", marks: [{ line: 1, severity: ESeverity.WARNING, title: "Computed" }] });
    const marks = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>("[data-slot=code-mark]")];

    expect(marks().map(mark => mark.title)).toEqual(["Computed"]);
    expect(marks()[0]?.querySelector("[data-severity=warning]")).not.toBeNull();

    update({ marks: [{ line: 0, severity: ESeverity.ERROR, title: "Wrong" }, { line: 9, severity: ESeverity.ERROR, title: "Gone" }] });

    expect(marks().map(mark => mark.title)).toEqual(["Wrong"]);
    expect(marks()[0]?.querySelector("[data-severity=error]")).not.toBeNull();
  });

  it("should light the lines it is told to, until another code is shown", async () => {
    const update = await show({ source: "a;\nb;\nc;\n" });
    const lit = (): Array<string | null> => Array.from(document.querySelectorAll("[data-slot=code-range]"), line => line.textContent);

    update({ range: { start: 1, end: 3 } });

    expect(lit()).toEqual(["b;", "c;"]);

    update({ range: { start: 40, end: 41 } });

    expect(lit()).toEqual([]);

    update({ source: "d;\n", range: null });

    expect(readCode("Pawn code")).toBe("d;\n");
    expect(lit()).toEqual([]);
  });

  it("should color what is in the middle of a comment as the comment it is", async () => {
    await show({ source: `/* ${"new\n".repeat(400)}*/ new a;\n// a /* b\nnew c;` });

    const view = findCode("Pawn code");
    const line = view.state.doc.length - 60;

    view.contentDOM.blur();
    act(() => view.dispatch({ effects: EditorView.scrollIntoView(line) }));

    const pieces = Array.from(document.querySelectorAll(".cm-line"), row => Array.from(row.querySelectorAll("span"), ({ className, textContent }) => `${className} ${textContent}`));

    expect(view.viewport.from).toBeGreaterThan(4);
    expect(pieces.slice(-4)).toEqual([["text-code-comment new"], ["text-code-comment */", "text-code-keyword new"], ["text-code-comment // a /* b"], ["text-code-keyword new"]]);
  });
});
