import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createProgram } from "../../src/helpers/program.helper.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



describe("createProgram", () => {
  it("should compile the two shaders from their sources and link them into a program", () => {
    const double = createContextDouble();
    const [error, program] = createProgram(double.gl, "the vertex source", "the fragment source");

    expect(error).toBeNull();
    expect(program).not.toBeNull();
    expect(callsOf(double, "shaderSource").map(([, source]) => source)).toEqual(["the vertex source", "the fragment source"]);
    expect(callsOf(double, "createShader")).toEqual([[double.gl.VERTEX_SHADER], [double.gl.FRAGMENT_SHADER]]);
    expect(callsOf(double, "attachShader")).toHaveLength(2);
    expect(callsOf(double, "linkProgram")).toEqual([[program]]);
  });

  it("should let go of the shaders once the program has them, and keep the program", () => {
    const double = createContextDouble();
    const [, program] = createProgram(double.gl, "", "");

    expect([...double.live]).toEqual([program]);
  });

  it("should say what the compiler says when the vertex shader does not compile, and leave nothing behind", () => {
    const double = createContextDouble();

    double.failures.add("vertex");

    const [error, program] = createProgram(double.gl, "", "");

    expect(program).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toBe("A shader does not compile. ERROR: 0:1: the shader is wrong");
    expect(double.live.size).toBe(0);
    expect(callsOf(double, "createProgram")).toEqual([]);
  });

  it("should say what the compiler says when the fragment shader does not compile, and leave nothing behind", () => {
    const double = createContextDouble();

    double.failures.add("fragment");

    const [error, program] = createProgram(double.gl, "", "");

    expect(program).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toBe("A shader does not compile. ERROR: 0:1: the shader is wrong");
    expect(double.live.size).toBe(0);
  });

  it("should say what the linker says when the program does not link, and leave nothing behind", () => {
    const double = createContextDouble();

    double.failures.add("link");

    const [error, program] = createProgram(double.gl, "", "");

    expect(program).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toBe("A program does not link. the program is wrong");
    expect(double.live.size).toBe(0);
  });

  it("should say only that it failed when the context says nothing of why", () => {
    const double = createContextDouble();

    double.failures.add("mute").add("fragment");

    expect(createProgram(double.gl, "", "")[0]?.message).toBe("A shader does not compile.");

    double.failures.delete("fragment");
    double.failures.add("link");

    expect(createProgram(double.gl, "", "")[0]?.message).toBe("A program does not link.");
  });

  it("should say that the context gave no shader when it gives none", () => {
    const double = createContextDouble();

    double.failures.add("shader");

    const [error, program] = createProgram(double.gl, "", "");

    expect(program).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toBe("The context gave no shader");
  });

  it("should blame a lost context, not the shaders, when the context is lost", () => {
    const double = createContextDouble();

    double.isLost = true;

    const [error, program] = createProgram(double.gl, "", "");

    expect(program).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
  });
});
