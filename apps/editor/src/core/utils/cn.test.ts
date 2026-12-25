import { describe, expect, it } from "vitest";

import { cn } from "./cn.ts";



describe("cn", () => {
  it("should join the class names it is given", () => {
    expect(cn("flex", "items-center")).toBe("flex items-center");
  });

  it("should leave out what a condition turns off", () => {
    const active = false;

    expect(cn("flex", active && "bg-primary", null, undefined, { "opacity-50": active, "gap-1": !active })).toBe("flex gap-1");
  });

  it("should let the later of two classes that set the same thing win", () => {
    expect(cn("h-7 px-2", "h-6")).toBe("px-2 h-6");
  });
});
