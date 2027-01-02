import type { ITemplate } from "../types/index.ts";

import { DIALOG_SHEET } from "./dialog.const.ts";
import { INVENTORY_SHEET } from "./inventory.const.ts";
import { LOGIN_SHEET } from "./login.const.ts";
import { PHONE_SHEET } from "./phone.const.ts";
import { SCOREBOARD_SHEET } from "./scoreboard.const.ts";
import { SHOP_SHEET } from "./shop.const.ts";
import { SPEEDOMETER_SHEET } from "./speedometer.const.ts";
import { STATS_SHEET } from "./stats.const.ts";



/**
 * @description
 * The name of the color of a template that it is offered in others of, in its palette
 */
export const ACCENT = "accent";

/**
 * @description
 * The screens a project can begin with, in the order they are offered
 */
export const TEMPLATES: ReadonlyArray<ITemplate> = [
  { id: "login", sheet: LOGIN_SHEET, colors: [0x3D8BFFFF, 0x8B6CF0FF, 0x2FA56BFF], scene: "san-fierro", functionName: "Login" },
  { id: "shop", sheet: SHOP_SHEET, colors: [0xF2C14EFF, 0x5AA2FFFF, 0x58D093FF], scene: "las-venturas", functionName: "Shop" },
  { id: "inventory", sheet: INVENTORY_SHEET, colors: [0x58D093FF, 0xF2C14EFF, 0x5AA2FFFF], scene: "desert", functionName: "Inventory" },
  { id: "speedometer", sheet: SPEEDOMETER_SHEET, colors: [0xFF7A45FF, 0x5AA2FFFF, 0x58D093FF], scene: "san-fierro", functionName: "Speedometer" },
  { id: "stats", sheet: STATS_SHEET, colors: [0xA78BFAFF, 0xF2C14EFF, 0x5AA2FFFF], scene: "los-santos", functionName: "Stats" },
  { id: "scoreboard", sheet: SCOREBOARD_SHEET, colors: [0x3D8BFFFF, 0x8B6CF0FF, 0x2FA56BFF], scene: "las-venturas", functionName: "Scoreboard" },
  { id: "dialog", sheet: DIALOG_SHEET, colors: [0xF08A5DFF, 0xF2C14EFF, 0x58D093FF], scene: "desert", functionName: "Talk" },
  { id: "phone", sheet: PHONE_SHEET, colors: [0x58D093FF, 0xF2C14EFF, 0x5AA2FFFF], scene: "san-fierro", functionName: "Phone" },
];
