import type { JSX } from "react";

import type { ITypedAhead } from "../../../core/types/ahead.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MODEL_SEARCH } from "../../../core/consts/picker.const.ts";
import { useTypedAhead } from "../../../hooks/typed-ahead.hook.ts";
import SearchDraft from "./SearchDraft.tsx";



/**
 * @description
 * The field in the place of a picker, with what is typed in it kept
 *
 * @param props - What hears of what is typed
 * @param props.onAhead - Called with each
 * @returns The rendered field
 */
function Draft(props: { readonly onAhead: (ahead: ITypedAhead) => void }): JSX.Element {
  const [ahead, setAhead] = useTypedAhead(1);

  return (
    <SearchDraft
      {...MODEL_SEARCH}
      ahead={ahead}
      onChange={(next) => {
        props.onAhead(next);
        setAhead(next);
      }}
    />
  );
}

describe("the search of a picker that is on its way", () => {
  it("should have the focus, and hold what is typed", () => {
    const onAhead = vi.fn();

    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole("searchbox", { name: "Search models" });

    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "sultan" } });
    expect(onAhead).toHaveBeenLastCalledWith({ text: "sultan", rows: 0, isEntered: false });
    expect((field as HTMLInputElement).value).toBe("sultan");
  });

  it("should keep Enter for what is found, but not on nothing, and take no more letters after it", () => {
    const onAhead = vi.fn();

    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search models" });

    fireEvent.keyDown(field, { key: "Enter" });
    expect(onAhead).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "560" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onAhead).toHaveBeenLastCalledWith({ text: "560", rows: 0, isEntered: true });
    expect(field.readOnly).toBe(true);
  });

  it("should count the arrows that go through what is found, never above the field, and start over with another letter", () => {
    const onAhead = vi.fn();

    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search models" });

    for (const key of ["ArrowUp", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp"]) {
      fireEvent.keyDown(field, { key });
    }

    expect(onAhead).toHaveBeenLastCalledWith({ text: "", rows: 2, isEntered: false });
    fireEvent.change(field, { target: { value: "s" } });
    expect(onAhead).toHaveBeenLastCalledWith({ text: "s", rows: 0, isEntered: false });
    fireEvent.keyDown(field, { key: "ArrowDown" });
    fireEvent.keyDown(field, { key: "Enter" });
    fireEvent.keyDown(field, { key: "ArrowDown" });
    expect(onAhead).toHaveBeenLastCalledWith({ text: "s", rows: 1, isEntered: true });
  });

  it("should forget the keys once the picker could not be loaded, those before it and those after, and keep what was typed", () => {
    const onAhead = vi.fn();

    render(<SearchDraft {...MODEL_SEARCH} ahead={{ text: "sultan", rows: 0, isEntered: true }} isFailed onChange={onAhead} />);
    expect(onAhead.mock.calls).toEqual([[{ text: "sultan", rows: 0, isEntered: false }]]);
  });

  it("should be cleared by one Escape, and leave the next to what it is in", () => {
    const onEscape = vi.fn();

    render(<div onKeyDown={onEscape}><Draft onAhead={vi.fn()} /></div>);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search models" });

    fireEvent.change(field, { target: { value: "sul" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(field.value).toBe("");
    expect(onEscape).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onEscape).toHaveBeenCalledOnce();
  });
});
