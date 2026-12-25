/**
 * @description
 * How tall a row of the list of layers is, in CSS pixels. Every row is as tall, which is what lets the list render only the ones in view.
 */
export const LAYER_ROW_HEIGHT = 28;

/**
 * @description
 * How far the pointer has to move with the button down before a row is dragged, in CSS pixels, so that a click is not a drag
 */
export const LAYER_DRAG_SLOP = 4;

/**
 * @description
 * How near the top or the bottom of the list a drag has to come for the list to scroll under it, in CSS pixels
 */
export const LAYER_SCROLL_EDGE = 24;

/**
 * @description
 * How fast the list scrolls under a drag that has just come to its very edge, in CSS pixels a second.
 * It is slower further in, and faster once the pointer is past the edge.
 */
export const LAYER_SCROLL_SPEED = 600;

/**
 * @description
 * How long a drag has to stay near an edge for the list to scroll as much faster again as it started, in milliseconds.
 * A row carried a long way thus gets there sooner the longer it is held.
 */
export const LAYER_SCROLL_RAMP = 500;

/**
 * @description
 * The fastest the list scrolls under a drag, in CSS pixels a second
 */
export const LAYER_SCROLL_MOST = 6000;
