import { describe, expect, it } from "vitest";

import {
  BUTTONS_PATH,
  FONT_DATA_PATH,
  FONT_SHEETS_PATH,
  GAME_PART_PATHS,
  HUD_PATH,
  LIBRARY_EXTENSION,
  LIBRARY_FOLDER,
  MODEL_ARCHIVE_PATHS,
  PARTICLE_PATH,
  SAMAPS_PATH,
  VEHICLE_PREVIEW_PATH,
} from "../../src/consts/path.const.ts";
import { EGamePart } from "../../src/enums/game-part.enum.ts";



describe("the paths of the game", () => {
  it("should place the two font files where the game keeps them", () => {
    expect(FONT_DATA_PATH).toBe("data/fonts.dat");
    expect(FONT_SHEETS_PATH).toBe("models/fonts.txd");
  });

  it("should place the pictures of the buttons in the dictionary the game loads them from", () => {
    expect(BUTTONS_PATH).toBe("models/pcbtns.txd");
  });

  it("should place the dictionaries of the HUD and of the particles next to the fonts", () => {
    expect(HUD_PATH).toBe("models/hud.txd");
    expect(PARTICLE_PATH).toBe("models/particle.txd");
  });

  it("should name the folder and the extension the client makes the file of a library from", () => {
    expect(LIBRARY_FOLDER).toBe("models/txd");
    expect(LIBRARY_EXTENSION).toBe(".txd");
  });

  it("should place the two libraries of SA-MP in its own folder, the second under the name of its file", () => {
    expect(SAMAPS_PATH).toBe("SAMP/samaps.txd");
    expect(VEHICLE_PREVIEW_PATH).toBe("SAMP/vehicles128.txd");
  });

  it("should list the two archives of the game and the one of SA-MP", () => {
    expect(MODEL_ARCHIVE_PATHS).toEqual(["models/gta3.img", "models/gta_int.img", "SAMP/SAMP.img"]);
  });

  it("should give every part its files", () => {
    expect(GAME_PART_PATHS).toEqual({
      [EGamePart.FONT_DATA]: ["data/fonts.dat"],
      [EGamePart.FONT_SHEETS]: ["models/fonts.txd"],
      [EGamePart.SPRITES]: ["models/hud.txd", "models/particle.txd"],
      [EGamePart.BUTTONS]: ["models/pcbtns.txd"],
      [EGamePart.SAMP_SPRITES]: ["SAMP/samaps.txd", "SAMP/vehicles128.txd"],
      [EGamePart.MODELS]: ["models/gta3.img", "models/gta_int.img", "SAMP/SAMP.img"],
    });
  });

  it("should give no file to two parts", () => {
    const paths = Object.values(GAME_PART_PATHS).flat();

    expect(new Set(paths).size).toBe(paths.length);
  });
});
