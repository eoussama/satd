import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { prepareMenu } from "./prepare.helper.ts";
import { prepareItems } from "./search.helper.ts";



vi.mock(import("./search.helper.ts"), async original => ({ ...await original(), prepareItems: vi.fn() }));

describe("making the command menu ready", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it("should take everything it lists a little at a time, until all of it is ready", () => {
    prepareMenu();

    expect(prepareItems).not.toHaveBeenCalled();

    vi.runAllTimers();

    const sizes = vi.mocked(prepareItems).mock.calls.map(([items]) => items.length);

    expect(sizes.length).toBeGreaterThan(3);
    expect(Math.max(...sizes)).toBe(500);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeGreaterThan(2500);
  });

  it("should give up when it is told to", () => {
    prepareMenu()();
    vi.runAllTimers();

    expect(prepareItems).not.toHaveBeenCalled();
  });
});
