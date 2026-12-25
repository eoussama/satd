import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OptionRow from "./OptionRow.tsx";



describe("a row of the options of an export", () => {
  it("should show what the option is called, its control, and what it does under an id the control can name", () => {
    render(<OptionRow label="Numbers" hint="0.48. Every number is read back as it is." hintId="hint"><button type="button">Shortest</button></OptionRow>);

    expect(screen.getByText("Numbers")).toBeDefined();
    expect(screen.getByRole("button", { name: "Shortest" })).toBeDefined();
    expect(screen.getByText("0.48. Every number is read back as it is.").id).toBe("hint");
  });
});
