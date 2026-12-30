import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import GroupIcon from "./GroupIcon.tsx";



describe("the group icon", () => {
  it("should be quiet beside the icons of the kinds, which have a color each, and take the classes of where it stands", () => {
    const { container } = render(<GroupIcon className="size-3.5" />);
    const icon = container.querySelector("svg");

    expect(icon?.classList.contains("text-muted-foreground")).toBe(true);
    expect(icon?.classList.contains("size-3.5")).toBe(true);
  });
});
