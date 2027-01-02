import type { TKeyNames } from "../types/index.ts";



/**
 * @description
 * What the client shows in place of a text whose tildes do not pair up,
 * or that holds more than 23 bytes between two of them
 */
export const UNMATCHED_TILDE_TEXT = "Error: unmatched tilde";

/**
 * @description
 * What the client shows in place of a text that holds a key token and is longer than 255 bytes
 */
export const LONG_KEY_TEXT = "Error: can't use k-codes in long string";

/**
 * @description
 * How many bytes a token is taken to have where the game steps back over one: a tilde, one byte and a tilde.
 * The game steps back by this much whatever the token's real length, so a token written longer is cut in the wrong place.
 */
export const TOKEN_LENGTH = 3;

/**
 * @description
 * How many bytes of a text the game copies to measure a piece of it, counted from the piece's start.
 * A run of glyphs that goes on past the copy is measured only as far as the copy reaches.
 */
export const MAX_MEASURED_LENGTH = 399;

/**
 * @description
 * The gap the game leaves under each line, in pixels at a scale of 1.
 * With half the height of a short glyph, it makes the distance from one line to the next.
 */
export const LINE_GAP = 2;

/**
 * @description
 * The game's right justify wrap, in pixels: where text aligned to the right starts wrapping, and where its box starts.
 * The client never sets it. It holds what the game's own HUD last wrote to it,
 * which is 0 on every frame the HUD is drawn on.
 */
export const RIGHT_JUSTIFY_WRAP = 0;

/**
 * @description
 * What key tokens show in a game that has no key for any action: nothing
 */
export const NO_KEY_NAMES: TKeyNames = {};

/**
 * @description
 * What key tokens show in the English game on a PC, with the keys it has from the start, before the player changes any.
 * Where an action has a button of the mouse and a key, the game shows the button, and of two keys the first.
 * The actions that are missing here have neither, so their tokens show nothing.
 * See "Key names" in docs/rendering/tokens.md.
 */
export const DEFAULT_KEY_NAMES: TKeyNames = {
  PED_FIREWEAPON: "LMB",
  PED_FIREWEAPON_ALT: "\\",
  PED_LOCK_TARGET: "RMB",
  PED_CYCLE_WEAPON_LEFT: "MS WHEEL UP",
  PED_CYCLE_WEAPON_RIGHT: "MS WHEEL DN",
  PED_CYCLE_TARGET_LEFT: "[",
  PED_CYCLE_TARGET_RIGHT: "]",
  PED_JUMPING: "LSHIFT",
  PED_SPRINT: "SPACE",
  PED_DUCK: "C",
  PED_LOOKBEHIND: "MMB",
  PED_ANSWER_PHONE: "TAB",
  PED_SNIPER_ZOOM_IN: "MS WHEEL UP",
  PED_SNIPER_ZOOM_OUT: "MS WHEEL DN",
  PED_CENTER_CAMERA_BEHIND_PLAYER: "#",
  PED_1RST_PERSON_LOOK_LEFT: "NUM4",
  PED_1RST_PERSON_LOOK_RIGHT: "NUM6",
  PED_1RST_PERSON_LOOK_UP: "NUM2",
  PED_1RST_PERSON_LOOK_DOWN: "NUM8",
  SNEAK_ABOUT: "LALT",
  GO_LEFT: "LEFT",
  GO_RIGHT: "RIGHT",
  GO_FORWARD: "UP",
  GO_BACK: "DOWN",
  VEHICLE_FIREWEAPON: "LMB",
  VEHICLE_FIREWEAPON_ALT: "LCTRL",
  VEHICLE_ENTER_EXIT: "RETURN",
  VEHICLE_STEERLEFT: "A",
  VEHICLE_STEERRIGHT: "D",
  VEHICLE_STEERUP: "UP",
  VEHICLE_STEERDOWN: "DOWN",
  VEHICLE_ACCELERATE: "W",
  VEHICLE_BRAKE: "S",
  VEHICLE_HANDBRAKE: "SPACE",
  VEHICLE_HORN: "CAPSLOCK",
  VEHICLE_LOOKLEFT: "Q",
  VEHICLE_LOOKRIGHT: "E",
  VEHICLE_LOOKBEHIND: "MMB",
  VEHICLE_MOUSELOOK: "RMB",
  VEHICLE_RADIO_STATION_UP: "MS WHEEL UP",
  VEHICLE_RADIO_STATION_DOWN: "MS WHEEL DN",
  VEHICLE_TURRETLEFT: "NUM4",
  VEHICLE_TURRETRIGHT: "NUM6",
  VEHICLE_TURRETUP: "NUM2",
  VEHICLE_TURRETDOWN: "NUM8",
  CONVERSATION_YES: "Y",
  CONVERSATION_NO: "N",
  GROUP_CONTROL_FWD: "G",
  GROUP_CONTROL_BWD: "H",
  TOGGLE_SUBMISSIONS: "2",
  CAMERA_CHANGE_VIEW_ALL_SITUATIONS: "V",
};
