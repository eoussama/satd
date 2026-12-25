import type { IObjectDefinition, ISkinDefinition, TModelDefinition } from "@satd/models";

import { EModelKind } from "@satd/models";



/**
 * @description
 * The skins the client declares and the game's own data/peds.ide does not, or declares as something else:
 * the number, the name of the model, that of its texture dictionary, and its animation group
 */
const CLIENT_SKINS: ReadonlyArray<readonly [id: number, modelName: string, dictionaryName: string, animationGroup: string]> = [
  [1, "TRUTH", "TRUTH", "man"],
  [2, "MACCER", "MACCER", "man"],
  [3, "ANDRE", "ANDRE", "man"],
  [4, "BBTHIN", "BBTHIN", "man"],
  [5, "BB", "BB", "fatman"],
  [6, "EMMET", "EMMET", "man"],
  [8, "JANITOR", "JANITOR", "man"],
  [42, "JETHRO", "JETHRO", "man"],
  [65, "KENDL", "KENDL", "woman"],
  [86, "RYDER3", "RYDER3", "man"],
  [119, "SINDACO", "SINDACO", "man"],
  [149, "SMOKEV", "SMOKEV", "man"],
  [208, "SUZIE", "SUZIE", "man"],
  [265, "TENPEN", "TENPEN", "man"],
  [266, "PULASKI", "PULASKI", "man"],
  [267, "HERN", "HERN", "man"],
  [268, "DWAYNE", "DWAYNE", "man"],
  [269, "SMOKE", "SMOKE", "man"],
  [270, "SWEET", "SWEET", "man"],
  [271, "RYDER2", "RYDER2", "man"],
  [272, "FORELLI", "FORELLI", "man"],
  [273, "TBONE", "TBONE", "man"],
  [289, "ZERO", "ZERO", "man"],
  [290, "ROSE", "ROSE", "man"],
  [291, "PAUL", "PAUL", "man"],
  [292, "CESAR", "CESAR", "man"],
  [293, "OGLOC", "OGLOC", "man"],
  [294, "WUZIMU", "WUZIMU", "man"],
  [295, "TORINO", "TORINO", "man"],
  [296, "JIZZY", "JIZZY", "man"],
  [297, "MADDOGG", "MADDOGG", "man"],
  [298, "CAT", "CAT", "man"],
  [299, "CLAUDE", "CLAUDE", "man"],
  [300, "lapdna", "lapd1", "swat"],
  [301, "sfpdna", "sfpd1", "swat"],
  [302, "lvpdna", "lvpd1", "swat"],
  [303, "lapdpc", "lapdpc", "swat"],
  [304, "lapdpd", "lapdpd", "swat"],
  [305, "lvpdpc", "lvpdpc", "swat"],
  [306, "wfyclpd", "WFYCLPD", "woman"],
  [307, "vbfycpd", "VBFYCPD", "woman"],
  [308, "wfyclem", "WFYCLEM", "sexywoman"],
  [309, "wfycllv", "WFYCLLV", "woman"],
  [310, "csherna", "csherna", "swat"],
  [311, "dsherna", "dsherna", "swat"],
];

/**
 * @description
 * The objects of the game the client declares anew, each with a model of its own in the place of the game's:
 * the number, the name of the model, that of its texture dictionary, its draw distance and its flags
 */
const CLIENT_OBJECTS: ReadonlyArray<readonly [id: number, modelName: string, dictionaryName: string, drawDistance: number, flags: number]> = [
  [3781, "LSOffice1Floors", "LSOffice1Floors", 120, 130],
  [4587, "LSOffice1", "LSOffice1", 200, 0],
  [4605, "LSOffice1Glass", "LSOffice1", 150, 4],
  [6391, "LSBeachSide", "LSBeachSide", 130, 2097156],
];

/**
 * @description
 * What the client says of model numbers that the player's own files say otherwise or not at all.
 * The client serves the game its own copies of seven of the game's definition files from samp.saa, an archive of its own
 * that no other program reads, so a game folder holds the game's copies. These are the models the two differ on:
 *
 * - The 23 skins the game keeps for its story and does not declare, which SA-MP adds: 1 to 6, 8, 42, 65, 86, 119, 149,
 *   208, 265 to 273 and 289. Their files are in the game's own archives.
 * - The skins 290 to 299. The game declares them as ten places for the characters of a mission, under names no file has.
 * - The objects 3781, 4587, 4605 and 6391, two buildings SA-MP made anew. Their files are in SAMP/SAMP.img.
 * - The skins 300 to 311, which came with SA-MP 0.3.7. The client's peds.ide lacks them too. By the count of its lines
 *   it is SAMP/samp.ide, which every player has, that declares them, and what it says is read after this and wins.
 *
 * The first three were read in the files the client serves, as the decompilation dashr9230/SA-MP has them out of 0.3.7-R5
 * under archive/files: peds.ide, LAxref.ide, LAn2.ide and LAw2.ide. The skins 300 to 311 were read in the catalog
 * of the open.mp model library. Its files and animation groups of every other skin are the ones of that peds.ide,
 * but for skin 271 and for those it calls special, and two gamemodes that list the groups of the twelve agree with it.
 * See "What SA-MP adds" in docs/models.md.
 */
export const CLIENT_DEFINITIONS: ReadonlyArray<TModelDefinition> = [
  ...CLIENT_SKINS.map(([id, modelName, dictionaryName, animationGroup]): ISkinDefinition => ({ kind: EModelKind.SKIN, id, modelName, dictionaryName, animationGroup })),
  ...CLIENT_OBJECTS.map(([id, modelName, dictionaryName, drawDistance, flags]): IObjectDefinition => ({ kind: EModelKind.OBJECT, id, modelName, dictionaryName, drawDistance, flags })),
];
