import type { ICodeDraftProps } from "../../../core/types/props/code-draft.props.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CodeDraft from "./CodeDraft.tsx";



/**
 * @description
 * Show the field
 *
 * @param props - What to give it other than usual
 * @returns The field, and what each change is told to
 */
function show(props: Partial<ICodeDraftProps> = {}): readonly [field: HTMLTextAreaElement, onChange: ReturnType<typeof vi.fn>] {
  const onChange = vi.fn();

  render(<CodeDraft label="Pawn code" placeholder="Paste it here" source="" caret={0} {...props} onChange={onChange} />);

  return [screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pawn code" }), onChange];
}

describe("the field code is typed in while its editor is on its way", () => {
  it("should be first in a dialog, and tell what is typed with where the caret is", () => {
    const [field, onChange] = show();

    expect("firstFocus" in field.dataset).toBe(true);

    fireEvent.change(field, { target: { value: "new" } });

    expect(onChange).toHaveBeenLastCalledWith("new", 3);
  });

  it("should go on where another one like it was, and tell where the caret goes from there", () => {
    const [field, onChange] = show({ source: "new Text:a;", caret: 4 });

    expect(field.selectionStart).toBe(4);

    field.setSelectionRange(9, 9);
    fireEvent.select(field);

    expect(onChange).toHaveBeenLastCalledWith("new Text:a;", 9);
  });

  it("should take what is pasted for what is meant by it, in place of what is selected", () => {
    const [field, onChange] = show({ source: "a;b;", caret: 0 });

    field.setSelectionRange(2, 4);
    fireEvent.paste(field, { clipboardData: { getData: () => "Here:\r\n```pawn\r\nc\u00A0= 1;\r\n```\r\n" } });

    expect(onChange).toHaveBeenLastCalledWith("a;c = 1;\n", 9);

    onChange.mockClear();
    fireEvent.paste(field, { clipboardData: { getData: () => "" } });

    expect(onChange).not.toHaveBeenCalled();
  });
});
