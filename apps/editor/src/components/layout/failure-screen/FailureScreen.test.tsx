import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { goOnKeeping, loadAgain, loadEmpty } from "../../../core/app/failure.helper.ts";
import { REPOSITORY_URL } from "../../../core/consts/about.const.ts";
import { workKeyboard } from "../../../core/utils/keyboard.ts";
import FailureScreen from "./FailureScreen.tsx";



vi.mock("../../../core/app/failure.helper.ts", () => ({ goOnKeeping: vi.fn(() => () => {}), loadAgain: vi.fn(async () => {}), loadEmpty: vi.fn(async () => {}) }));

describe("the screen in place of an editor that failed", () => {
  afterEach(() => {
    workKeyboard(false);
    vi.clearAllMocks();
  });

  it("should say that something went wrong and that what was saved is kept, to a screen reader with the focus", () => {
    render(<FailureScreen error={new Error("Cannot read properties of undefined")} />);

    const dialog = screen.getByRole("alertdialog", { name: "Something went wrong" });
    const said = document.getElementById(dialog.getAttribute("aria-describedby") ?? "");

    expect(said?.textContent).toBe("The editor stopped. What was saved is kept in this browser, and shows again once the page is reloaded. If that stops it again, open an empty project: yours stays on its tab.");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(screen.getByText("Cannot read properties of undefined")).toBeDefined();
  });

  it("should reload the page from the button that has the focus, and link to where the About section does", () => {
    render(<FailureScreen error="Out of memory" />);

    const button = screen.getByRole("button", { name: "Reload" });

    expect(document.activeElement).toBe(button);
    expect(screen.getByText("Out of memory")).toBeDefined();
    expect(screen.getByRole("link", { name: "Report it on GitHub" }).getAttribute("href")).toBe(REPOSITORY_URL);
    expect(loadAgain).not.toHaveBeenCalled();

    fireEvent.click(button);

    expect(loadAgain).toHaveBeenCalledOnce();
  });

  it("should have a way out of a project that stops the editor every time", () => {
    render(<FailureScreen error={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Open an empty project" }));

    expect(loadEmpty).toHaveBeenCalledOnce();
    expect(loadAgain).not.toHaveBeenCalled();
  });

  it("should go on keeping the projects for as long as it shows", () => {
    const stop = vi.fn();

    vi.mocked(goOnKeeping).mockReturnValueOnce(stop);

    const { unmount } = render(<FailureScreen error={null} />);

    expect(goOnKeeping).toHaveBeenCalledOnce();
    expect(stop).not.toHaveBeenCalled();

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });

  it("should frame what the Tab key goes to, and what has the focus for whoever worked with the keys already", () => {
    const { unmount } = render(<FailureScreen error={null} />);

    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(false);

    fireEvent.keyDown(document.activeElement!, { key: "Tab" });

    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(true);

    unmount();
    render(<FailureScreen error={null} />);

    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(true);
  });
});
