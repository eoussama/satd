import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import OptionName from "./OptionName.tsx";



describe("an option that is a name", () => {
  it("should be a field that says what the name is of, no longer than a name can be", () => {
    render(<OptionName label="Function name" hint="Hud gives CreateGlobalHud." value="Hud" onChange={() => {}} />);

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Function name" });

    expect(field.value).toBe("Hud");
    expect(field.maxLength).toBe(31);
    expect(field.getAttribute("aria-describedby")).toBe(screen.getByText("Hud gives CreateGlobalHud.").id);
  });

  it("should tell each change as it is typed", () => {
    const onChange = vi.fn();

    render(<OptionName label="Function name" hint="Hud gives CreateGlobalHud." value="Hud" onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Function name" }), { target: { value: "My hud" } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith("My hud");
  });
});
