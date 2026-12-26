import type { JSX } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import NumberSetting from "./NumberSetting.tsx";



let held = 0;

/**
 * @description
 * Hold a number from 0.5 to 20 the way the settings hold one, and remember it for the test
 *
 * @returns The rendered field
 */
function Subject(): JSX.Element {
  const [value, setValue] = useState(2);

  held = value;

  return (
    <TooltipProvider>
      <NumberSetting unit="u" title="Nudge" value={value} step={0.5} min={0.5} max={20} onChange={next => setValue(Math.min(20, Math.max(0.5, next)))} />
    </TooltipProvider>
  );
}

/**
 * @description
 * Find the field of the number
 *
 * @returns The field
 */
function field(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("spinbutton", { name: "Nudge" });
}

describe("a number of the settings", () => {
  it("should show the number, with its unit", () => {
    render(<Subject />);

    expect(field().value).toBe("2");
    expect(screen.getByText("u")).toBeDefined();
  });

  it("should tell the number that is typed, within its limits", () => {
    render(<Subject />);
    fireEvent.change(field(), { target: { value: "7.5" } });
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(held).toBe(7.5);

    fireEvent.change(field(), { target: { value: "900" } });
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(held).toBe(20);
  });

  it("should step the number with the arrow keys", () => {
    render(<Subject />);
    fireEvent.keyDown(field(), { key: "ArrowUp" });

    expect(held).toBe(2.5);

    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.keyDown(field(), { key: "ArrowDown" });

    expect(held).toBe(1.5);
  });

  it("should scrub the number by its unit, and go back to where it began when the scrub is given up", () => {
    render(<Subject />);

    const handle = screen.getByText("u");

    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 110 });

    expect(held).toBe(7);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(held).toBe(2);
  });

  it("should keep what a scrub that ends changed", () => {
    render(<Subject />);

    const handle = screen.getByText("u");

    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 104 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 104 });

    expect(held).toBe(4);
  });
});
