import { ESeverity } from "@satd/model";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import IssueMark from "./IssueMark.tsx";



describe("the issue mark", () => {
  it("should tell an error from a warning by its shape and by its color", () => {
    const error = render(<IssueMark severity={ESeverity.ERROR} />).container.querySelector("svg");
    const warning = render(<IssueMark severity={ESeverity.WARNING} />).container.querySelector("svg");

    expect(error?.getAttribute("data-severity")).toBe("error");
    expect(warning?.getAttribute("data-severity")).toBe("warning");
    expect(error?.innerHTML).not.toBe(warning?.innerHTML);
    expect(error?.classList.contains("text-destructive")).toBe(true);
    expect(warning?.classList.contains("text-warning")).toBe(true);
  });

  it("should be a quiet one of its own for a note", () => {
    const note = render(<IssueMark severity={null} />).container.querySelector("svg");

    expect(note?.getAttribute("data-severity")).toBe("note");
    expect(note?.classList.contains("text-muted-foreground")).toBe(true);
  });

  it("should be hidden from a screen reader, which is told what is wrong in words", () => {
    const { container } = render(<IssueMark severity={ESeverity.ERROR} />);

    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("should take the classes it is given", () => {
    const { container } = render(<IssueMark severity={ESeverity.WARNING} className="size-3" />);

    expect(container.querySelector("svg")?.classList.contains("size-3")).toBe(true);
  });
});
