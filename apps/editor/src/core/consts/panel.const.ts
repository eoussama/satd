import type { TPanel } from "../enums/panel.enum.ts";
import type { IPanelInfo } from "../types/panel.type.ts";

import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESide } from "../enums/side.enum.ts";



/**
 * @description
 * How wide a panel is until the user resizes it, in CSS pixels
 */
export const PANEL_DEFAULT_WIDTH = 264;

/**
 * @description
 * The narrowest a panel can be made, in CSS pixels
 */
export const PANEL_MIN_WIDTH = 200;

/**
 * @description
 * The widest a panel can be made, in CSS pixels
 */
export const PANEL_MAX_WIDTH = 480;

/**
 * @description
 * How far an arrow key moves the edge of a panel, in CSS pixels
 */
export const PANEL_RESIZE_STEP = 16;

/**
 * @description
 * The least width a panel leaves the stage when it is resized, in CSS pixels.
 * A window too narrow for it still shows both panels, and the stage takes what is left.
 */
export const STAGE_MIN_WIDTH = 320;

/**
 * @description
 * The panels of the editor: what each is called, where it stands and the command that toggles it
 */
export const PANELS: Readonly<Record<TPanel, IPanelInfo>> = {
  [EPanel.LAYERS]: { title: "Layers", side: ESide.LEFT, command: ECommand.TOGGLE_LAYERS },
  [EPanel.PROPERTIES]: { title: "Properties", side: ESide.RIGHT, command: ECommand.TOGGLE_PROPERTIES },
};
