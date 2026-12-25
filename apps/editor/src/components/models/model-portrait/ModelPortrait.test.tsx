import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { watchPortrait } from "../../../core/model/portrait.helper.ts";
import ModelPortrait from "./ModelPortrait.tsx";



vi.mock("../../../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn() }));

let show: Parameters<typeof watchPortrait>[1] = () => {};

describe("the small picture of a model", () => {
  beforeEach(() => {
    vi.mocked(watchPortrait).mockImplementation((_model, told) => {
      show = told;

      return () => {};
    });
  });

  it("should show once it is made, with a faint mark in its place until then", () => {
    const { container } = render(<ModelPortrait model={411} className="size-11" />);

    expect(watchPortrait).toHaveBeenCalledWith(411, expect.any(Function));
    expect(container.firstElementChild?.className).toContain("size-11");
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("opacity-40");

    act(() => show({ width: 2, height: 2, pixels: new Uint8ClampedArray(16) }));
    expect(container.querySelector("svg")).toBeNull();
    expect(container.querySelector("canvas")?.width).toBe(2);
  });

  it("should leave the mark where there is none to be had", () => {
    const { container } = render(<ModelPortrait model={411} />);

    act(() => show(null));
    expect(container.querySelector("svg")?.getAttribute("class")).not.toContain("opacity-40");
    expect(container.querySelector("canvas")?.className).toContain("invisible");
  });
});
