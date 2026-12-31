import type { TLookName } from "../../../test/contrast.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETheme } from "../../../core/enums/theme.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { readToken } from "../../../test/contrast.ts";
import autoPicture from "./auto.svg?raw";
import darkPicture from "./dark.svg?raw";
import lightPicture from "./light.svg?raw";
import ThemeTiles from "./ThemeTiles.tsx";



/**
 * @description
 * List the colors the picture of a look is made of, as the style sheet has them
 *
 * @param look - The look
 * @returns The bars and panels, what surrounds the screen, the lines, the blue, the words, and the screen
 */
function listColors(look: TLookName): ReadonlyArray<string> {
  return ["panel", "surround", "border", "primary", "muted-foreground", "screen"].map(token => readToken(look, token));
}

/**
 * @description
 * List the colors of a picture
 *
 * @param picture - The file, as it is written
 * @returns Each of them once, in no order that says anything
 */
function readColors(picture: string): ReadonlySet<string> {
  return new Set(picture.match(/#[0-9a-f]{6}/g));
}

describe("the themes in the setup", () => {
  it("should be a tile each with its name, the one the editor has pressed", () => {
    render(<ThemeTiles />);

    expect(screen.getAllByRole("button").map(tile => [tile.textContent, tile.getAttribute("aria-pressed")])).toEqual([["Auto", "true"], ["Dark", "false"], ["Light", "false"]]);
    expect(screen.getAllByRole("presentation", { hidden: true })).toHaveLength(3);
  });

  it("should give the editor the one that is clicked, and leave it that when it is clicked again", () => {
    render(<ThemeTiles />);
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    fireEvent.click(screen.getByRole("button", { name: "Light" }));

    expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.LIGHT);
    expect(screen.getByRole("button", { name: "Light" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("should be shown in the colors the style sheet has for each look, and in those of both for the one that follows the system", () => {
    expect(readColors(darkPicture)).toEqual(new Set(listColors("dark")));
    expect(readColors(lightPicture)).toEqual(new Set(listColors("light")));
    expect(readColors(autoPicture)).toEqual(new Set([...listColors("dark"), ...listColors("light")]));
  });
});
