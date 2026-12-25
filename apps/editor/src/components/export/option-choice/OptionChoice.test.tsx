import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import OptionChoice from "./OptionChoice.tsx";



const CHOICES = [
  { value: "hex", label: "Hex", hint: "Shows the four channels." },
  { value: "decimal", label: "Decimal", hint: "As the older tools write it." },
];

describe("an option with a few values", () => {
  it("should press the button of the value it has, and say what that value does", () => {
    render(<OptionChoice label="Colors" value="hex" choices={CHOICES} onChange={() => {}} />);

    const group = screen.getByRole("group", { name: "Colors" });

    expect(screen.getByRole("button", { name: "Hex" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Decimal" }).getAttribute("aria-pressed")).toBe("false");
    expect(group.getAttribute("aria-describedby")).toBe(screen.getByText("Shows the four channels.").id);
  });

  it("should tell the value that is picked, and nothing for the one it has already", () => {
    const onChange = vi.fn();

    render(<OptionChoice label="Colors" value="hex" choices={CHOICES} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Hex" }));

    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Decimal" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("decimal");
  });

  it("should press none for a value it does not offer", () => {
    render(<OptionChoice label="Indent" value={"\t\t"} choices={CHOICES} onChange={() => {}} />);

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-pressed"))).toEqual(["false", "false"]);
  });
});
