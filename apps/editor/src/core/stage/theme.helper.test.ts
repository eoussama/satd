import { afterEach, describe, expect, it } from "vitest";

import { readStageTheme } from "./theme.helper.ts";



const TOKENS: Record<string, string> = {
  "--stage": "#0e131f",
  "--screen": "#000000",
  "--input": "#303c5c",
  "--muted-foreground": "#8f99b5",
  "--foreground": "#e8ebf5",
  "--panel": "#161d2e",
  "--border": "#252f49",
  "--primary": "#736fee",
  "--primary-fill": "#6863e6",
  "--select": "#a5a2ff",
  "--casing": "#000000",
  "--primary-foreground": "#ffffff",
  "--guide": "#ff7ab8",
  "--guide-foreground": "#1b0a13",
};

describe("the theme of the stage", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("style");
    document.body.removeAttribute("style");
  });

  it("should read every color from the tokens of the interface", () => {
    for (const [name, value] of Object.entries(TOKENS)) {
      document.documentElement.style.setProperty(name, value);
    }

    expect(readStageTheme()).toMatchObject({
      surround: "#0e131f",
      screen: "#000000",
      frame: "#303c5c",
      label: "#8f99b5",
      outline: "#8f99b5",
      text: "#e8ebf5",
      shade: "#0e131f",
      grid: "#e8ebf5",
      ruler: "#161d2e",
      edge: "#252f49",
      mark: "#736fee",
      select: "#a5a2ff",
      casing: "#000000",
      readout: "#6863e6",
      onSelect: "#ffffff",
      guide: "#ff7ab8",
      onGuide: "#1b0a13",
    });
  });

  it("should read a token whatever space is written around its value", () => {
    document.documentElement.style.setProperty("--stage", "  #0e131f ");

    expect(readStageTheme().surround).toBe("#0e131f");
  });

  it("should take the font of the interface", () => {
    document.body.style.fontFamily = "Inter Variable, sans-serif";

    expect(readStageTheme().font).toContain("Inter Variable");
  });
});
