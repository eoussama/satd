import type { JSX } from "react";

import type { ITypedAhead } from "../core/types/ahead.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePickerStart } from "./picker-start.hook.ts";



const pickFirst = vi.fn();

/**
 * @description
 * A picker with nothing but its search
 *
 * @param props - What it starts with
 * @param props.ahead - What was typed before it was there
 * @param props.isReady - Whether everything was looked through
 * @returns The rendered picker
 */
function Picker(props: { readonly ahead?: ITypedAhead; readonly isReady: boolean }): JSX.Element {
  const ref = useRef<HTMLInputElement>(null);
  const forget = usePickerStart(ref, props.ahead, props.isReady, pickFirst);

  return <input ref={ref} defaultValue={props.ahead?.text} onChange={forget} />;
}

describe("usePickerStart", () => {
  beforeEach(() => {
    pickFirst.mockClear();
  });

  it("should put the caret behind what was typed", () => {
    render(<Picker ahead={{ text: "sultan", rows: 0, isEntered: false }} isReady />);

    const field = screen.getByRole<HTMLInputElement>("textbox");

    expect([field.selectionStart, field.selectionEnd]).toEqual([6, 6]);
    expect(pickFirst).not.toHaveBeenCalled();
  });

  it("should pick once for the Enter that came before it, as soon as everything was looked through", () => {
    const ahead: ITypedAhead = { text: "sultan", rows: 0, isEntered: true };
    const { rerender } = render(<Picker ahead={ahead} isReady={false} />);

    expect(pickFirst).not.toHaveBeenCalled();
    rerender(<Picker ahead={ahead} isReady />);
    rerender(<Picker ahead={ahead} isReady />);
    expect(pickFirst).toHaveBeenCalledOnce();
  });

  it("should pick nothing once something else was typed meanwhile, and nothing where nothing was typed before", () => {
    const ahead: ITypedAhead = { text: "sultan", rows: 0, isEntered: true };
    const { rerender } = render(<Picker ahead={ahead} isReady={false} />);

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "elegy" } });
    rerender(<Picker ahead={ahead} isReady />);
    render(<Picker isReady />);
    expect(pickFirst).not.toHaveBeenCalled();
  });
});
