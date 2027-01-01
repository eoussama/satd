import { afterEach, describe, expect, it, vi } from "vitest";

import { dismissToast, notify } from "../toast/toast.helper.ts";
import { hasNetwork, openPage } from "./link.helper.ts";



vi.mock(import("../toast/toast.helper.ts"), async original => ({ ...await original(), dismissToast: vi.fn(), notify: vi.fn(() => "said") }));

describe("the pages on the web", () => {
  afterEach(() => vi.restoreAllMocks());

  it("should open in a tab of their own", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    expect(openPage("https://example.com")).toBe(true);
    expect(open).toHaveBeenCalledWith("https://example.com", "_blank", "noreferrer");
  });

  it("should not open with no network, which is said once more in place of the time before", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    expect(openPage("https://example.com")).toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledTimes(1);
    expect(hasNetwork()).toBe(false);
    expect(dismissToast).toHaveBeenCalledWith("said");
  });
});
