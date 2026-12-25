import type { ICatalogModel } from "../types/index.ts";

import { EModelGroup } from "../enums/index.ts";



/**
 * @description
 * One line for each model: the number, the name people use, the name the game has, and other names
 */
const ROWS: ReadonlyArray<readonly [id: number, name: string, modelName: string, aliases?: ReadonlyArray<string>]> = [
  [321, "Dildo", "gun_dildo1", ["Regular Dildo"]],
  [322, "Dildo", "gun_dildo2", ["White Dildo"]],
  [323, "Vibrator", "gun_vibe1"],
  [324, "Vibrator", "gun_vibe2", ["Another Vibrator"]],
  [325, "Flowers", "flowera"],
  [326, "Cane", "gun_cane"],
  [327, "gun_boxwee", "gun_boxwee"],
  [328, "gun_boxbig", "gun_boxbig"],
  [330, "CJ's Phone", "cellphone"],
  [331, "Brass Knuckles", "brassknuckle"],
  [333, "Golf Club", "golfclub"],
  [334, "Nite Stick", "nitestick", ["Night Stick"]],
  [335, "Knife", "knifecur", ["Combat Knife"]],
  [336, "Baseball Bat", "bat"],
  [337, "Shovel", "shovel"],
  [338, "Pool Cue", "poolcue"],
  [339, "Katana", "katana"],
  [341, "Chainsaw", "chnsaw"],
  [342, "Grenade", "grenade", ["Frag Grenade"]],
  [343, "Teargas", "teargas", ["Tear Gas Grenade"]],
  [344, "Molotov Cocktail", "molotov"],
  [345, "missile", "missile"],
  [346, "Colt 45", "colt45", ["Colt 45 Pistol"]],
  [347, "Silenced Pistol", "silenced", ["Silenced Colt 45 Pistol"]],
  [348, "Desert Eagle", "desert_eagle"],
  [349, "Shotgun", "chromegun", ["Regular Shotgun"]],
  [350, "Sawn-off Shotgun", "sawnoff", ["Sawn-Off Shotgun"]],
  [351, "Combat Shotgun", "shotgspa", ["SPAZ-12 Shotgun"]],
  [352, "UZI", "micro_uzi", ["Mac-10 (Or Micro-UZI)"]],
  [353, "MP5", "mp5lng"],
  [354, "Hydra Flare", "flare"],
  [355, "AK-47", "ak47", ["AK47 Assault Rifle"]],
  [356, "M4", "m4", ["M4 Assault Rifle"]],
  [357, "Rifle", "cuntgun", ["Country Rifle"]],
  [358, "Sniper Rifle", "sniper"],
  [359, "Rocket Launcher", "rocketla"],
  [360, "Heat Seeker", "heatseek", ["Heat Seeking Rocket Launcher"]],
  [361, "Flamethrower", "flame"],
  [362, "Minigun", "minigun"],
  [363, "Satchel Explosives", "satchel", ["Satchel Charges"]],
  [364, "Bomb", "bomb", ["Detonator"]],
  [365, "Spray Can", "spraycan", ["Spray Paint Can"]],
  [366, "Fire Extinguisher", "fire_ex"],
  [367, "Camera", "camera"],
  [368, "Night Vision", "nvgoggles", ["Night Vision Goggles"]],
  [369, "Thermal Goggles", "irgoggles", ["Infra-Red Goggles"]],
  [370, "Jetpack", "jetpack"],
  [371, "Parachute", "gun_para"],
  [372, "TEC9", "tec9", ["Tec-9"]],
  [373, "armour", "armour"],
];

/**
 * @description
 * The 50 models from 321 to 373 that the game's data/default.ide declares: its weapons, and what is defined like them.
 * No other number of that range is a model.
 * The names are those of the page Weapon IDs of the open.mp documentation, and another name is that of its page of pickups.
 * Neither page names four of them: two boxes, a missile and body armor. Those have the name the game has for them.
 */
export const WEAPONS: ReadonlyArray<ICatalogModel> = ROWS.map(([id, name, modelName, aliases = []]) => ({ id, name, modelName, aliases, group: EModelGroup.WEAPON }));
