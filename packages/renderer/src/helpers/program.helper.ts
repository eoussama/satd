import type { TResult } from "@eoussama/core";

import { isNil } from "@eoussama/core";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";



/**
 * @description
 * Say why a program could not be made: because the context is lost, or because of what the context says of it
 *
 * @param gl - The context
 * @param message - What went wrong, with what the context says of it
 * @returns The error
 */
function toProgramError(gl: WebGL2RenderingContext, message: string): RendererError {
  return gl.isContextLost()
    ? new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context was lost while a program was made")
    : new RendererError(ERendererErrorCode.PROGRAM_FAILED, message);
}

/**
 * @description
 * Compile a shader
 *
 * @param gl - The context
 * @param type - Which shader it is: the context's VERTEX_SHADER or its FRAGMENT_SHADER
 * @param source - Its source
 * @returns The shader, or an error that carries what the compiler says
 */
function compileShader(gl: WebGL2RenderingContext, type: GLenum, source: string): TResult<RendererError, WebGLShader> {
  const shader = gl.createShader(type);

  if (isNil(shader)) {
    return [toProgramError(gl, "The context gave no shader"), null];
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
    const error = toProgramError(gl, `A shader does not compile. ${gl.getShaderInfoLog(shader) ?? ""}`.trim());

    gl.deleteShader(shader);

    return [error, null];
  }

  return [null, shader];
}

/**
 * @description
 * Make a program from the sources of its two shaders.
 * Nothing is left on the graphics card when it fails, and the shaders are let go once the program has them.
 *
 * @param gl - The context
 * @param vertexSource - The source of its vertex shader
 * @param fragmentSource - The source of its fragment shader
 * @returns The program, or an error that carries what the compiler or the linker says
 */
export function createProgram(gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string): TResult<RendererError, WebGLProgram> {
  const [vertexError, vertex] = compileShader(gl, gl.VERTEX_SHADER, vertexSource);

  if (vertexError !== null) {
    return [vertexError, null];
  }

  const [fragmentError, fragment] = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);

  if (fragmentError !== null) {
    gl.deleteShader(vertex);

    return [fragmentError, null];
  }

  const program = gl.createProgram();

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
    const error = toProgramError(gl, `A program does not link. ${gl.getProgramInfoLog(program) ?? ""}`.trim());

    gl.deleteProgram(program);

    return [error, null];
  }

  return [null, program];
}
