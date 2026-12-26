/**
 * @description
 * Where a line of the chat starts, in pixels from the left edge of the screen. It is so on every screen.
 */
export const CHAT_LEFT = 45;

/**
 * @description
 * Where the first line of the chat starts, in pixels from the top of the screen. It is so on every screen.
 */
export const CHAT_TOP = 10;

/**
 * @description
 * How many pixels lie between a line and the next
 */
export const CHAT_GAP = 1;

/**
 * @description
 * How many pixels lie between the colon after the name of a player and what they say
 */
export const AUTHOR_GAP = 5;

/**
 * @description
 * How many lines the chat has at the least, which is what it has until a player sets another number with /pagesize
 */
export const CHAT_PAGE_MIN = 10;

/**
 * @description
 * How many lines the chat has at the most
 */
export const CHAT_PAGE_MAX = 20;

/**
 * @description
 * The widest screen whose chat has an outline of one pixel. That of a wider one has two.
 */
export const THIN_OUTLINE_WIDTH = 1280;

/**
 * @description
 * Where the line a player types in starts, how wide it is of the screen and at the most, and how tall it is, in pixels
 */
export const TYPING_LINE = { left: 40, share: 0.6000000238418579, width: 800, height: 44 } as const;

/**
 * @description
 * How far what is typed is from the frame around it, in pixels, and how wide the cursor is
 */
export const TYPING_CURSOR = { inset: 9, width: 2 } as const;

/**
 * @description
 * Where the bar the chat is scrolled with is, in pixels: its left and its right edge, its top, how much shorter it is than the chat,
 * how tall the arrow at each end is and how tall what is dragged is at the least
 */
export const SCROLL_BAR = { left: 10, right: 30, top: 40, shorter: 60, arrow: 20, thumb: 8 } as const;

/**
 * @description
 * How many lines the client keeps, which the length of what is dragged on the bar goes by
 */
export const CHAT_KEPT = 99;
