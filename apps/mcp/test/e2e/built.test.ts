import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { isBuiltin } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { readPicture } from "@satd/picture";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { version } from "../../package.json" with { type: "json" };
import { buildGame } from "../builders/game.builder.ts";



/**
 * @description
 * The server as it is published: one file, which is started as an AI app starts it
 */
const SERVER = join(import.meta.dirname, "../../dist/index.js");

/**
 * @description
 * What came back of a tool
 */
interface IResult {

  /**
   * @description
   * What the tool answers
   */
  readonly content: ReadonlyArray<{ readonly type: string; readonly text?: string; readonly data?: string; readonly mimeType?: string }>;

  /**
   * @description
   * Whether it could not do what it was asked
   */
  readonly isError?: boolean;
}

let server: ReturnType<typeof spawn>;
let folder = "";
let count = 0;
let others = "";
const waiting = new Map<number, (message: { readonly result?: unknown; readonly error?: unknown }) => void>();

/**
 * @description
 * Ask the server something in the words of the protocol
 *
 * @param method - What is asked
 * @param params - What goes with it
 * @returns A promise that settles with the result
 */
async function ask<T>(method: string, params: unknown = {}): Promise<T> {
  const id = ++count;

  server.stdin?.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);

  return new Promise((settle, fail) => {
    waiting.set(id, ({ error, result }) => error === undefined ? settle(result as T) : fail(new Error(JSON.stringify(error))));
  });
}

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "satd-built-"));
  server = spawn(process.execPath, [SERVER, "--game", await buildGame()], { cwd: folder });

  let rest = "";

  server.stderr?.on("data", (data: Uint8Array) => {
    others += String(data);
  });
  server.stdout?.on("data", (data: Uint8Array) => {
    const lines = `${rest}${String(data)}`.split("\n");

    rest = lines.pop() ?? "";

    // Every line is a message of the protocol, and nothing else is ever written there: an app would take it for one.
    lines.forEach((line) => {
      const message = JSON.parse(line) as { readonly id: number; readonly result?: unknown; readonly error?: unknown };

      waiting.get(message.id)?.(message);
    });
  });
});

afterAll(() => {
  server.kill();
});

describe("the built server", () => {
  it("should say what it is to an app that starts it", async () => {
    const { instructions, serverInfo } = await ask<{ readonly instructions: string; readonly serverInfo: unknown }>("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });

    server.stdin?.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
    expect(serverInfo).toMatchObject({ name: "satd", version });
    expect(instructions).toContain("get_guide");
  });

  it("should tell of its tools with what each takes", async () => {
    const { tools } = await ask<{ readonly tools: ReadonlyArray<{ readonly name: string; readonly inputSchema: unknown; readonly annotations: unknown }> }>("tools/list");

    expect(tools.map(({ name }) => name)).toEqual(["get_guide", "start_from_template", "write_screen", "look_at_screen", "check_screen", "measure_text", "compare_with_picture", "find", "export_pawn", "import_pawn", "open_in_editor"]);
    expect(tools[2]).toMatchObject({ inputSchema: { type: "object", required: ["file"] }, annotations: { readOnlyHint: false, destructiveHint: false } });
    // All of it is read by the AI before every talk, so it is kept short.
    expect(JSON.stringify(tools).length).toBeLessThan(15_000);
  });

  it("should write a screen into the folder it is started in, and show it with the files of the game", async () => {
    const { content, isError } = await ask<IResult>("tools/call", { name: "write_screen", arguments: { file: "screens/a.tds", text: "a { font: 4; text: \"hud:radar_cash\"; position: 0 0; text-size: 640 448; color: #FFFFFF; }" } });

    expect(isError).toBeFalsy();
    expect(content[0]?.text).toContain("1 TextDraw.");
    expect(content[1]?.mimeType).toBe("image/png");
    await expect(readFile(join(folder, "screens/a.tds"), "utf8")).resolves.toContain("radar_cash");

    const picture = await readPicture(Uint8Array.from(atob(content[1]?.data ?? ""), letter => letter.charCodeAt(0)));

    expect([picture.width, picture.height]).toEqual([1280, 720]);
    expect(Array.from(picture.pixels.subarray((360 * 1280 + 640) * 4, (360 * 1280 + 640) * 4 + 4))).toEqual([255, 0, 0, 255]);
  });

  it("should tell what is wrong where it cannot do something, and go on", async () => {
    await expect(ask<IResult>("tools/call", { name: "look_at_screen", arguments: { file: "none.tds" } })).resolves.toMatchObject({ isError: true, content: [{ text: expect.stringContaining("There is no file at") as string }] });
    await expect(ask<IResult>("tools/call", { name: "find", arguments: { what: "sound" } })).resolves.toMatchObject({ isError: true });
    await expect(ask<IResult>("tools/call", { name: "get_guide", arguments: {} })).resolves.toMatchObject({ content: [{ text: expect.stringContaining("# Writing TextDraw screens as text") as string }] });
    expect(others).toBe("");
  });

  it("should say its version and how it is set up to someone who starts it by hand", () => {
    expect(spawnSync(process.execPath, [SERVER, "--version"], { encoding: "utf8" }).stdout.trim()).toBe(version);
    expect(spawnSync(process.execPath, [SERVER, "--help"], { encoding: "utf8" }).stdout).toContain("\"mcpServers\"");
  });

  it("should need no package beside it, and hold nothing that tells anybody of what it does", async () => {
    const code = await readFile(SERVER, "utf8");
    const from = [...code.matchAll(/(?:^|[;}\n])import[^"'();]*?from\s*["']([^"']+)["']/g)].map(([, name]) => name ?? "");

    expect(from.length).toBeGreaterThan(3);
    expect(from.filter(name => !isBuiltin(name))).toEqual([]);
    // Nothing of it can go anywhere: what opens a connection is not brought in, and neither is what measures the calls of the protocol.
    expect(from.filter(name => /^(?:node:)?(?:dgram|dns|http|http2|https|net|tls)\b/.test(name))).toEqual([]);
    expect(code).not.toMatch(/@opentelemetry|opentelemetry\.js|\bfetch\(/);
  });
});
