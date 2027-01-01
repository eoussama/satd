import type { IMenuItem } from "../types/menu.type.ts";

import { useAppStore } from "../../state/app.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { openPage } from "../app/link.helper.ts";
import { reloadIntoUpdate } from "../app/worker.helper.ts";
import { LICENSE_NAME, LICENSE_URL, REPOSITORY_URL, SPONSOR_URL, TIP_URL } from "../consts/about.const.ts";
import { REFERENCE_LINKS } from "../consts/reference.const.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { leaveTip } from "../support/tip.helper.ts";



/**
 * @description
 * What everything that is told of the editor has in the menu
 */
const ABOUT = { group: EMenuGroup.HELP, place: "Settings, About" } as const;

/**
 * @description
 * The pages on the web the editor leads to, each opened in a tab of its own
 */
const PAGES: ReadonlyArray<Omit<IMenuItem, "group"> & { readonly url: string }> = [
  ...REFERENCE_LINKS.map(({ title, hint, url }) => ({ id: `help:${url.slice(url.lastIndexOf("/") + 1)}`, title, words: `help, documentation, docs, reference, manual, ${hint.replaceAll(",", " ")}`, url })),
  { id: "help:repository", title: "Repository", words: "source code, github, report a bug, issues", url: REPOSITORY_URL },
  { id: "help:license", title: LICENSE_NAME, words: "license, copyright", url: LICENSE_URL },
  { id: "help:tip", title: "Leave a tip", words: "support, donate, coffee", url: TIP_URL, run: leaveTip },
  { id: "help:sponsor", title: "Sponsor on GitHub", words: "support, donate, heart", url: SPONSOR_URL },
];

/**
 * @description
 * List what there is to read of the editor, the ways to support it, and the new version of it when one waits
 *
 * @returns The items
 */
export function listHelpItems(): ReadonlyArray<IMenuItem> {
  return [
    ...PAGES.map(({ url, run = () => void openPage(url), ...page }): IMenuItem => ({ ...ABOUT, ...page, value: "Opens on the web", run })),
    {
      ...ABOUT,
      id: "help:about",
      title: "About SATD",
      words: "version, what is new, San Andreas Textdraw Editor",
      value: `v${__APP_VERSION__}`,
      run: () => useDialogStore.getState().openSettings(ESettingsSection.ABOUT),
    },
    {
      ...ABOUT,
      id: "help:update",
      title: "Reload into the new version",
      words: "update, upgrade, refresh",
      problem: useAppStore.getState().update ? null : "No new version waits",
      run: () => void reloadIntoUpdate(),
    },
  ];
}
