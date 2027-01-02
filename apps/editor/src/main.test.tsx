import { screen } from "@testing-library/react";
import { useEffect, useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { prepareEditor } from "./core/app/start.helper.ts";



/**
 * @description
 * An editor of one button: whether it can be drawn, and what has it drawn again
 */
const editor = vi.hoisted(() => ({ isBroken: false, draw: () => {} }));

const told = vi.fn();

vi.mock("./core/app/start.helper.ts", () => ({ prepareEditor: vi.fn(async () => {}) }));

vi.mock("./components/layout/app/App.tsx", () => ({
  default: function App() {
    const [, draw] = useReducer((count: number) => count + 1, 0);

    editor.draw = draw;

    // What fails takes along what fails as it goes.
    useEffect(() => () => {
      if (editor.isBroken) {
        throw new Error("It cannot be stopped");
      }
    }, []);

    if (editor.isBroken) {
      throw new Error("It cannot be drawn");
    }

    return <button type="button">The editor</button>;
  },
}));

/**
 * @description
 * Start the editor on a page of its own, as the browser does
 *
 * @returns A promise that settles once it was started
 */
async function start(): Promise<void> {
  document.body.innerHTML = "<div id=\"root\"></div>";
  vi.resetModules();
  await import("@satd/language/english");
  await import("./main.tsx");
}

describe("the window of the editor", () => {
  beforeEach(() => {
    editor.isBroken = false;
    vi.stubGlobal("reportError", told);
    // The tools of the tests keep what is thrown from the page, for the test to have it.
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("should say that something went wrong once the editor cannot be drawn, and stay so whatever fails after that", async () => {
    await start();

    expect(await screen.findByRole("button", { name: "The editor" })).toBeDefined();

    editor.isBroken = true;
    editor.draw();

    // The browser is told of each, as it is of what nobody caught.
    await vi.waitFor(() => expect(new Set(told.mock.calls.map(([error]) => (error as Error).message))).toEqual(new Set(["It cannot be drawn", "It cannot be stopped"])), { timeout: 10_000 });

    expect((await screen.findByRole("alertdialog", { name: "Something went wrong" })).textContent).toContain("It cannot be drawn");
    expect(screen.queryByRole("button", { name: "The editor" })).toBeNull();
    expect(document.querySelectorAll("#root")).toHaveLength(1);
  });

  it("should say so in place of the mark that it loads where what it starts with fails", async () => {
    vi.mocked(prepareEditor).mockRejectedValueOnce(new Error("Nothing can be read"));
    await start();

    expect((await screen.findByRole("alertdialog", { name: "Something went wrong" })).textContent).toContain("Nothing can be read");
  });
});
