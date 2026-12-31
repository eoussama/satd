import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { toCssColor } from "../../../core/color/color.helper.ts";
import ColorDot from "./ColorDot.tsx";



/**
 * @description
 * Render the picture of a color
 *
 * @param color - The color, or null for several that differ
 * @param className - What else it is styled with, nothing unless given
 * @returns The picture, and what fills it
 */
function renderDot(color: number | null, className?: string): readonly [dot: HTMLElement, fill: HTMLElement] {
  const [dot, fill] = render(<ColorDot color={color} className={className} />).container.querySelectorAll("span");

  return [dot!, fill!];
}

describe("the picture of a color beside its name", () => {
  it("should be round, and show the color with the alpha it has", () => {
    const [dot, fill] = renderDot(0xF2C14E80);

    expect([...dot.classList]).toEqual(expect.arrayContaining(["rounded-full", "bg-checker"]));
    expect(fill.style.backgroundColor).toBe(toCssColor(0xF2C14E80));
  });

  it("should show stripes and no color for several that differ", () => {
    const [, fill] = renderDot(null);

    expect(fill.className).toContain("repeating-linear-gradient");
    expect(fill.style.backgroundColor).toBe("");
  });

  it("should say nothing to a screen reader, which has the name, and be styled otherwise where it is asked to", () => {
    const [dot] = renderDot(0xFF, "size-3 rounded-sm");

    expect(dot.getAttribute("aria-hidden")).toBe("true");
    expect([...dot.classList]).toEqual(expect.arrayContaining(["size-3", "rounded-sm"]));
    expect(dot.classList.contains("rounded-full")).toBe(false);
  });
});
