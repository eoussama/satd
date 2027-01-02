import type { TColor } from "@satd/model";
import type { TTemplateId } from "@satd/template";

import type { ITemplateWords } from "../types/template.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * What each template is called and what is said of it, by its id
 */
export const TEMPLATE_WORDS: Readonly<Record<TTemplateId, ITemplateWords>> = {
  login: { title: t("template.login"), note: t("template.logInOrCreateAnAccount") },
  shop: { title: t("template.shop"), note: t("template.aListDetailsAndAPrice") },
  inventory: { title: t("template.inventory"), note: t("template.slotsToUseGiveAndDrop") },
  speedometer: { title: t("template.speedometer"), note: t("template.speedGearFuelAndEngine") },
  stats: { title: t("template.playerStats"), note: t("template.needsLevelAndMoney") },
  scoreboard: { title: t("template.scoreboard"), note: t("template.playersInPagesWithPing") },
  dialog: { title: t("template.dialog"), note: t("template.somebodyTalksYouAnswer") },
  phone: { title: t("template.phone"), note: t("template.nineAppsAndAClock") },
};

/**
 * @description
 * What the colors the templates are offered in are called
 */
export const TEMPLATE_COLORS: ReadonlyMap<TColor, string> = new Map([
  [0x3D8BFFFF, t("words.blue")],
  [0x5AA2FFFF, t("words.blue")],
  [0x8B6CF0FF, t("template.violet")],
  [0xA78BFAFF, t("template.violet")],
  [0x2FA56BFF, t("words.green")],
  [0x58D093FF, t("words.green")],
  [0xF2C14EFF, t("template.gold")],
  [0xFF7A45FF, t("template.orange")],
  [0xF08A5DFF, t("template.orange")],
]);
