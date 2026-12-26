import { ESeverity } from "@satd/model";
import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";

import { copyMark } from "../../../core/code/note.helper.ts";
import MarkIcons from "./MarkIcons.tsx";



describe("the icons of marks to copy", () => {
  it("should be out of sight, and give a copy of the one of each severity", () => {
    const ref = createRef<HTMLDivElement>();

    render(<MarkIcons ref={ref} />);

    expect(ref.current?.hidden).toBe(true);

    for (const [severity, name] of [[ESeverity.ERROR, "error"], [ESeverity.WARNING, "warning"], [null, "note"]] as const) {
      const copy = copyMark(ref.current!, severity) as SVGElement;

      expect(copy.dataset.severity).toBe(name);
      expect(copy.parentNode).toBeNull();
    }
  });
});
