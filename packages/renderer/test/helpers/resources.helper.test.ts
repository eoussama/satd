import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { SAMPLER_NAMES, TEXTURE_UNITS } from "../../src/consts/index.ts";
import { EPaintAttribute } from "../../src/enums/paint-attribute.enum.ts";
import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createResources, deleteResources, prepareTexture } from "../../src/helpers/resources.helper.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



describe("prepareTexture", () => {
  it("should have the bound texture read one texel at a time, and held at its edges", () => {
    const double = createContextDouble();
    const { gl } = double;

    prepareTexture(gl);

    expect(callsOf(double, "texParameteri")).toEqual([
      [gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]);
  });
});

describe("createResources", () => {
  it("should make two programs, two buffers, two vertex arrays and a texture", () => {
    const double = createContextDouble();
    const [error, resources] = createResources(double.gl);

    invariant(isDefined(resources), `the resources are made: ${error?.message}`);

    expect(new Set([resources.paintProgram, resources.viewProgram, resources.corners, resources.quads, resources.paintArray, resources.viewArray, resources.blank])).toEqual(double.live);
    expect(double.live.size).toBe(7);
    expect(resources.quadBytes).toBe(0);
  });

  it("should point each texture of the program that paints at the unit of its number", () => {
    const double = createContextDouble();

    createResources(double.gl);

    const samplers = callsOf(double, "uniform1i").slice(0, TEXTURE_UNITS);

    expect(samplers.map(([location]) => location)).toEqual(SAMPLER_NAMES.map(name => ({ uniform: name })));
    expect(samplers.map(([, unit]) => unit)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(callsOf(double, "uniform1i").at(TEXTURE_UNITS)).toEqual([{ uniform: "u_screen" }, 0]);
  });

  it("should hand the graphics card the four corners every quad is drawn from", () => {
    const double = createContextDouble();
    const [, resources] = createResources(double.gl);
    const [target, data, usage] = callsOf(double, "bufferData").at(0) ?? [];

    expect(callsOf(double, "bindBuffer").at(0)).toEqual([double.gl.ARRAY_BUFFER, resources?.corners]);
    expect([target, usage]).toEqual([double.gl.ARRAY_BUFFER, double.gl.STATIC_DRAW]);
    expect(data).toEqual(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  });

  it("should read what is the same for the four corners of a quad once for each quad", () => {
    const double = createContextDouble();

    createResources(double.gl);

    expect(callsOf(double, "vertexAttribDivisor")).toEqual([EPaintAttribute.SPAN, EPaintAttribute.ACROSS, EPaintAttribute.DOWN, EPaintAttribute.SLANT, EPaintAttribute.TINT, EPaintAttribute.MODE].map(attribute => [attribute, 1]));
    expect(callsOf(double, "enableVertexAttribArray").map(([attribute]) => attribute)).toEqual([0, 0, 1, 2, 3, 4, 5, 6]);
  });

  it("should make its blank texture one texel that holds nothing", () => {
    const double = createContextDouble();
    const { gl } = double;

    createResources(gl);

    expect(callsOf(double, "texImage2D")).toEqual([[gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)]]);
  });

  it("should know where each program takes what it is told", () => {
    const double = createContextDouble();
    const [, resources] = createResources(double.gl);

    expect(resources?.paintSize).toEqual({ uniform: "u_size" });
    expect(resources?.viewUniforms).toEqual({
      bounds: { uniform: "u_bounds" },
      canvas: { uniform: "u_canvas" },
      first: { uniform: "u_first" },
      anchor: { uniform: "u_anchor" },
      across: { uniform: "u_across" },
      down: { uniform: "u_down" },
      scale: { uniform: "u_scale" },
      light: { uniform: "u_light" },
      dark: { uniform: "u_dark" },
      square: { uniform: "u_square" },
      grid: { uniform: "u_grid" },
    });
  });

  it("should fail with what the compiler says when the program that paints does not compile, and leave nothing behind", () => {
    const double = createContextDouble();

    double.failures.add("vertex");

    const [error, resources] = createResources(double.gl);

    expect(resources).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(double.live.size).toBe(0);
  });

  it("should take the first program back off the graphics card when the second does not link", () => {
    const double = createContextDouble();

    // The first program links, and the second does not.
    double.onCall = ({ name }) => {
      if (name === "linkProgram" && callsOf(double, "linkProgram").length === 2) {
        double.failures.add("link");
      }
    };

    const [error, resources] = createResources(double.gl);

    expect(resources).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toBe("A program does not link. the program is wrong");
    expect(double.live.size).toBe(0);
  });

  it("should fail when the context is lost while everything is made", () => {
    const double = createContextDouble();

    // The programs are made, and the context is lost before the texture is.
    double.onCall = ({ name }) => {
      double.isLost ||= name === "createTexture";
    };

    const [error, resources] = createResources(double.gl);

    expect(resources).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(error?.message).toBe("The context was lost while the renderer was made");
  });
});

describe("deleteResources", () => {
  it("should take everything that was made off the graphics card", () => {
    const double = createContextDouble();
    const [, resources] = createResources(double.gl);

    invariant(isDefined(resources), "the resources are made");

    deleteResources(double.gl, resources);

    expect(double.live.size).toBe(0);
  });
});
