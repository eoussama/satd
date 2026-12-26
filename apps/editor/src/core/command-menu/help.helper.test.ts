import { afterEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { findRow } from "../../test/menu.ts";
import { REFERENCE_LINKS, REPOSITORY_URL } from "../consts/about.const.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { listHelpItems } from "./help.helper.ts";



describe("the help in the command menu", () => {
  afterEach(() => vi.restoreAllMocks());

  it("should open each page the editor leads to in a tab of its own", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    findRow(listHelpItems(), "help:repository").run?.();

    expect(open).toHaveBeenCalledWith(REPOSITORY_URL, "_blank", "noreferrer");
    expect(listHelpItems().map(item => item.title)).toEqual(expect.arrayContaining([...REFERENCE_LINKS.map(link => link.title), "Leave a tip", "Sponsor on GitHub", "MIT License"]));
  });

  it("should lead to what is said of the editor, with its version", () => {
    const about = findRow(listHelpItems(), "help:about");

    expect(about.value).toMatch(/^v\d/);

    about.run?.();

    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.ABOUT });
  });

  it("should reload into a new version only when one waits", () => {
    expect(findRow(listHelpItems(), "help:update").problem).toBe("No new version waits");

    useAppStore.getState().announce();

    expect(findRow(listHelpItems(), "help:update").problem).toBeNull();
  });
});
