import type { ICatalogModel } from "../types/index.ts";

import { EModelGroup } from "../enums/index.ts";



/**
 * @description
 * One line for each model: the number, the name people use, the name the game has, and other names
 */
const ROWS: ReadonlyArray<readonly [id: number, name: string, modelName: string, aliases?: ReadonlyArray<string>]> = [
  [954, "Horse shoe", "cj_horse_shoe"],
  [955, "Sprunk vending machine", "cj_ext_sprunk"],
  [956, "Candy vending machine", "cj_ext_candy"],
  [1209, "Soda vending machine", "vendmach"],
  [1210, "Briefcase", "briefcase"],
  [1212, "Money", "money"],
  [1213, "Landmine", "mine"],
  [1239, "Information", "info"],
  [1240, "Heart", "health"],
  [1241, "Pill", "adrenaline"],
  [1242, "Body armour", "bodyarmour"],
  [1247, "Star", "bribe"],
  [1248, "GTA III logo", "bonus"],
  [1252, "Barrel explosion", "barrelexpos"],
  [1254, "Skull", "killfrenzy"],
  [1272, "House (blue)", "property_locked"],
  [1273, "House (green)", "property_fsale"],
  [1274, "Dollar", "bigdollar"],
  [1275, "Shirt", "clothesp"],
  [1276, "Tiki", "package1"],
  [1277, "Save disk", "pickupsave"],
  [1279, "Craig package", "craigpackage"],
  [1302, "Soda vending machine", "vendmachfd"],
  [1310, "Parachute", "pikupparachute"],
  [1313, "Double skull (kill frenzy rampage)", "killfrenzy2plyr"],
  [1314, "Two-player", "twoplayer"],
  [1318, "Arrow", "arrow"],
  [1550, "Money bag", "cj_money_bag"],
  [1575, "Drug package (white)", "drug_white"],
  [1576, "Drug package (orange)", "drug_orange"],
  [1577, "Drug package (yellow)", "drug_yellow"],
  [1578, "Drug package (green)", "drug_green"],
  [1579, "Drug package (blue)", "drug_blue"],
  [1580, "Drug package (red)", "drug_red"],
  [1581, "Keycard", "keycard"],
  [1582, "Pizza box", "pizzabox"],
  [1636, "RC bomb", "rcbomb"],
  [1650, "Petrol can", "petrolcanm"],
  [1654, "Dynamite", "dynamite"],
  [1775, "Sprunk vending machine", "cj_sprunk1"],
  [1776, "Candy vending machine", "cj_candyvendor"],
  [1977, "Vending machine", "vendin3"],
  [2057, "Flame tins", "flame_tins"],
  [2060, "Sandbag", "cj_sandbag"],
  [2061, "Shells", "cj_shells1"],
  [2690, "Fire extinguisher", "cj_fire_ext"],
  [2710, "Hand watch", "watch_pickup"],
];

/**
 * @description
 * The objects of the game that the open.mp documentation has a name for: those its page Pickup IDs lists because they are
 * of a good size for a pickup, and the vending machines of its page Vending Machines, in the order of their numbers.
 * The names the game has are those of its definition files. The game has some 14,000 objects more, which go by
 * the names of its definition files alone: a list of those comes from the player's own files.
 */
export const NAMED_OBJECTS: ReadonlyArray<ICatalogModel> = ROWS.map(([id, name, modelName, aliases = []]) => ({ id, name, modelName, aliases, group: EModelGroup.OBJECT }));
