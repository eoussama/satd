import type { IToastRecording } from "../../../test/toasts.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import { recordToasts } from "../../../test/toasts.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import TipButton from "./TipButton.tsx";



let recording: IToastRecording;

describe("the tip button", () => {
  beforeEach(() => {
    recording = recordToasts();
    render(<TooltipProvider><TipButton /></TooltipProvider>);
  });

  afterEach(() => {
    recording.stop();
    vi.unstubAllGlobals();
  });

  it("should be a link to where a tip is left, in a tab of its own, which the Tab key reaches in every browser", () => {
    const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Leave a tip" });

    expect([link.href, link.target, link.tabIndex]).toEqual(["https://to.ouss.es/tip", "_blank", 0]);
    expect(link.getAttribute("tabindex")).toBe("0");
  });

  it("should have it noted that somebody went to leave a tip, who is not reminded of it then", () => {
    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole("link"));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");
  });

  it("should say what it is for in a tooltip, which has the words where it is an icon alone", async () => {
    fireEvent.mouseEnter(screen.getByRole("link"));
    fireEvent.mouseMove(screen.getByRole("link"));

    expect(await screen.findByText("Leave a tip to support SATD")).toBeDefined();
  });

  it("should open nothing with no network, and say why", () => {
    vi.stubGlobal("navigator", { onLine: false });

    expect(fireEvent.click(screen.getByRole("link"))).toBe(false);
    expect(recording.toasts.map(toast => toast.description)).toEqual(["This opens on the web, and there is no network"]);
  });
});
