import { CHANNEL_MAX } from "@satd/raster";

import { EPaintAttribute, ESampling, ESource } from "../enums/index.ts";
import { VIEW_CORNER_ATTRIBUTE } from "./attribute.const.ts";
import { TEXTURE_UNITS } from "./batch.const.ts";



/**
 * @description
 * The most a channel holds, written the way a shader takes a float
 */
const WHOLE = `${CHANNEL_MAX}.0`;

/**
 * @description
 * The names the shader that paints a screen gives the textures it reads, by the number of the unit each is bound to.
 * The renderer points each of them at its unit once, when the program is made.
 */
export const SAMPLER_NAMES: ReadonlyArray<string> = Array.from({ length: TEXTURE_UNITS }, (_, unit) => `u_texture${unit}`);

/**
 * @description
 * The vertex shader that paints a screen. A quad is the pixels its command covers, as whole numbers,
 * so its corners lie on the corners of pixels and the center of every pixel it covers lies well inside:
 * the graphics card has no edge to decide, whatever its own fill rule.
 * A row of the screen is the row of the same number of the framebuffer, counted from the bottom as WebGL counts.
 * The picture lies upside down in it, and is read back and shown from there the right way up.
 * Everything else about the quad is handed on to each of its pixels as it is.
 */
export const PAINT_VERTEX_SHADER = `#version 300 es

layout(location = ${EPaintAttribute.CORNER}) in vec2 a_corner;
layout(location = ${EPaintAttribute.SPAN}) in vec4 a_span;
layout(location = ${EPaintAttribute.ACROSS}) in vec4 a_across;
layout(location = ${EPaintAttribute.DOWN}) in vec4 a_down;
layout(location = ${EPaintAttribute.SLANT}) in vec4 a_slant;
layout(location = ${EPaintAttribute.TINT}) in vec4 a_tint;
layout(location = ${EPaintAttribute.MODE}) in ivec4 a_mode;

uniform vec2 u_size;

flat out ivec2 v_origin;
flat out vec4 v_across;
flat out vec4 v_down;
flat out vec4 v_slant;
flat out vec4 v_tint;
flat out ivec4 v_mode;

void main() {
  v_origin = ivec2(a_span.xy);
  v_across = a_across;
  v_down = a_down;
  v_slant = a_slant;
  v_tint = a_tint;
  v_mode = a_mode;

  gl_Position = vec4(mix(a_span.xy, a_span.zw, a_corner) * 2.0 / u_size - 1.0, 0.0, 1.0);
}
`;

/**
 * @description
 * The fragment shader that paints a screen: what paintDisplayList of @satd/raster does for one pixel of one command.
 * It finds the place the pixel reads from the two parts of the place of the quad's first pixel and the two parts
 * of its step, so that the fraction the linear filter weighs by keeps its bits in floats of 32 bits.
 * It reads the four texels itself, as whole levels, and weighs them itself: the filter of a graphics card keeps
 * only a few bits of each weight, and how many depends on the card.
 * A quad that replaces what lies behind it is rounded here and given an alpha of all, which the blending
 * of the graphics card then stores as it is. So one blending serves every quad, and none starts a draw call.
 */
export const PAINT_FRAGMENT_SHADER = `#version 300 es

precision highp float;
precision highp int;
precision highp sampler2D;

${SAMPLER_NAMES.map(name => `uniform sampler2D ${name};`).join("\n")}

flat in ivec2 v_origin;
flat in vec4 v_across;
flat in vec4 v_down;
flat in vec4 v_slant;
flat in vec4 v_tint;
flat in ivec4 v_mode;

out vec4 o_color;

// The size of the texture of a unit, in texels.
ivec2 measure(int unit) {
  switch (unit) {
${SAMPLER_NAMES.map((name, unit) => `    case ${unit}: return textureSize(${name}, 0);`).join("\n")}
  }

  return ivec2(1);
}

// A texel of the texture of a unit, each channel as a whole level from 0 to ${CHANNEL_MAX}.
vec4 fetch(int unit, int column, int row) {
  vec4 texel = vec4(0.0);

  switch (unit) {
${SAMPLER_NAMES.map((name, unit) => `    case ${unit}: texel = texelFetch(${name}, ivec2(column, row), 0); break;`).join("\n")}
  }

  return floor(texel * ${WHOLE} + 0.5);
}

// The texel that is read for a number that may lie past either edge of the texture: held at the edge, or read around.
// The remainder of a number below zero is not defined, so it is taken of numbers from zero up alone.
int address(int texel, int size, bool around) {
  if (around) {
    return texel >= 0 ? texel % size : size - 1 - (-texel - 1) % size;
  }

  return clamp(texel, 0, size - 1);
}

// The texel a pixel reads along one axis, and how far it lies toward the next one.
// The coarse part of the step times the count of pixels is exact, and only what is left of it is added up.
float locate(vec4 axis, float count, float lean, out int texel) {
  float turns = axis.z * count;
  float rest = (turns - floor(turns)) + axis.y + axis.w * count + lean;

  texel = int(axis.x) + int(floor(turns)) + int(floor(rest));

  return rest - floor(rest);
}

void main() {
  vec4 texel = vec4(${WHOLE});

  if (v_mode.y != ${ESource.FLAT}) {
    vec2 count = vec2(ivec2(gl_FragCoord.xy) - v_origin);
    bool nearest = (v_mode.z & ${ESampling.NEAREST}) != 0;
    bool around = (v_mode.z & ${ESampling.WRAP}) != 0;

    // Below the line from the top left corner to the bottom right one, a part whose bottom edge slants reads lower.
    float lean = v_slant.w * min(v_slant.x + v_slant.y * count.x - v_slant.z * count.y, 0.0);

    int column;
    int row;
    float across = locate(v_across, count.x, 0.0, column);
    float down = locate(v_down, count.y, lean, row);

    ivec2 size = measure(v_mode.x);
    int left = address(column, size.x, around);
    int top = address(row, size.y, around);
    int right = left;
    int bottom = top;

    if (nearest) {
      across = 0.0;
      down = 0.0;
    }
    else {
      right = address(column + 1, size.x, around);
      bottom = address(row + 1, size.y, around);
    }

    vec4 topLeft = fetch(v_mode.x, left, top);
    vec4 topRight = fetch(v_mode.x, right, top);
    vec4 bottomLeft = fetch(v_mode.x, left, bottom);
    vec4 bottomRight = fetch(v_mode.x, right, bottom);
    vec4 upper = topLeft + (topRight - topLeft) * across;
    vec4 lower = bottomLeft + (bottomRight - bottomLeft) * across;

    texel = upper + (lower - upper) * down;

    // A sheet that is white throughout is held as its alpha alone.
    if (v_mode.y == ${ESource.ALPHA_MAP}) {
      texel = vec4(${WHOLE}, ${WHOLE}, ${WHOLE}, texel.r);
    }
  }

  vec4 color = texel * v_tint / ${WHOLE};

  o_color = (v_mode.w != 0 ? vec4(floor(color.rgb + 0.5), ${WHOLE}) : color) / ${WHOLE};
}
`;

/**
 * @description
 * The vertex shader that shows a screen on the canvas. It draws the device pixels the screen can show in,
 * as whole numbers counted from the top left corner of the canvas, so the graphics card has no edge to decide here either.
 */
export const VIEW_VERTEX_SHADER = `#version 300 es

layout(location = ${VIEW_CORNER_ATTRIBUTE}) in vec2 a_corner;

uniform vec4 u_bounds;
uniform ivec2 u_canvas;

void main() {
  vec2 device = mix(u_bounds.xy, u_bounds.zw, a_corner);

  gl_Position = vec4(device.x * 2.0 / float(u_canvas.x) - 1.0, 1.0 - device.y * 2.0 / float(u_canvas.y), 0.0, 1.0);
}
`;

/**
 * @description
 * The fragment shader that shows a screen on the canvas, one axis at a time.
 * Where a pixel of the screen takes a whole number of device pixels, a device pixel shows the one pixel of the screen
 * its center falls in, so each pixel of the screen is a clean rectangle of one color.
 * At any other size, a device pixel shows the average of everything of the screen that lies under it,
 * each pixel of the screen weighed by how much of it does. Reduced, nothing is skipped, so thin strokes do not break up
 * or flicker as the camera moves, and no smaller copy of the screen has to be kept. Magnified by a number
 * that is not whole, every pixel of the screen keeps its size: the device pixels that lie wholly inside it show it
 * as it is, and the ones that lie across two show both, so no pixel is a device pixel wider than its neighbor
 * and none changes its width as the camera moves.
 * Past the edges of the screen there is nothing, and a device pixel that lies half over an edge shows half of it.
 * Where a device pixel reads the screen is worked out as in the shader that paints: from the place of the first
 * device pixel and the step to the next, each in two parts, so that it keeps its fraction far into a large screen.
 * What comes out is multiplied by its alpha, as the screen holds its pixels.
 */
export const VIEW_FRAGMENT_SHADER = `#version 300 es

precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D u_screen;
uniform ivec2 u_canvas;
uniform ivec2 u_first;
uniform ivec2 u_anchor;
uniform vec4 u_across;
uniform vec4 u_down;
uniform vec2 u_scale;
uniform vec4 u_light;
uniform vec4 u_dark;
uniform int u_square;
uniform vec4 u_grid;

out vec4 o_color;

// The pixel of the screen a device pixel starts in along one axis, and how far into it.
// The coarse part of the step times the count of device pixels is exact, and only what is left of it is added up.
float locate(vec4 axis, float count, out int pixel) {
  float turns = axis.z * count;
  float rest = (turns - floor(turns)) + axis.y + axis.w * count;

  pixel = int(axis.x) + int(floor(turns)) + int(floor(rest));

  return rest - floor(rest);
}

// How much of what a device pixel shows along one axis is the pixel of the screen so many past the one it starts in.
float share(int index, float scale, float start, float end) {
  return (min(end, float(index) + 1.0) - max(start, float(index))) * scale;
}

void main() {
  // The device pixel, counted from the top left corner of the canvas, and from the first one that is drawn.
  ivec2 device = ivec2(int(gl_FragCoord.x), u_canvas.y - 1 - int(gl_FragCoord.y));
  vec2 count = vec2(device - u_first);
  ivec2 size = textureSize(u_screen, 0);

  // Where the device pixel starts on the screen, how much of the screen it spans, and where its center lies.
  int column;
  int row;
  float across = locate(u_across, count.x, column);
  float down = locate(u_down, count.y, row);
  vec2 span = vec2(u_across.z + u_across.w, u_down.z + u_down.w);
  vec2 center = vec2(across, down) + span * 0.5;

  // At a whole number of device pixels a pixel, it shows the one pixel its center falls in.
  // At any other size it shows everything from where it starts to where it ends.
  bvec2 whole = equal(fract(u_scale), vec2(0.0));
  ivec2 from = ivec2(whole.x ? int(floor(center.x)) : 0, whole.y ? int(floor(center.y)) : 0);
  ivec2 to = from + ivec2(whole.x ? 1 : int(ceil(across + span.x)), whole.y ? 1 : int(ceil(down + span.y)));

  vec4 color = vec4(0.0);
  float cover = 0.0;

  // Only the pixels the screen has are gone through, however much further a device pixel reaches.
  for (int j = max(from.y, -row); j < min(to.y, size.y - row); j++) {
    float tall = whole.y ? 1.0 : share(j, u_scale.y, down, down + span.y);

    for (int i = max(from.x, -column); i < min(to.x, size.x - column); i++) {
      float weight = tall * (whole.x ? 1.0 : share(i, u_scale.x, across, across + span.x));

      color += texelFetch(u_screen, ivec2(column + i, row + j), 0) * weight;
      cover += weight;
    }
  }

  // The checkerboard lies behind the screen, and shows where the screen hides only a part of what lies behind it.
  if (u_square > 0) {
    ivec2 square = (device - u_anchor) / u_square;

    color += (((square.x + square.y) & 1) == 0 ? u_light : u_dark) * (cover - color.a);
  }

  // The grid is one device pixel wide: the first one whose center lies in each pixel of the screen,
  // and the last one whose center lies on the screen.
  if (u_grid.a > 0.0 && cover > 0.0) {
    bool starts = fract(center.x) < span.x || fract(center.y) < span.y;
    bool ends = float(column) + center.x + span.x >= float(size.x) || float(row) + center.y + span.y >= float(size.y);

    if (starts || ends) {
      color = u_grid * cover + color * (1.0 - u_grid.a);
    }
  }

  o_color = color;
}
`;
