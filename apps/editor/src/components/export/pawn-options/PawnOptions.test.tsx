import type { IPawnSettings } from "../../../core/types/export.type.ts";

import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnTarget, ESetterPolicy, EVariableShape } from "@satd/pawn";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_PAWN_SETTINGS } from "../../../core/consts/export.const.ts";
import { EPaletteColors } from "../../../core/enums/palette-colors.enum.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnOptions from "./PawnOptions.tsx";



/**
 * @description
 * Render the options of a project
 *
 * @param settings - What differs from how a project is written by default
 * @param imported - Whether something is remembered of imported code
 * @param grouped - Whether the document has a group
 * @param painted - Whether a TextDraw follows a color of a palette
 * @returns What each change is told to
 */
function mount(settings: Partial<IPawnSettings> = {}, imported: boolean = false, grouped: boolean = false, painted: boolean = false): ReturnType<typeof vi.fn> {
  const onChange = vi.fn();

  render(<TooltipProvider><PawnOptions settings={{ ...DEFAULT_PAWN_SETTINGS, ...settings }} imported={imported} scripted={imported} grouped={grouped} painted={painted} onChange={onChange} /></TooltipProvider>);

  return onChange;
}

/**
 * @description
 * List what the options that show are called, in order
 *
 * @returns The names
 */
function names(): Array<string | null | undefined> {
  return [...document.querySelectorAll("[data-slot=option-row] > div > span:first-child")].map(name => name.textContent);
}

/**
 * @description
 * Show the options that are put away
 */
function more(): void {
  fireEvent.click(screen.getByRole("button", { name: "More" }));
}

describe("the options of the export to Pawn", () => {
  it("should show the ones a scripter picks, and put the others away", () => {
    mount();

    expect(names()).toEqual(["Setters", "Variables", "Functions", "Numbers", "Colors"]);

    more();

    expect(names().slice(5)).toEqual(["Declarations", "Accented letters", "Long names", "Line endings"]);
  });

  it("should show an option only while it does something", () => {
    mount({ target: EPawnTarget.SAMP, variables: EVariableShape.ARRAY, functions: true, floatStyle: EFloatStyle.FIXED });
    more();

    expect(names()).toEqual([
      "Setters",
      "Variables",
      "Global array",
      "Player array",
      "Functions",
      "Function name",
      "Ready for a gamemode",
      "Numbers",
      "Decimals",
      "Colors",
      "Declarations",
      "Accented letters",
      "Unknown defaults",
      "Indent",
      "Line endings",
    ]);
  });

  it("should have two options for what was read of imported code, while there is any", () => {
    mount({}, true);
    more();

    expect(names().slice(5, 7)).toEqual(["Computed values", "Imported setters"]);
  });

  it("should have the names of a script among the variables only while a TextDraw is of one, and those they have here otherwise", () => {
    const onChange = mount({}, true);

    fireEvent.click(screen.getByRole("button", { name: "As in the script" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ variables: EVariableShape.SCRIPT });

    cleanup();
    mount({ variables: EVariableShape.SCRIPT });

    expect(screen.queryByRole("button", { name: "As in the script" })).toBeNull();
    expect(screen.getByRole("button", { name: "Named" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("should have the comments while there is a group, whose name they are", () => {
    const onChange = mount({}, false, true);

    more();

    expect(names()).toContain("Comments");

    fireEvent.click(screen.getByRole("switch", { name: "Comments" }));

    expect(onChange).toHaveBeenCalledWith({ comments: false });
  });

  it("should have how the colors of a palette are written under the colors, while one is used", () => {
    const onChange = mount({}, false, false, true);

    expect(names()).toEqual(["Setters", "Variables", "Functions", "Numbers", "Colors", "Palette colors"]);
    expect(screen.getByRole("group", { name: "Palette colors" }).getAttribute("aria-describedby")).toBe(screen.getByText("0xF2C14EFF, written where it is used.").id);

    fireEvent.click(screen.getByRole("button", { name: "Names" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ paletteColors: "names" });

    cleanup();
    mount({ paletteColors: EPaletteColors.NAMES }, false, false, true);

    expect(screen.getByText("TD_COLOR_GOLD, from a #define line above the code.")).toBeDefined();
  });

  it("should show the ones that are put away from the start when one of them was changed", () => {
    mount({ lineEnding: ELineEnding.CRLF });

    expect(names()).toContain("Line endings");
  });

  it("should tell each change with the option it is of", () => {
    const onChange = mount({ target: EPawnTarget.OPEN_MP, variables: EVariableShape.ARRAY, functions: true, floatStyle: EFloatStyle.FIXED }, true);

    more();

    for (const name of ["All", "Named", "Classic", "Decimal", "Bytes", "2 spaces", "CRLF"]) {
      fireEvent.click(screen.getByRole("button", { name }));
    }

    for (const name of ["Functions", "Computed values", "Imported setters", "Declarations", "Long names"]) {
      fireEvent.click(screen.getByRole("switch", { name }));
    }

    for (const name of ["Global array", "Player array", "Function name"]) {
      fireEvent.change(screen.getByRole("textbox", { name }), { target: { value: "hud" } });
    }

    fireEvent.change(screen.getByRole("spinbutton", { name: "Decimals" }), { target: { value: "5" } });
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Decimals" }), { key: "Enter" });

    expect(onChange.mock.calls.map(([change]) => change as Partial<IPawnSettings>)).toEqual([
      { setters: ESetterPolicy.ALL },
      { variables: EVariableShape.NAMED },
      { floatStyle: EFloatStyle.CLASSIC },
      { colorStyle: EColorStyle.DECIMAL },
      { accents: EAccentStyle.RAW },
      { indent: "  " },
      { lineEnding: ELineEnding.CRLF },
      { functions: false },
      { keepsArguments: false },
      { keepsSetters: true },
      { declarations: false },
      { longNames: false },
      { globalArray: "hud" },
      { playerArray: "hud" },
      { functionName: "hud" },
      { decimals: 5 },
    ]);
  });

  it("should have a control for every option the package has", () => {
    const onChange = mount({ target: EPawnTarget.SAMP });

    more();
    fireEvent.click(screen.getByRole("switch", { name: "Unknown defaults" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ unknownDefaults: false });
  });
});
