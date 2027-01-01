import { afterEach, describe, expect, it } from "vitest";

import { readStageTheme } from "./theme.helper.ts";



const TOKENS: Record<string, string> = {
  "--surround": "#dfe3ee",
  "--screen": "#000000",
  "--wire": "#8f99b5",
  "--wire-text": "#e8ebf5",
  "--wire-shade": "#0e131f",
  "--input": "#868da6",
  "--muted-foreground": "#4a5169",
  "--foreground": "#1a2033",
  "--panel": "#f7f8fc",
  "--border": "#dde1ec",
  "--primary-foreground": "#ffffff",
  "--primary-fill": "#3b35d0",
  "--select": "#8cc4ff",
  "--casing": "#000000",
  "--wrong": "#b3303a",
  "--guide": "#d3237c",
  "--guide-foreground": "#fffffe",
  "--guideline": "#0a8aa0",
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
      surround: "#dfe3ee",
      screen: "#000000",
      frame: "#868da6",
      label: "#4a5169",
      ruler: "#f7f8fc",
      edge: "#dde1ec",
      mark: "#1a2033",
      select: "#8cc4ff",
      casing: "#000000",
      readout: "#3b35d0",
      onSelect: "#ffffff",
      wrong: "#b3303a",
      guide: "#d3237c",
      onGuide: "#fffffe",
      guideline: "#0a8aa0",
    });
  });

  it("should draw over the game's screen with colors of their own, and beyond its edge with those of the interface", () => {
    for (const [name, value] of Object.entries(TOKENS)) {
      document.documentElement.style.setProperty(name, value);
    }

    expect(readStageTheme()).toMatchObject({ outline: "#8f99b5", name: "#8f99b5", text: "#e8ebf5", shade: "#0e131f", grid: "#e8ebf5" });
    expect(readStageTheme()).toMatchObject({ outerOutline: "#4a5169", outerText: "#1a2033" });
  });

  it("should read a token whatever space is written around its value", () => {
    document.documentElement.style.setProperty("--surround", "  #0e131f ");

    expect(readStageTheme().surround).toBe("#0e131f");
  });

  it("should take the font of the interface", () => {
    document.body.style.fontFamily = "Inter Variable, sans-serif";

    expect(readStageTheme().font).toContain("Inter Variable");
  });
});
