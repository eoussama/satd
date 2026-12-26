import type { JSX } from "react";

import type { IScriptFieldHook } from "./script-field.hook.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import MarkIcons from "../components/layers/mark-icons/MarkIcons.tsx";
import { useDocumentStore } from "../state/document.state.ts";
import { readCode } from "../test/code.ts";
import { useScriptField } from "./script-field.hook.ts";



let field: IScriptFieldHook;

/**
 * @description
 * An element the field goes in
 *
 * @param props - What the field is asked for
 * @param props.shown - Whether it shows
 * @returns The rendered element
 */
function Host(props: { readonly shown: boolean }): JSX.Element {
  const hook = useScriptField(props.shown, true);
  const { ref, iconsRef } = hook;

  field = hook;

  return (
    <>
      <div ref={ref} data-testid="host" />
      <MarkIcons ref={iconsRef} />
    </>
  );
}

describe("useScriptField", () => {
  beforeEach(() => {
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "my td" })] }));
  });

  it("should put the field in the element with the code and its marks, and take it away with the element", () => {
    const { unmount } = render(<Host shown />);
    const host = screen.getByTestId("host");

    expect(readCode("Exported code")).toContain("my_td = TextDrawCreate(");
    expect(host.querySelector("[data-slot=code-mark] [data-severity=warning]")).not.toBeNull();

    act(() => field.goTo("a"));

    expect(useDocumentStore.getState().selection).toEqual(["a"]);

    unmount();

    expect(host.querySelector(".cm-editor")).toBeNull();
  });

  it("should leave the code as it is while it does not show, and bring it up to date once it does", () => {
    const { rerender } = render(<Host shown />);
    const before = readCode("Exported code");

    rerender(<Host shown={false} />);
    act(() => useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "clock" })] })));

    expect(readCode("Exported code")).toBe(before);

    rerender(<Host shown />);

    expect(readCode("Exported code")).toContain("clock = TextDrawCreate(");
  });
});
