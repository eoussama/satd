import type { ISpriteLibrary } from "../types/index.ts";

import { ESpriteSource } from "../enums/index.ts";



/**
 * @description
 * The sprite libraries a TextDraw can use on any player's game, each with its textures, in the order of their names.
 * They are those the page TextDraw Sprites of the open.mp documentation lists, with its spelling, and two it leaves out:
 * LD_SPAC, whose white is the plain rectangle the open.mp library recommends, and particle. The names of the textures
 * of those two were read in the stock files of the game.
 * The page is shorter than the files. LD_POKE has 54 textures more, LD_OTB four, LD_PLAN and LD_SHTR three,
 * and LD_BUM, LD_DRV, LD_GRAV and LD_NONE one each, by the stock files of the game. So the libraries of the player's
 * own folder are the better list where there is one. The page names the one texture of splash1 and of splash2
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
  { name: "LD_BUM", source: ESpriteSource.FILE, textures: ["bum1", "bum2"] },
  { name: "LD_CARD", source: ESpriteSource.FILE, textures: ["cd10c", "cd10d", "cd10h", "cd10s", "cd11c", "cd11d", "cd11h", "cd11s", "cd12c", "cd12d", "cd12h", "cd12s", "cd13c", "cd13d", "cd13h", "cd13s", "cd1c", "cd1d", "cd1h", "cd1s", "cd2c", "cd2d", "cd2h", "cd2s", "cd3c", "cd3d", "cd3h", "cd3s", "cd4c", "cd4d", "cd4h", "cd4s", "cd5c", "cd5d", "cd5h", "cd5s", "cd6c", "cd6d", "cd6h", "cd6s", "cd7c", "cd7d", "cd7h", "cd7s", "cd8c", "cd8d", "cd8h", "cd8s", "cd9c", "cd9d", "cd9h", "cd9s", "cdback"] },
  { name: "LD_CHAT", source: ESpriteSource.FILE, textures: ["badchat", "dpad_64", "dpad_lr", "goodcha", "thumbdn", "thumbup"] },
  { name: "LD_DRV", source: ESpriteSource.FILE, textures: ["brboat", "brfly", "bronze", "goboat", "gold", "golfly", "naward", "nawtxt", "ribb", "ribbw", "silboat", "silfly", "silver", "tvbase", "tvcorn"] },
  { name: "LD_DUAL", source: ESpriteSource.FILE, textures: ["backgnd", "dark", "DUALITY", "ex1", "ex2", "ex3", "ex4", "Health", "layer", "light", "power", "rockshp", "shoot", "thrustG"] },
  { name: "LD_GRAV", source: ESpriteSource.FILE, textures: ["bee1", "bee2", "beea", "bumble", "exitw", "exity", "flwr", "flwra", "ghost", "hiscorew", "hiscorey", "hive", "hon", "leaf", "playw", "playy", "sky", "thorn", "timer", "tvl", "tvr"] },
  { name: "LD_NONE", source: ESpriteSource.FILE, textures: ["explm01", "explm02", "explm03", "explm04", "explm05", "explm06", "explm07", "explm08", "explm09", "explm10", "explm11", "explm12", "force", "light", "ship", "ship2", "ship3", "shoot", "shpnorm", "shpwarp", "thrust", "title", "warp"] },
  { name: "LD_OTB", source: ESpriteSource.FILE, textures: ["bckgrnd", "bride1", "bride2", "bride3", "bride4", "bride5", "bride6", "bride7", "bride8", "bushes", "fen", "gride1", "gride2", "gride3", "gride4", "gride5", "gride6", "gride7", "gride8", "hrs1", "hrs2", "hrs3", "hrs4", "hrs5", "hrs6", "hrs7", "hrs8", "pole2", "pride1", "pride2", "pride3", "pride4", "pride5", "pride6", "pride7", "pride8", "rride1", "rride2", "rride3", "rride4", "rride5", "rride6", "rride7", "rride8", "trees", "yride1", "yride2", "yride3", "yride4", "yride5", "yride6", "yride7", "yride8"] },
  { name: "LD_OTB2", source: ESpriteSource.FILE, textures: ["backbet", "butnA", "butnAo", "butnB", "butnBo", "butnC", "Ric1", "Ric2", "Ric3", "Ric4", "Ric5"] },
  { name: "LD_PLAN", source: ESpriteSource.FILE, textures: ["AirLogo"] },
  { name: "LD_POKE", source: ESpriteSource.FILE, textures: ["addcoin", "backcyan", "backred", "deal", "holdmid", "holdoff", "holdon"] },
  { name: "LD_POOL", source: ESpriteSource.FILE, textures: ["ball", "nib"] },
  { name: "LD_RACE", source: ESpriteSource.FILE, textures: ["race00", "race01", "race02", "race03", "race04", "race05", "race06", "race07", "race08", "race09", "race10", "race11", "race12"] },
  { name: "LD_RCE1", source: ESpriteSource.FILE, textures: ["race00", "race01", "race02", "race03", "race04", "race05"] },
  { name: "LD_RCE2", source: ESpriteSource.FILE, textures: ["race06", "race07", "race08", "race09", "race10", "race11"] },
  { name: "LD_RCE3", source: ESpriteSource.FILE, textures: ["race12", "race13", "race14", "race15", "race16", "race17"] },
  { name: "LD_RCE4", source: ESpriteSource.FILE, textures: ["race18", "race19", "race20", "race21", "race22", "race23"] },
  { name: "LD_RCE5", source: ESpriteSource.FILE, textures: ["race24"] },
  { name: "LD_ROUL", source: ESpriteSource.FILE, textures: ["roulbla", "roulgre", "roulred"] },
  { name: "LD_SHTR", source: ESpriteSource.FILE, textures: ["bstars", "cbarl", "cbarm", "cbarr", "ex1", "ex2", "ex3", "ex4", "fire", "fstar", "hbarl", "hbarm", "hbarr", "hi_a", "hi_b", "hi_c", "kami", "nmef", "pa", "pm2", "pm3", "ps1", "ps2", "ps3", "ship", "splsh", "ufo", "un_a", "un_b", "un_c"] },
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

/**
 * @description
 * The libraries of the weapon icons, each with its one texture, in the order of the weapons.
 * They are those the same page lists. Each is the texture dictionary of the weapon's model, in an archive of the game,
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
