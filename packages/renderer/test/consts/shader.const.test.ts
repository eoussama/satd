import { describe, expect, it } from "vitest";

import { TEXTURE_UNITS } from "../../src/consts/index.ts";
import { PAINT_FRAGMENT_SHADER, PAINT_VERTEX_SHADER, SAMPLER_NAMES, VIEW_FRAGMENT_SHADER, VIEW_VERTEX_SHADER } from "../../src/consts/shader.const.ts";
import { EPaintAttribute, ESampling, ESource } from "../../src/enums/index.ts";



describe("the shaders", () => {
  it("should all be written for WebGL2, which a shader says on its first line", () => {
    for (const shader of [PAINT_VERTEX_SHADER, PAINT_FRAGMENT_SHADER, VIEW_VERTEX_SHADER, VIEW_FRAGMENT_SHADER]) {
      expect(shader.startsWith("#version 300 es\n")).toBe(true);
    }
  });

  it("should compute in full floats and whole numbers where they paint, which a fragment shader has to ask for", () => {
    for (const shader of [PAINT_FRAGMENT_SHADER, VIEW_FRAGMENT_SHADER]) {
      expect(shader).toContain("precision highp float;");
      expect(shader).toContain("precision highp int;");
    }
  });

  it("should name a texture for each unit a draw call reads from", () => {
    expect(SAMPLER_NAMES).toEqual(["u_texture0", "u_texture1", "u_texture2", "u_texture3", "u_texture4", "u_texture5", "u_texture6", "u_texture7"]);
    expect(SAMPLER_NAMES).toHaveLength(TEXTURE_UNITS);
  });

  it("should declare each of those textures, and measure and read each by the number of its unit", () => {
    SAMPLER_NAMES.forEach((name, unit) => {
      expect(PAINT_FRAGMENT_SHADER).toContain(`uniform sampler2D ${name};`);
      expect(PAINT_FRAGMENT_SHADER).toContain(`case ${unit}: return textureSize(${name}, 0);`);
      expect(PAINT_FRAGMENT_SHADER).toContain(`case ${unit}: texel = texelFetch(${name}, ivec2(column, row), 0); break;`);
    });
  });

  it("should take what a quad holds at the places the buffers are read at", () => {
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.CORNER}) in vec2 a_corner;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.SPAN}) in vec4 a_span;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.ACROSS}) in vec4 a_across;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.DOWN}) in vec4 a_down;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.SLANT}) in vec4 a_slant;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.TINT}) in vec4 a_tint;`);
    expect(PAINT_VERTEX_SHADER).toContain(`layout(location = ${EPaintAttribute.MODE}) in ivec4 a_mode;`);
    expect(VIEW_VERTEX_SHADER).toContain("layout(location = 0) in vec2 a_corner;");
  });

  it("should tell what a quad reads and how by the numbers the buffers are written with", () => {
    expect(PAINT_FRAGMENT_SHADER).toContain(`if (v_mode.y != ${ESource.FLAT}) {`);
    expect(PAINT_FRAGMENT_SHADER).toContain(`if (v_mode.y == ${ESource.ALPHA_MAP}) {`);
    expect(PAINT_FRAGMENT_SHADER).toContain(`(v_mode.z & ${ESampling.NEAREST}) != 0`);
    expect(PAINT_FRAGMENT_SHADER).toContain(`(v_mode.z & ${ESampling.WRAP}) != 0`);
  });

  it("should count a channel in levels of 255", () => {
    expect(PAINT_FRAGMENT_SHADER).toContain("vec4 texel = vec4(255.0);");
    expect(PAINT_FRAGMENT_SHADER).toContain("return floor(texel * 255.0 + 0.5);");
  });

  it("should name every value the renderer hands the program that shows a screen", () => {
    for (const name of ["u_screen", "u_canvas", "u_first", "u_anchor", "u_across", "u_down", "u_scale", "u_light", "u_dark", "u_square", "u_grid"]) {
      expect(VIEW_FRAGMENT_SHADER).toContain(` ${name};`);
    }

    expect(VIEW_VERTEX_SHADER).toContain("uniform vec4 u_bounds;");
    expect(PAINT_VERTEX_SHADER).toContain("uniform vec2 u_size;");
  });
});
