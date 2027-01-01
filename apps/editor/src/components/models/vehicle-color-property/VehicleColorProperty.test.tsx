import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import VehicleColorProperty from "./VehicleColorProperty.tsx";



/**
 * @description
 * The field of the second color of what is selected
 *
 * @param props - What is selected
 * @returns The rendered field
 */
function Second(props: ITextDrawsProps): JSX.Element {
  return <VehicleColorProperty textdraws={props.textdraws} field={NUMBER_FIELDS.vehicleColor2} />;
}

/**
 * @description
 * Find the swatch of the field, which opens the palette
 *
 * @returns The swatch
 */
function swatch(): HTMLElement {
  return screen.getByRole("button", { name: "Pick vehicle color 2" });
}

describe("the field of a vehicle color", () => {
  it("should show the color beside its number", () => {
    renderSelected(Second, { id: "a", preview: { model: 411, vehicleColors: [1, 3] } });

    expect(swatch().style.backgroundColor).toBe("rgb(132 4 16 / 1)");
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Vehicle color 2" }).value).toBe("3");
  });

  it("should be an empty swatch while no color is set", () => {
    renderSelected(Second, { id: "a", preview: { model: 411 } });

    expect(swatch().style.backgroundColor).toBe("");
    expect(swatch().className).toContain("border-dashed");
  });

  it("should set the color that is picked on all that is selected, as one step, and leave the other color as it is", () => {
    renderSelected(Second, { id: "a", preview: { model: 411, vehicleColors: [1, 3] } }, { id: "b", preview: { model: 400 } });

    const steps = useDocumentStore.getState().history.past.length;

    fireEvent.click(swatch());
    fireEvent.click(screen.getByRole("option", { name: "126" }));

    expect(readTextDraws().map(textdraw => textdraw.preview.vehicleColors)).toEqual([[1, 126], [-1, 126]]);
    expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
    expect(screen.getByRole("listbox", { name: "Vehicle color 2" })).toBeTruthy();
  });
});
