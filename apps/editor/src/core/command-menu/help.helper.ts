import type { THelpKind } from "../enums/help-kind.enum.ts";

import type { IMenuItem } from "../types/menu.type.ts";
import { t } from "@satd/language";
import { useAppStore } from "../../state/app.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useHelpStore } from "../../state/help.state.ts";
import { openPage } from "../app/link.helper.ts";
import { reloadIntoUpdate } from "../app/worker.helper.ts";
import { LICENSE_NAME, LICENSE_URL, REPOSITORY_URL, SPONSOR_URL, TIP_URL } from "../consts/about.const.ts";
import { HELP_ENTRIES } from "../consts/help-entry.const.ts";
import { REFERENCE_LINKS } from "../consts/reference.const.ts";
import { EHelpKind } from "../enums/help-kind.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { leaveTip } from "../support/tip.helper.ts";



/**
 * @description
 * What everything that is told of the editor has in the menu
 */
const ABOUT = { group: EMenuGroup.HELP, place: t("commandMenu.help.settingsAbout") } as const;

/**
 * @description
 * The pages on the web the editor leads to, each opened in a tab of its own
 */
const PAGES: ReadonlyArray<Omit<IMenuItem, "group"> & { readonly url: string }> = [
  ...REFERENCE_LINKS.map(({ title, hint, url }) => ({ id: `help:${url.slice(url.lastIndexOf("/") + 1)}`, title, words: `${t("commandMenu.helpDocumentation")}, ${hint.replaceAll(",", " ")}`, url })),
  { id: "help:repository", title: t("common.repository"), words: t("commandMenu.sourceCodeGithubReportABugIssues"), url: REPOSITORY_URL },
  { id: "help:license", title: LICENSE_NAME, words: t("commandMenu.help.licenseCopyright"), url: LICENSE_URL },
  { id: "help:tip", title: t("common.leaveATip"), words: t("commandMenu.supportDonateCoffee"), url: TIP_URL, run: leaveTip },
  { id: "help:sponsor", title: t("common.sponsorOnGithub"), words: t("commandMenu.supportDonateHeart"), url: SPONSOR_URL },
];

/**
 * @description
 * What each kind of thing in the help is called where one of them is listed
 */
const HELP_KINDS: Readonly<Record<THelpKind, string>> = {
  [EHelpKind.TUTORIAL]: t("help.tutorials"),
  [EHelpKind.GUIDE]: t("help.guides"),
  [EHelpKind.QUESTION]: t("help.questions"),
};

/**
 * @description
 * List what there is to read in the help and of the editor, the ways to support it, and the new version of it when one waits
 *
 * @returns The items
 */
export function listHelpItems(): ReadonlyArray<IMenuItem> {
  return [
    ...HELP_ENTRIES.map(({ id, kind, title }): IMenuItem => ({ ...ABOUT, id: `help:${id}`, title, value: HELP_KINDS[kind], run: () => useHelpStore.getState().open(id) })),
    ...PAGES.map(({ url, run = () => void openPage(url), ...page }): IMenuItem => ({ ...ABOUT, ...page, value: t("commandMenu.opensOnTheWeb"), run })),
    {
      ...ABOUT,
      id: "help:about",
      title: t("commandMenu.help.aboutSatd"),
      words: t("commandMenu.versionWhatIsNewSanAndreasTextdraw"),
      value: `v${__APP_VERSION__}`,
      run: () => useDialogStore.getState().openSettings(ESettingsSection.ABOUT),
    },
    {
      ...ABOUT,
      id: "help:update",
      title: t("common.reloadIntoTheNewVersion"),
      words: t("commandMenu.updateUpgradeRefresh"),
      problem: useAppStore.getState().update ? null : t("commandMenu.noNewVersionWaits"),
      run: () => void reloadIntoUpdate(),
    },
  ];
}
