import type { ISpriteLibrary } from "../types/index.ts";

import { ESpriteSource } from "../enums/index.ts";



/**
 * @description
 * The libraries of the weapon icons, each with its one texture, in the order of the weapons.
 * They are those the page TextDraw Sprites of the open.mp documentation lists. Each is the texture dictionary of the weapon's model, in an archive of the game,
 * which the game has in memory only while something uses the model. So such an icon shows to a player who carries
 * the weapon, and may not show to another.
 * The client looks a library up by the first 10 characters of its name, which finds neither brassknuckle nor desert_eagle.
 * See "How the client finds a library" in docs/assets.md.
 */
export const WEAPON_ICONS: ReadonlyArray<ISpriteLibrary> = [
  { name: "brassknuckle", source: ESpriteSource.WEAPON, textures: ["BRASSKNUCKLEicon"] },
  { name: "golfclub", source: ESpriteSource.WEAPON, textures: ["golfclubicon"] },
  { name: "nitestick", source: ESpriteSource.WEAPON, textures: ["nitestickicon"] },
  { name: "knifecur", source: ESpriteSource.WEAPON, textures: ["knifecuricon"] },
  { name: "bat", source: ESpriteSource.WEAPON, textures: ["baticon"] },
  { name: "shovel", source: ESpriteSource.WEAPON, textures: ["shovelicon"] },
  { name: "poolcue", source: ESpriteSource.WEAPON, textures: ["poolcueicon"] },
  { name: "katana", source: ESpriteSource.WEAPON, textures: ["katanaicon"] },
  { name: "chnsaw", source: ESpriteSource.WEAPON, textures: ["chnsawicon"] },
  { name: "gun_dildo1", source: ESpriteSource.WEAPON, textures: ["gun_dildo1icon"] },
  { name: "gun_dildo2", source: ESpriteSource.WEAPON, textures: ["gun_dildo2icon"] },
  { name: "gun_vibe1", source: ESpriteSource.WEAPON, textures: ["gun_vibe1icon"] },
  { name: "gun_vibe2", source: ESpriteSource.WEAPON, textures: ["gun_vibe2icon"] },
  { name: "flowera", source: ESpriteSource.WEAPON, textures: ["floweraicon"] },
  { name: "gun_cane", source: ESpriteSource.WEAPON, textures: ["gun_caneicon"] },
  { name: "grenade", source: ESpriteSource.WEAPON, textures: ["grenadeicon"] },
  { name: "teargas", source: ESpriteSource.WEAPON, textures: ["TearGasicon"] },
  { name: "molotov", source: ESpriteSource.WEAPON, textures: ["molotovicon"] },
  { name: "colt45", source: ESpriteSource.WEAPON, textures: ["colt45icon"] },
  { name: "silenced", source: ESpriteSource.WEAPON, textures: ["silencedicon"] },
  { name: "desert_eagle", source: ESpriteSource.WEAPON, textures: ["desert_eagleicon"] },
  { name: "chromegun", source: ESpriteSource.WEAPON, textures: ["chromegunicon"] },
  { name: "sawnoff", source: ESpriteSource.WEAPON, textures: ["sawnofficon"] },
  { name: "shotgspa", source: ESpriteSource.WEAPON, textures: ["shotgspaicon"] },
  { name: "micro_uzi", source: ESpriteSource.WEAPON, textures: ["micro_uziicon"] },
  { name: "mp5lng", source: ESpriteSource.WEAPON, textures: ["mp5lngicon"] },
  { name: "ak47", source: ESpriteSource.WEAPON, textures: ["ak47icon"] },
  { name: "m4", source: ESpriteSource.WEAPON, textures: ["M4icon"] },
  { name: "tec9", source: ESpriteSource.WEAPON, textures: ["tec9icon"] },
  { name: "cuntgun", source: ESpriteSource.WEAPON, textures: ["cuntgunicon"] },
  { name: "sniper", source: ESpriteSource.WEAPON, textures: ["SNIPERicon"] },
  { name: "rocketla", source: ESpriteSource.WEAPON, textures: ["rocketlaicon"] },
  { name: "heatseek", source: ESpriteSource.WEAPON, textures: ["heatseekicon"] },
  { name: "flame", source: ESpriteSource.WEAPON, textures: ["flameicon"] },
  { name: "minigun", source: ESpriteSource.WEAPON, textures: ["minigunicon"] },
  { name: "satchel", source: ESpriteSource.WEAPON, textures: ["satchelicon"] },
  { name: "bomb", source: ESpriteSource.WEAPON, textures: ["bombicon"] },
  { name: "spraycan", source: ESpriteSource.WEAPON, textures: ["SPRAYCANicon"] },
  { name: "fire_ex", source: ESpriteSource.WEAPON, textures: ["fire_exicon"] },
  { name: "camera", source: ESpriteSource.WEAPON, textures: ["Cameraicon"] },
  { name: "nvgoggles", source: ESpriteSource.WEAPON, textures: ["nvgogglesicon"] },
  { name: "irgoggles", source: ESpriteSource.WEAPON, textures: ["irgogglesicon"] },
  { name: "gun_para", source: ESpriteSource.WEAPON, textures: ["gun_paraIcon"] },
  { name: "cellphone", source: ESpriteSource.WEAPON, textures: ["cellphoneicon"] },
  { name: "jetpack", source: ESpriteSource.WEAPON, textures: ["jetpackicon"] },
  { name: "skateboard", source: ESpriteSource.WEAPON, textures: ["skateboardIcon"] },
];
