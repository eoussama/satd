import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { EFont } from "@satd/model";
import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addSettingOn } from "../../../core/prefab/setting.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import { onTextDraw } from "../../../test/settings.ts";
import TextSection from "./TextSection.tsx";



/**
 * @description
 * The section as a box has it, with the font
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function OfBox(props: ITextDrawsProps): JSX.Element {
  return <TextSection {...props} hasFont isBox />;
}

/**
 * @description
 * Read what the fields of the section are called
 *
 * @returns The names, from the top
 */
function fields(): Array<string | null> {
  return [...document.querySelectorAll("textarea, [role=combobox], [role=spinbutton], [role=group], input[data-settled]:not([role]), [role=switch]")].map(field => field.getAttribute("aria-label"));
}

describe("the text section", () => {
  it("should start with what one text says", () => {
    renderSelected(TextSection, { id: "a", font: EFont.PRICEDOWN, text: "Score" });

    expect(fields().at(0)).toBe("Text");
  });

  it("should have the text of several last, which are given one font far more often than one text, and give all of them what is typed", () => {
    renderSelected(TextSection, { id: "a", font: EFont.PRICEDOWN, text: "Score" }, { id: "b", font: EFont.PRICEDOWN, text: "Time" });

    expect(fields().at(-1)).toBe("Text");

    fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Lap" } });

    expect(readTextDraws().map(({ text }) => text)).toEqual(["Lap", "Lap"]);
  });

  it("should have a button in a prefab that lets each copy have its own text, for one text and for several that take the same", () => {
    const button = (): HTMLElement | null => document.querySelector("[data-slot=setting-button]");

    renderSelected(TextSection, { id: "a", font: EFont.PRICEDOWN, text: "Score" }, { id: "b", font: EFont.PRICEDOWN, text: "Score" });
    expect(button()).toBeNull();

    act(() => useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } }));
    expect(button()?.getAttribute("aria-label")).toBe("Let each copy have its own text: Text");

    act(() => void addSettingOn([onTextDraw("a", "text"), onTextDraw("b", "text")], "Name"));
    expect(button()?.getAttribute("aria-label")).toBe("Each copy can have its own text: Name");
  });

  it("should have for a box whether its letters are all as wide, and not how large they are, which stands with its place", () => {
    renderSelected(OfBox, { id: "a", font: EFont.PRICEDOWN, text: "_", useBox: true });

    expect(fields()).toContain("Font");
    expect(fields()).toContain("Even letter widths");
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });
});
