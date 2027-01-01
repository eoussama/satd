import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import { recordToasts } from "../../../test/toasts.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import SupportMenu from "./SupportMenu.tsx";



describe("the menu of the ways to support the author", () => {
  beforeEach(() => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Document</DropdownMenuTrigger>

        <DropdownMenuContent>
          <SupportMenu />
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Document" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Support SATD" }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should link to a tip and to a sponsorship, each in a tab of its own", () => {
    const links = ["Leave a tip", "Sponsor on GitHub"].map(name => screen.getByRole<HTMLAnchorElement>("menuitem", { name }));

    expect(links.map(link => link.href)).toEqual(["https://to.ouss.es/tip", "https://github.com/sponsors/eoussama"]);
    expect(links.every(link => link.target === "_blank" && link.rel === "noreferrer")).toBe(true);
  });

  it("should close with what it is in once one of them is picked", async () => {
    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole("menuitem", { name: "Leave a tip" }));

    await vi.waitFor(() => expect(screen.queryAllByRole("menu")).toEqual([]));
  });

  it("should have it noted that somebody went to leave a tip, who is not reminded of it then", () => {
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole("menuitem", { name: "Leave a tip" }));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");
  });

  it("should open nothing with no network, and say why", () => {
    const recording = recordToasts();
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });

    vi.stubGlobal("navigator", { onLine: false });
    fireEvent(screen.getByRole("menuitem", { name: "Sponsor on GitHub" }), event);

    expect(event.defaultPrevented).toBe(true);
    expect(recording.toasts).toHaveLength(1);

    recording.stop();
  });
});
