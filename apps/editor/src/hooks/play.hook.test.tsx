import type { JSX } from "react";

import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";

import { usePlay } from "./play.hook.ts";



/**
 * @description
 * The elements the hook runs the preview in
 *
 * @returns The rendered elements
 */
function Probe(): JSX.Element {
  const { roomRef, boardRef, hostRef } = usePlay();

  return <div ref={roomRef}><div ref={boardRef}><div ref={hostRef} data-testid="host" /></div></div>;
}

describe("usePlay", () => {
  it("should paint the screen in the element for as long as it is there, once however often the effect runs", () => {
    const { unmount } = render(<StrictMode><Probe /></StrictMode>);
    const host = screen.getByTestId("host");

    expect([...host.querySelectorAll("canvas")].map(canvas => canvas.dataset.layer)).toEqual(["ground", "lines", "client"]);

    unmount();

    expect(host.querySelectorAll("canvas")).toHaveLength(0);
  });
});
