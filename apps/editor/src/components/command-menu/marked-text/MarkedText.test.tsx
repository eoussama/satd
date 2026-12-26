import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MarkedText from "./MarkedText.tsx";



describe("a marked text", () => {
  it("should say the whole text, with the letters marked that are to be", () => {
    const { container } = render(<MarkedText text="Snap to the grid" marks={[[0, 4], [12, 16]]} />);

    expect(container.textContent).toBe("Snap to the grid");
    expect(Array.from(container.querySelectorAll("mark"), mark => mark.textContent)).toEqual(["Snap", "grid"]);
  });

  it("should be the text alone with nothing to mark", () => {
    const { container } = render(<MarkedText text="Grid" marks={[]} />);

    expect(container.innerHTML).toBe("Grid");
  });
});
