/**
 * @description
 * What a link to a screen has behind the address of the editor, with the packed screen after it. What stands behind a # is for the page alone:
 * no browser sends it to the server the page comes from.
 */
export const LINK_MARK = "#screen=";

/**
 * @description
 * How long a link can be and still go everywhere, in characters. A message of Discord takes 2,000, and a program on Windows opens no longer link than 2,081.
 */
export const LINK_EASY_LENGTH = 2_000;

/**
 * @description
 * How long a link can be at all, in characters. Every browser opens one of this length, from its address bar as well.
 */
export const LINK_MAX_LENGTH = 32_000;

/**
 * @description
 * How long the text of a screen can be that comes by link, in bytes. It is five times what a server full of TextDraws takes, and keeps a small link from filling the memory.
 */
export const LINK_TEXT_MAX_LENGTH = 2_000_000;
