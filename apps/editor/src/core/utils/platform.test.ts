import { EPlatform } from "@satd/keymap";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getPlatform } from "./platform.ts";



describe("the platform", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be one of Apple's where the browser names one of them the newer way", () => {
    vi.stubGlobal("navigator", { userAgentData: { platform: "macOS" }, platform: "Linux x86_64" });

    expect(getPlatform()).toBe(EPlatform.APPLE);
  });

  it("should go by the older name where the browser gives no newer one", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });

    expect(getPlatform()).toBe(EPlatform.APPLE);

    vi.stubGlobal("navigator", { userAgentData: {}, platform: "iPhone" });

    expect(getPlatform()).toBe(EPlatform.APPLE);
  });

  it("should be one of the others everywhere else", () => {
    vi.stubGlobal("navigator", { userAgentData: { platform: "Windows" }, platform: "Win32" });

    expect(getPlatform()).toBe(EPlatform.OTHER);

    vi.stubGlobal("navigator", { platform: "Linux x86_64" });

    expect(getPlatform()).toBe(EPlatform.OTHER);
  });
});
