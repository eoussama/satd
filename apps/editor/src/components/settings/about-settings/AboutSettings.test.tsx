import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import { EOfflineStatus } from "../../../core/enums/offline-status.enum.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { recordToasts } from "../../../test/toasts.ts";
import AboutSettings from "./AboutSettings.tsx";



vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

describe("the about section of the settings", () => {
  it("should say what the editor is, and its version", () => {
    render(<AboutSettings />);

    expect(screen.getByText("San Andreas Textdraw Editor")).toBeDefined();
    expect(screen.getByText(__APP_VERSION__)).toBeDefined();
  });

  it("should link to the license, who made the backgrounds, the repository, the two ways to support the author and the four references, each in a tab of its own", () => {
    render(<AboutSettings />);

    const links = screen.getAllByRole<HTMLAnchorElement>("link");

    expect(links.map(link => [link.textContent, link.href])).toEqual([
      ["MIT License", "https://github.com/eoussama/satd/blob/master/LICENSE"],
      ["Who made them", "https://github.com/eoussama/satd/tree/master/apps/editor/public/backgrounds"],
      ["Repository", "https://github.com/eoussama/satd"],
      ["Leave a tip", "https://to.ouss.es/tip"],
      ["Sponsor on GitHub", "https://github.com/sponsors/eoussama"],
      ["How the game draws a TextDraw", "https://github.com/eoussama/satd/blob/master/docs/rendering.md"],
      ["TextDraws from the script's side", "https://github.com/eoussama/satd/blob/master/docs/scripting.md"],
      ["The game files the editor reads", "https://github.com/eoussama/satd/blob/master/docs/assets.md"],
      ["TextDraws written as text", "https://github.com/eoussama/satd/blob/master/docs/dsl.md"],
    ]);
    expect(links.every(link => link.target === "_blank" && link.rel === "noreferrer")).toBe(true);
  });

  it("should have it noted that somebody went to leave a tip, who is not reminded of it then", () => {
    render(<AboutSettings />);
    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole("link", { name: "Leave a tip" }));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");
  });

  it("should open none of its links with no network, and say why for the one that is asked for", () => {
    const recording = recordToasts();

    vi.stubGlobal("navigator", { onLine: false });
    render(<AboutSettings />);

    const opened = screen.getAllByRole("link").map(link => fireEvent.click(link));

    expect(opened).toEqual(Array.from({ length: 9 }).fill(false));
    expect(recording.toasts).toHaveLength(9);
    expect(recording.toasts[0]?.description).toBe("This opens on the web, and there is no network");

    recording.stop();
    vi.unstubAllGlobals();
  });

  it("should lead to the notices of the work of others in the editor that is built, which is what has them", () => {
    render(<AboutSettings />);

    expect(screen.queryByRole("link", { name: "Third-party notices" })).toBeNull();

    vi.stubEnv("PROD", true);
    render(<AboutSettings />);

    expect(screen.getByRole("link", { name: "Third-party notices" }).getAttribute("href")).toBe("./notices.txt");

    vi.unstubAllEnvs();
  });

  it("should say that it ships no file of the game, whose the backgrounds are, and that it reads the user's own files in the browser", () => {
    render(<AboutSettings />);

    expect(screen.getByText(/SATD ships no file of the game\./)).toBeDefined();
    expect(screen.getByText(/it reads from your own copy of the game's files, in your browser/)).toBeDefined();
    expect(screen.getByText(/What they show belongs to Rockstar Games.*not under its license/)).toBeDefined();
    expect(screen.getByRole("link", { name: "Who made them" }).getAttribute("href")).toBe("https://github.com/eoussama/satd/tree/master/apps/editor/public/backgrounds");
  });

  it("should say how the editor stands as an app once something is known of it, before what it says of the game's files", () => {
    render(<AboutSettings />);

    expect(screen.getAllByRole("region").map(region => region.querySelector("h3")?.textContent)).toEqual(["The game's files", "Source", "Support", "References"]);

    act(() => useAppStore.getState().report(EOfflineStatus.READY));

    expect(screen.getAllByRole("region").map(region => region.querySelector("h3")?.textContent)).toEqual(["The app", "The game's files", "Source", "Support", "References"]);
    expect(screen.getByText(/^SATD works with no network\./)).toBeDefined();
  });

  it("should offer nothing to read the game's files with yet", () => {
    render(<AboutSettings />);

    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(document.querySelector("input")).toBeNull();
  });
});
