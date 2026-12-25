import type { JSX } from "react";

import type { ISheetFieldHook } from "./sheet-field.hook.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { watchSheet } from "../core/sheet/sync.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useSheetStore } from "../state/sheet.state.ts";
import { useSheetField } from "./sheet-field.hook.ts";



let stop: () => void;
let field: ISheetFieldHook;

/**
 * @description
 * An element the field goes in
 *
 * @returns The rendered element
 */
function Host(): JSX.Element {
  const hook = useSheetField();
  const { ref } = hook;

  field = hook;

  return <div ref={ref} data-testid="host" />;
}

describe("useSheetField", () => {
  beforeEach(() => {
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    useSheetStore.getState().open("$gold: gold;\na { color: $gold; shadow: x; }\n");
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a", color: 0xFFD700FF })] }));
    stop = watchSheet();
  });

  afterEach(() => {
    stop();
  });

  it("should put the field in the element, tell what is wrong with the text, and take the field away with the element", () => {
    const { getByTestId, unmount } = render(<Host />);
    const host = getByTestId("host");

    expect(host.querySelector(".cm-content")?.textContent).toContain("$gold");
    expect(field.problems.map(({ line, name }) => [line, name])).toEqual([[2, "a"]]);

    unmount();

    expect(host.querySelector(".cm-editor")).toBeNull();
  });

  it("should tell the color that is picked anew, and write the ones it is given in its place", () => {
    const { getByTestId } = render(<Host />);

    act(() => getByTestId("host").querySelector<HTMLElement>(".cm-swatch")?.click());

    expect(field.picked?.color).toBe(0xFFD700FF);

    act(() => field.paint(0x112233FF, "one"));

    expect(field.picked?.color).toBe(0x112233FF);
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.color).toBe(0x112233FF);

    act(() => field.endColor());

    expect(field.picked).toBeNull();
  });
});
