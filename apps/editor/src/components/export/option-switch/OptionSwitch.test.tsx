import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import OptionSwitch from "./OptionSwitch.tsx";



describe("an option that is on or off", () => {
  it("should show whether it is on and what it does, and tell when it is turned the other way", () => {
    const onChange = vi.fn();

    render(<OptionSwitch label="Functions" hint="Wraps the code in functions." checked={false} onChange={onChange} />);

    const control = screen.getByRole("switch", { name: "Functions" });

    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.getAttribute("aria-describedby")).toBe(screen.getByText("Wraps the code in functions.").id);

    fireEvent.click(control);

    expect(onChange.mock.calls[0]?.[0]).toBe(true);
  });
});
