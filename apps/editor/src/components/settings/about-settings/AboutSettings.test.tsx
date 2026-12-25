import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EOfflineStatus } from "../../../core/enums/offline-status.enum.ts";
import { useAppStore } from "../../../state/app.state.ts";
import AboutSettings from "./AboutSettings.tsx";



describe("the about section of the settings", () => {
  it("should say what the editor is, and its version", () => {
    render(<AboutSettings />);

    expect(screen.getByText("San Andreas Textdraw Editor")).toBeDefined();
    expect(screen.getByText(__APP_VERSION__)).toBeDefined();
  });

  it("should link to the license, the repository, the two ways to support the author and the three references, each in a tab of its own", () => {
    render(<AboutSettings />);

    const links = screen.getAllByRole<HTMLAnchorElement>("link");

    expect(links.map(link => [link.textContent, link.href])).toEqual([
      ["MIT License", "https://github.com/eoussama/satd/blob/master/LICENSE"],
      ["Repository", "https://github.com/eoussama/satd"],
      ["Leave a tip", "https://to.ouss.es/tip"],
      ["Sponsor on GitHub", "https://github.com/sponsors/eoussama"],
      ["How the game draws a TextDraw", "https://github.com/eoussama/satd/blob/master/docs/rendering.md"],
      ["TextDraws from the script's side", "https://github.com/eoussama/satd/blob/master/docs/scripting.md"],
      ["The game files the editor reads", "https://github.com/eoussama/satd/blob/master/docs/assets.md"],
    ]);
    expect(links.every(link => link.target === "_blank" && link.rel === "noreferrer")).toBe(true);
  });

  it("should say that it ships nothing of the game's, and reads the user's own files in the browser", () => {
    render(<AboutSettings />);

    expect(screen.getByText(/SATD ships nothing of the game's\./)).toBeDefined();
    expect(screen.getByText(/it reads from your own copy of the game's files, in your browser/)).toBeDefined();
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
