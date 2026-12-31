import type { JSX } from "react";

import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";

import { useHalvesStore } from "../state/halves.state.ts";
import { useKeptTop } from "./kept-top.hook.ts";



/**
 * @description
 * Something that scrolls, under a name
 *
 * @param props - The props
 * @param props.name - The name
 * @returns The rendered thing
 */
function Scroller(props: { readonly name: string }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  return <div ref={useKeptTop(props.name, ref)} data-testid={props.name} />;
}

describe("keeping where something in the side panel was scrolled to", () => {
  it("should scroll it there as it is shown again, and nothing else", () => {
    const { rerender } = render(<Scroller key="a" name="fields" />);

    expect(screen.getByTestId("fields").scrollTop).toBe(0);

    screen.getByTestId("fields").scrollTop = 140;
    rerender(<Scroller key="b" name="rows" />);

    expect(screen.getByTestId("rows").scrollTop).toBe(0);

    rerender(<Scroller key="c" name="fields" />);

    expect(screen.getByTestId("fields").scrollTop).toBe(140);
    expect(useHalvesStore.getState().tops).toEqual(new Map([["fields", 140]]));
  });

  it("should forget it once it is scrolled back to the top", () => {
    const { rerender } = render(<Scroller key="a" name="fields" />);

    screen.getByTestId("fields").scrollTop = 140;
    rerender(<Scroller key="b" name="fields" />);
    screen.getByTestId("fields").scrollTop = 0;
    rerender(<Scroller key="c" name="fields" />);

    expect(screen.getByTestId("fields").scrollTop).toBe(0);
  });
});
