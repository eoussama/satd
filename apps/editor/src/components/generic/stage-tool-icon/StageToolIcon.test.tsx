import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import StageToolIcon from "./StageToolIcon.tsx";



describe("the icon of a tool that draws nothing", () => {
  it("should be another for each, hidden from a screen reader, with the classes it is given", () => {
    const drawings = Object.values(EStageTool).map((tool) => {
      const { container, unmount } = render(<StageToolIcon tool={tool} className="size-3.5" />);
      const icon = container.querySelector("svg")!;
      const drawing = icon.innerHTML;

      expect([icon.getAttribute("aria-hidden"), icon.classList.contains("size-3.5")]).toEqual(["true", true]);
      unmount();

      return drawing;
    });

    expect(new Set(drawings).size).toBe(drawings.length);
  });
});
