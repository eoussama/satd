import type { JSX } from "react";

import type { ITypedAhead } from "../../../core/types/ahead.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MODEL_SEARCH } from "../../../core/consts/picker.const.ts";
import { useTypedAhead } from "../../../hooks/typed-ahead.hook.ts";
import { pressAhead } from "../../../test/keys.ts";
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

const onAhead = vi.fn<(ahead: ITypedAhead) => void>();

/**
 * @description
 * Read what the field told last
 *
 * @returns The text, and the keys that are held after it
 */
function told(): ReadonlyArray<string | undefined> {
  const last = onAhead.mock.lastCall?.[0];

  return [last?.text, ...last?.keys.map(({ key }) => key) ?? []];
}

describe("the search of a picker that is on its way", () => {
  beforeEach(() => {
    onAhead.mockClear();
  });

  it("should have the focus, and hold what is typed", () => {
    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole("searchbox", { name: "Search models" });

    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "sultan" } });
    expect(onAhead).toHaveBeenLastCalledWith({ text: "sultan", keys: [] });
    expect((field as HTMLInputElement).value).toBe("sultan");
  });

  it("should hold Enter for what is found, but not on nothing, and what comes after it for what has the keys then, of which no letter is typed", () => {
    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search models" });

    fireEvent.keyDown(field, { key: "Enter" });
    expect(onAhead).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "560" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(told()).toEqual(["560", "Enter"]);
    expect(field.readOnly).toBe(true);
    expect(fireEvent.keyDown(field, { key: "b" })).toBe(false);
    fireEvent.keyDown(field, { key: "Enter" });
    expect(told()).toEqual(["560", "Enter", "b", "Enter"]);
  });

  it("should hold the keys that go through what is found from the first arrow down on, and start over with another letter", () => {
    render(<Draft onAhead={onAhead} />);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search models" });

    for (const key of ["ArrowUp", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowUp"]) {
      fireEvent.keyDown(field, { key });
    }

    expect(told()).toEqual(["", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowUp"]);
    fireEvent.change(field, { target: { value: "s" } });
    expect(told()).toEqual(["s"]);
  });

  it("should forget the keys once the picker could not be loaded, those before it and those after, and keep what was typed", () => {
    render(<SearchDraft {...MODEL_SEARCH} ahead={{ text: "sultan", keys: pressAhead("Enter", "Enter") }} isFailed onChange={onAhead} />);
    expect(onAhead.mock.calls).toEqual([[{ text: "sultan", keys: [] }]]);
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
