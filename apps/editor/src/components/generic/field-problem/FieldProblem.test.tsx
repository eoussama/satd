import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FieldProblem from "./FieldProblem.tsx";



describe("what is wrong with a field", () => {
  it("should be told at once, under the id the field goes by", () => {
    render(<FieldProblem id="problem" message="That is not a number." />);

    expect(screen.getByRole("alert").id).toBe("problem");
    expect(screen.getByRole("alert").textContent).toBe("That is not a number.");
  });

  it("should be brought into view as it appears", () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});

    render(<FieldProblem id="problem" message="That is not a number." />);

    expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole("alert")]);
    scrollIntoView.mockRestore();
  });
});
