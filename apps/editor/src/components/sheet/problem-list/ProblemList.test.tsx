import type { ISheetProblemLine } from "../../../core/types/sheet.type.ts";

import { ESheetProblemCode } from "@satd/dsl";
import { ESeverity } from "@satd/model";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ProblemList from "./ProblemList.tsx";



const PROBLEMS: ReadonlyArray<ISheetProblemLine> = [
  { code: ESheetProblemCode.INVALID_COLOR, severity: ESeverity.ERROR, message: "\"#F2AA4\" is not a color.", start: 40, end: 46, line: 5, name: "title" },
  { code: ESheetProblemCode.DUPLICATE_DEFINITION, severity: ESeverity.WARNING, message: "$gold is defined twice.", start: 90, end: 95, line: 9, name: null },
];

describe("the list of what is wrong with the text", () => {
  it("should say that nothing is wrong, with nothing to open", () => {
    render(<ProblemList problems={[]} onPick={() => {}} />);

    expect(screen.getByRole("status").textContent).toBe("No problems");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No problems" }).disabled).toBe(true);
    expect(screen.getByRole("button").contains(screen.getByRole("status"))).toBe(false);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("should tell each problem with its line and its TextDraw, and go to the one that is clicked", () => {
    const onPick = vi.fn();

    render(<ProblemList problems={PROBLEMS} onPick={onPick} />);

    expect(screen.getByRole("status").textContent).toBe("2 problems");
    expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["Error: Line 5title\"#F2AA4\" is not a color.", "Warning: Line 9$gold is defined twice."]);

    fireEvent.click(screen.getByRole("button", { name: /Line 9/ }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(PROBLEMS[1]);
  });

  it("should put the list away and bring it back with its bar", () => {
    render(<ProblemList problems={PROBLEMS.slice(0, 1)} onPick={() => {}} />);

    const bar = screen.getByRole("button", { name: "1 problem" });

    expect(bar.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(bar);

    expect(bar.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("list")).toBeNull();
  });
});
