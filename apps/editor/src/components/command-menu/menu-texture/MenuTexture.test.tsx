import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useThumbnail } from "../../../hooks/thumbnail.hook.ts";
import MenuTexture from "./MenuTexture.tsx";



vi.mock(import("../../../hooks/thumbnail.hook.ts"));

describe("the picture of a texture in the command menu", () => {
  it("should be the small picture of the texture, and an empty place where there is none", () => {
    vi.mocked(useThumbnail).mockReturnValue([{ current: null }, false]);

    const { container, rerender } = render(<MenuTexture library="hud" texture="arrow" />);

    expect(useThumbnail).toHaveBeenCalledWith("hud", "arrow");
    expect(container.querySelector("canvas")).not.toBeNull();

    vi.mocked(useThumbnail).mockReturnValue([{ current: null }, true]);
    rerender(<MenuTexture library="hud" texture="nothing" />);

    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelector("[data-slot=menu-texture]")).not.toBeNull();
  });
});
