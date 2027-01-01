import type { JSX } from "react";

import type { ITypedAhead } from "../core/types/ahead.type.ts";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pressAhead } from "../test/keys.ts";
import { usePickerStart } from "./picker-start.hook.ts";



const onKey = vi.fn<(key: string) => void>();

/**
 * @description
 * A picker with nothing but its search, which has the focus as it opens
 *
 * @param props - What it starts with
 * @param props.ahead - What was typed before it was there
 * @param props.isReady - Whether everything was looked through
 * @returns The rendered picker
 */
function Picker(props: { readonly ahead?: ITypedAhead; readonly isReady: boolean }): JSX.Element {
  const ref = useRef<HTMLInputElement>(null);
  const { hold, forget } = usePickerStart(ref, props.ahead?.keys, props.isReady);

  return <input ref={ref} defaultValue={props.ahead?.text} onChange={forget} onKeyDown={event => !hold(event, !props.isReady) && onKey(event.key)} />;
}

describe("usePickerStart", () => {
  beforeEach(() => {
    onKey.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should put the caret behind what was typed", () => {
    render(<Picker ahead={{ text: "sultan", keys: [] }} isReady />);

    const field = screen.getByRole<HTMLInputElement>("textbox");

    expect([field.selectionStart, field.selectionEnd]).toEqual([6, 6]);
    expect(onKey).not.toHaveBeenCalled();
  });

  it("should take the focus where nothing has it, and leave it to what was gone to before the picker was there", () => {
    const { unmount } = render(<Picker isReady />);

    expect(document.activeElement).toBe(screen.getByRole("textbox"));
    unmount();

    const menu = document.body.appendChild(document.createElement("button"));

    menu.focus();
    render(<Picker isReady />);
    expect(document.activeElement).toBe(menu);
    menu.remove();
  });

  it("should have the keys that came before it pressed once, in their order, with no frame for another to come in between", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 0);

    const ahead: ITypedAhead = { text: "sultan", keys: pressAhead("ArrowDown", "ArrowUp", "Enter") };
    const { rerender } = render(<Picker ahead={ahead} isReady />);

    await act(async () => {});
    expect(onKey.mock.calls).toEqual([["ArrowDown"], ["ArrowUp"], ["Enter"]]);
    rerender(<Picker ahead={ahead} isReady />);
    await act(async () => {});
    expect(onKey).toHaveBeenCalledTimes(3);
  });

  it("should hold those that come before everything was looked through, behind the ones that wait already", async () => {
    const ahead: ITypedAhead = { text: "sultan", keys: pressAhead("ArrowDown") };
    const { rerender } = render(<Picker ahead={ahead} isReady={false} />);
    const field = screen.getByRole("textbox");

    await act(async () => {});

    for (const key of ["ArrowDown", "Enter", "b"]) {
      // Nothing else hears of it, and a letter is not typed.
      expect(fireEvent.keyDown(field, { key })).toBe(false);
    }

    expect(onKey).not.toHaveBeenCalled();
    rerender(<Picker ahead={ahead} isReady />);
    await act(async () => {});
    expect(onKey.mock.calls).toEqual([["ArrowDown"], ["ArrowDown"], ["Enter"], ["b"]]);
  });

  it("should press none of them once something else was typed meanwhile, or the focus went elsewhere, and none where nothing was pressed", async () => {
    const ahead: ITypedAhead = { text: "sultan", keys: pressAhead("Enter") };
    const { rerender, unmount } = render(<Picker ahead={ahead} isReady={false} />);

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "elegy" } });
    rerender(<Picker ahead={ahead} isReady />);
    await act(async () => {});
    unmount();

    const other = render(<Picker ahead={ahead} isReady={false} />);

    screen.getByRole("textbox").blur();
    other.rerender(<Picker ahead={ahead} isReady />);
    await act(async () => {});
    other.unmount();

    render(<Picker isReady />);
    await act(async () => {});
    expect(onKey).not.toHaveBeenCalled();
  });

  it("should have Escape give up on those that wait, and be for what the picker is in and not for its search", async () => {
    const onEscape = vi.fn();
    const ahead: ITypedAhead = { text: "sultan", keys: pressAhead("ArrowDown") };
    const { rerender } = render(<div onKeyDown={onEscape}><Picker ahead={ahead} isReady={false} /></div>);
    const field = screen.getByRole("textbox");

    fireEvent.keyDown(field, { key: "ArrowDown" });
    expect(onEscape).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onEscape).toHaveBeenCalledOnce();
    rerender(<div onKeyDown={onEscape}><Picker ahead={ahead} isReady /></div>);
    await act(async () => {});
    expect(onKey).not.toHaveBeenCalled();

    // With none that waits it is the search's own.
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onKey.mock.calls).toEqual([["Escape"]]);
  });
});
