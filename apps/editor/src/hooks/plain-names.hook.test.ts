import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { readSheet } from "../core/sheet/reading.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useSheetStore } from "../state/sheet.state.ts";
import { usePlainNames } from "./plain-names.hook.ts";



/**
 * @description
 * Have the text of the document be another one
 *
 * @param source - The text
 */
function say(source: string): void {
  useSheetStore.setState({ said: { reading: readSheet(source), document: useDocumentStore.getState().history.present.state } });
}

describe("usePlainNames", () => {
  beforeEach(() => {
    useSheetStore.getState().open(null);
  });

  it("should know the names the text defines outside its palettes, and none where there is no text", () => {
    const { result } = renderHook(() => usePlainNames());

    expect(result.current.has("$gold")).toBe(false);
    act(() => say("$gold: #F2C14E;\n$row: 24;\n@palette Shop {\n  $ink: #10141F;\n}\n"));
    expect(["$gold", "$row", "$ink"].map(name => result.current.has(name))).toEqual([true, true, false]);
  });

  it("should render nothing anew while the text is written with the same names in it, as it is while something is dragged", () => {
    let count = 0;

    const { result } = renderHook(() => {
      count++;

      return usePlainNames();
    });

    act(() => say("$row: 24;\n"));

    const [names, before] = [result.current, count];

    act(() => say("$row: 28;\nTitle { x: 1; }\n"));
    expect(result.current).toBe(names);
    expect(count).toBe(before);
  });
});
