import type { ISpriteLibrary } from "../types/index.ts";

import { ESpriteSource } from "../enums/index.ts";



/**
 * @description
 * The sprite libraries a TextDraw can use on any player's game, each with its textures, in the order of their names.
 * They are those the page TextDraw Sprites of the open.mp documentation lists, with its spelling, and two it leaves out:
 * LD_SPAC, whose white is the plain rectangle the open.mp library recommends, and particle. The names of the textures
 * of those two were read in the stock files of the game.
 * The page is shorter than the files: it has 7 of the 61 textures of LD_POKE, whose cards it leaves out, and lacks 17 of eight other libraries.
 * Those are here by the names they have in the stock files of the game, the ones of LD_DUAL as two other tools read them there.
 * What a player has changed in their own folder no list can know, so the libraries of that folder are the better list where there is one. The page names the one texture of splash1 and of splash2
 * after a texture of samaps, under pictures that say otherwise. It is splash1 and splash2.
 */
export const SPRITE_LIBRARIES: ReadonlyArray<ISpriteLibrary> = [
  { name: "fonts", source: ESpriteSource.GAME, textures: ["font1", "font2"] },
  { name: "hud", source: ESpriteSource.GAME, textures: ["arrow", "fist", "radardisc", "radarRingPlane", "radar_airYard", "radar_ammugun", "radar_barbers", "radar_BIGSMOKE", "radar_boatyard", "radar_bulldozer", "radar_burgerShot", "radar_cash", "radar_CATALINAPINK", "radar_centre", "radar_CESARVIAPANDO", "radar_chicken", "radar_CJ", "radar_CRASH1", "radar_dateDisco", "radar_dateDrink", "radar_dateFood", "radar_diner", "radar_emmetGun", "radar_enemyAttack", "radar_fire", "radar_Flag", "radar_gangB", "radar_gangG", "radar_gangN", "radar_gangP", "radar_gangY", "radar_girlfriend", "radar_gym", "radar_hostpital", "radar_impound", "radar_light", "radar_LocoSyndicate", "radar_MADDOG", "radar_mafiaCasino", "radar_MCSTRAP", "radar_modGarage", "radar_north", "radar_OGLOC", "radar_pizza", "radar_police", "radar_propertyG", "radar_propertyR", "radar_qmark", "radar_race", "radar_runway", "radar_RYDER", "radar_saveGame", "radar_school", "radar_spray", "radar_SWEET", "radar_tattoo", "radar_THETRUTH", "radar_TORENO", "radar_TorenoRanch", "radar_triads", "radar_triadsCasino", "radar_truck", "radar_tshirt", "radar_waypoint", "radar_WOOZIE", "radar_ZERO", "siteM16", "siterocket", "skipicon"] },
  { name: "intro1", source: ESpriteSource.FILE, textures: ["intro1"] },
  { name: "intro2", source: ESpriteSource.FILE, textures: ["intro2"] },
  { name: "intro3", source: ESpriteSource.FILE, textures: ["intro3"] },
  { name: "intro4", source: ESpriteSource.FILE, textures: ["intro4"] },
  { name: "LD_BEAT", source: ESpriteSource.FILE, textures: ["chit", "circle", "cring", "cross", "down", "downl", "downr", "left", "right", "square", "triang", "up", "upl", "upr"] },
  { name: "LD_BUM", source: ESpriteSource.FILE, textures: ["blkdot", "bum1", "bum2"] },
  { name: "LD_CARD", source: ESpriteSource.FILE, textures: ["cd10c", "cd10d", "cd10h", "cd10s", "cd11c", "cd11d", "cd11h", "cd11s", "cd12c", "cd12d", "cd12h", "cd12s", "cd13c", "cd13d", "cd13h", "cd13s", "cd1c", "cd1d", "cd1h", "cd1s", "cd2c", "cd2d", "cd2h", "cd2s", "cd3c", "cd3d", "cd3h", "cd3s", "cd4c", "cd4d", "cd4h", "cd4s", "cd5c", "cd5d", "cd5h", "cd5s", "cd6c", "cd6d", "cd6h", "cd6s", "cd7c", "cd7d", "cd7h", "cd7s", "cd8c", "cd8d", "cd8h", "cd8s", "cd9c", "cd9d", "cd9h", "cd9s", "cdback"] },
  { name: "LD_CHAT", source: ESpriteSource.FILE, textures: ["badchat", "dpad_64", "dpad_lr", "goodcha", "thumbdn", "thumbup"] },
  { name: "LD_DRV", source: ESpriteSource.FILE, textures: ["blkdot", "brboat", "brfly", "bronze", "goboat", "gold", "golfly", "naward", "nawtxt", "ribb", "ribbw", "silboat", "silfly", "silver", "tvbase", "tvcorn"] },
  { name: "LD_DUAL", source: ESpriteSource.FILE, textures: ["backgnd", "black", "dark", "DUALITY", "ex1", "ex2", "ex3", "ex4", "Health", "layer", "light", "power", "rockshp", "shoot", "thrustG", "tvcorn", "white"] },
  { name: "LD_GRAV", source: ESpriteSource.FILE, textures: ["bee1", "bee2", "beea", "bumble", "exitw", "exity", "flwr", "flwra", "ghost", "hiscorew", "hiscorey", "hive", "hon", "leaf", "playw", "playy", "sky", "thorn", "timer", "tvcorn", "tvl", "tvr"] },
  { name: "LD_NONE", source: ESpriteSource.FILE, textures: ["explm01", "explm02", "explm03", "explm04", "explm05", "explm06", "explm07", "explm08", "explm09", "explm10", "explm11", "explm12", "force", "light", "ship", "ship2", "ship3", "shoot", "shpnorm", "shpwarp", "thrust", "title", "tvcorn", "warp"] },
  { name: "LD_OTB", source: ESpriteSource.FILE, textures: ["bckgrnd", "blue", "bride1", "bride2", "bride3", "bride4", "bride5", "bride6", "bride7", "bride8", "bushes", "fen", "gride1", "gride2", "gride3", "gride4", "gride5", "gride6", "gride7", "gride8", "hrs1", "hrs2", "hrs3", "hrs4", "hrs5", "hrs6", "hrs7", "hrs8", "pole2", "pride1", "pride2", "pride3", "pride4", "pride5", "pride6", "pride7", "pride8", "rride1", "rride2", "rride3", "rride4", "rride5", "rride6", "rride7", "rride8", "trees", "tvcorn", "tvl", "tvr", "yride1", "yride2", "yride3", "yride4", "yride5", "yride6", "yride7", "yride8"] },
  { name: "LD_OTB2", source: ESpriteSource.FILE, textures: ["backbet", "butnA", "butnAo", "butnB", "butnBo", "butnC", "Ric1", "Ric2", "Ric3", "Ric4", "Ric5"] },
  { name: "LD_PLAN", source: ESpriteSource.FILE, textures: ["AirLogo", "blkdot", "tvbase", "tvcorn"] },
  { name: "LD_POKE", source: ESpriteSource.FILE, textures: ["addcoin", "backcyan", "backred", "cd10c", "cd10d", "cd10h", "cd10s", "cd11c", "cd11d", "cd11h", "cd11s", "cd12c", "cd12d", "cd12h", "cd12s", "cd13c", "cd13d", "cd13h", "cd13s", "cd1c", "cd1d", "cd1h", "cd1s", "cd2c", "cd2d", "cd2h", "cd2s", "cd3c", "cd3d", "cd3h", "cd3s", "cd4c", "cd4d", "cd4h", "cd4s", "cd5c", "cd5d", "cd5h", "cd5s", "cd6c", "cd6d", "cd6h", "cd6s", "cd7c", "cd7d", "cd7h", "cd7s", "cd8c", "cd8d", "cd8h", "cd8s", "cd9c", "cd9d", "cd9h", "cd9s", "cdback", "deal", "holdmid", "holdoff", "holdon", "tvcorn"] },
  { name: "LD_POOL", source: ESpriteSource.FILE, textures: ["ball", "nib"] },
  { name: "LD_RACE", source: ESpriteSource.FILE, textures: ["race00", "race01", "race02", "race03", "race04", "race05", "race06", "race07", "race08", "race09", "race10", "race11", "race12"] },
  { name: "LD_RCE1", source: ESpriteSource.FILE, textures: ["race00", "race01", "race02", "race03", "race04", "race05"] },
  { name: "LD_RCE2", source: ESpriteSource.FILE, textures: ["race06", "race07", "race08", "race09", "race10", "race11"] },
  { name: "LD_RCE3", source: ESpriteSource.FILE, textures: ["race12", "race13", "race14", "race15", "race16", "race17"] },
  { name: "LD_RCE4", source: ESpriteSource.FILE, textures: ["race18", "race19", "race20", "race21", "race22", "race23"] },
  { name: "LD_RCE5", source: ESpriteSource.FILE, textures: ["race24"] },
  { name: "LD_ROUL", source: ESpriteSource.FILE, textures: ["roulbla", "roulgre", "roulred"] },
  { name: "LD_SHTR", source: ESpriteSource.FILE, textures: ["bstars", "cbarl", "cbarm", "cbarr", "ex1", "ex2", "ex3", "ex4", "fire", "fstar", "hbarl", "hbarm", "hbarr", "hi_a", "hi_b", "hi_c", "kami", "nmef", "pa", "pm2", "pm3", "ps1", "ps2", "ps3", "ship", "splsh", "tvcorn", "tvl", "tvr", "ufo", "un_a", "un_b", "un_c"] },
  { name: "LD_SLOT", source: ESpriteSource.FILE, textures: ["bar1_o", "bar2_o", "bell", "cherry", "grapes", "r_69"] },
  { name: "LD_SPAC", source: ESpriteSource.FILE, textures: ["white", "tvcorn", "thrustG", "shoot", "rockshp", "power", "light", "layer", "Health", "ex4", "ex3", "ex2", "ex1", "DUALITY", "dark", "black", "backgnd"] },
  { name: "LD_TATT", source: ESpriteSource.FILE, textures: ["10ls", "10ls2", "10ls3", "10ls4", "10ls5", "10og", "10weed", "11dice", "11dice2", "11ggift", "11grov2", "11grov3", "11grove", "11jail", "12angel", "12bndit", "12cross", "12dager", "12maybr", "12myfac", "4rip", "4spider", "4weed", "5cross", "5cross2", "5cross3", "5gun", "6africa", "6aztec", "6clown", "6crown", "7cross", "7cross2", "7cross3", "7mary", "8gun", "8poker", "8sa", "8sa2", "8sa3", "8santos", "8westsd", "9bullt", "9crown", "9gun", "9gun2", "9homby", "9rasta"] },
  { name: "LOADSCS", source: ESpriteSource.FILE, textures: ["eax", "loadsc0", "loadsc1", "loadsc10", "loadsc11", "loadsc12", "loadsc13", "loadsc14", "loadsc2", "loadsc3", "loadsc4", "loadsc5", "loadsc6", "loadsc7", "loadsc8", "loadsc9", "nvidia", "title_pc_EU", "title_pc_US"] },
  { name: "outro", source: ESpriteSource.FILE, textures: ["outro"] },
  { name: "particle", source: ESpriteSource.GAME, textures: ["wincrack_32", "white", "waterwake", "waterclear256", "txgrassbig1", "txgrassbig0", "target256", "shad_rcbaron", "shad_ped", "shad_heli", "shad_exp", "shad_car", "shad_bike", "seabd32", "roadsignfont", "particleskid", "lunar", "lockonFire", "lockon", "lamp_shad_64", "headlight1", "headlight", "handman", "finishFlag", "coronastar", "coronaringb", "coronareflect", "coronamoon", "coronaheadlightline", "cloudmasked", "cloudhigh", "cloud1", "carfx1", "bloodpool_64"] },
  { name: "samaps", source: ESpriteSource.SAMP, textures: ["gtasamapbit1", "gtasamapbit2", "gtasamapbit3", "gtasamapbit4", "map"] },
  { name: "splash1", source: ESpriteSource.FILE, textures: ["splash1"] },
  { name: "splash2", source: ESpriteSource.FILE, textures: ["splash2"] },
];
