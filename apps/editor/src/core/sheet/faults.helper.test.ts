import type { ISheetFault } from "../types/sheet.type.ts";

import { EditorState } from "@codemirror/state";
import { EditorView, lineNumbers } from "@codemirror/view";
import { ESheetProblemCode } from "@satd/dsl";
import { ESeverity } from "@satd/model";
import { afterEach, describe, expect, it } from "vitest";

import { FAULT_NUMBERS } from "./faults.helper.ts";
import { faultsField, setFaults } from "./field-state.helper.ts";



let view: EditorView;

/**
 * @description
 * Make something that is wrong with the text
 *
 * @param start - Where it starts
 * @param severity - How much it matters
 * @returns What is wrong
 */
function fault(start: number, severity: ISheetFault["severity"]): ISheetFault {
  return { code: ESheetProblemCode.INVALID_COLOR, severity, message: "Wrong", start, end: start + 1 };
}

describe("the numbers of the lines something is wrong on", () => {
  afterEach(() => {
    view.destroy();
  });

  it("should be in the color of the worst of it", () => {
    view = new EditorView({ state: EditorState.create({ doc: "a\nb\nc\n", extensions: [faultsField, FAULT_NUMBERS, lineNumbers()] }) });
    view.dispatch({ effects: setFaults.of([fault(0, ESeverity.WARNING), fault(2, ESeverity.WARNING), fault(3, ESeverity.ERROR)]) });

    const marked = (name: string): Array<string | null> => Array.from(view.dom.querySelectorAll(`.cm-gutterElement.${name}`), element => element.textContent);

    expect(marked("cm-fault-line-warning")).toEqual(["1"]);
    expect(marked("cm-fault-line")).toEqual(["2"]);
    expect(Array.from(view.dom.querySelectorAll(".cm-fault"), element => element.textContent)).toEqual(["a", "b"]);
  });
});
