import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import KindIcon from "./KindIcon.tsx";



describe("the kind icon", () => {
  it("should draw another icon for each kind, and say which kind it is of", () => {
    const drawings = Object.values(ETextDrawKind).map((kind) => {
      const { container, unmount } = render(<KindIcon kind={kind} />);
      const icon = container.querySelector("svg");

      expect(icon?.getAttribute("data-kind")).toBe(kind);

      const drawing = icon?.innerHTML;

      unmount();

      return drawing;
    });

    expect(new Set(drawings).size).toBe(4);
  });

  it("should be hidden from a screen reader, which is told the kind in words", () => {
    const { container } = render(<KindIcon kind={ETextDrawKind.SPRITE} />);

    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("should take the classes it is given", () => {
    const { container } = render(<KindIcon kind={ETextDrawKind.BOX} className="size-3.5" />);

    expect(container.querySelector("svg")?.classList.contains("size-3.5")).toBe(true);
  });
});
