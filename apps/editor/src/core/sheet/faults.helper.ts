import type { Extension } from "@codemirror/state";

import { RangeSet } from "@codemirror/state";
import { gutterLineClass, GutterMarker } from "@codemirror/view";
import { ESeverity } from "@satd/model";
import { faultsField } from "./field-state.helper.ts";



/**
 * @description
 * The number of a line something is wrong on
 */
class FaultLine extends GutterMarker {
  /**
   * @description
   * The class of the number of the line
   */
  override readonly elementClass: string;

  /**
   * @description
   * Make the mark of a line
   *
   * @param elementClass - The class of the number of the line
   */
  constructor(elementClass: string) {
    super();
    this.elementClass = elementClass;
  }
}

/**
 * @description
 * The colors of the numbers of the lines something is wrong on, an error over a warning
 */
const FAULT_LINES = { [ESeverity.ERROR]: new FaultLine("cm-fault-line"), [ESeverity.WARNING]: new FaultLine("cm-fault-line-warning") };

/**
 * @description
 * Color the numbers of the lines something is wrong on, once for a line however much is wrong there
 */
export const FAULT_NUMBERS: Extension = gutterLineClass.compute([faultsField], (state) => {
  const lines = new Map<number, FaultLine>();

  for (const { start, severity } of state.field(faultsField).faults) {
    const { from } = state.doc.lineAt(Math.min(start, state.doc.length));

    if (severity === ESeverity.ERROR || !lines.has(from)) {
      lines.set(from, FAULT_LINES[severity]);
    }
  }

  return RangeSet.of([...lines].map(([from, mark]) => mark.range(from)), true);
});
