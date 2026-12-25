import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ALIGN_IDS, DISTRIBUTE_IDS, FLIP_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import ArrangeIcon from "./ArrangeIcon.tsx";



describe("the arrange icon", () => {
  it("should tell every command from the others, and be left to the eye", () => {
    const icons = [...ORDER_IDS, ...ALIGN_IDS, ...DISTRIBUTE_IDS, ...FLIP_IDS].map((command) => {
      const { container } = render(<ArrangeIcon command={command} />);

      expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

      return container.innerHTML;
    });

    expect(new Set(icons).size).toBe(icons.length);
  });
});
