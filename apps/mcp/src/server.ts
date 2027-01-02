import type { IAnswer, IGameSource } from "./types/index.ts";

import { Buffer } from "node:buffer";
import { McpServer } from "@modelcontextprotocol/server";
import { encodePng } from "@satd/picture";
import { version } from "../package.json" with { type: "json" };
import { TOOLS } from "./tools/index.ts";



/**
 * @description
 * What an AI is told of the server before it knows any of its tools
 */
const INSTRUCTIONS = "SATD designs TextDraw screens for SA-MP and open.mp servers: what players see in the game, such as a login, a shop or a speedometer. Screens are written as text in .tds files, and the Pawn code is made of them. Read get_guide before you write or change one. Then write it with write_screen, look at the picture, mend it, and export it with export_pawn.";

/**
 * @description
 * Turn what a tool answers into what goes to the AI
 *
 * @param answer - The answer
 * @returns A promise that settles with its text, and its picture where there is one
 */
async function toContent(answer: IAnswer): Promise<Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }>> {
  const { picture, text } = answer;

  return [
    { type: "text", text },
    ...picture === null ? [] : [{ type: "image" as const, data: Buffer.from(await encodePng(picture.width, picture.height, picture.pixels)).toString("base64"), mimeType: "image/png" }],
  ];
}

/**
 * @description
 * Make the server with all of its tools
 *
 * @param openGame - Gets what the server draws with, which is asked for once a tool is used for the first time
 * @returns The server, which is not connected yet
 */
export function createServer(openGame: () => Promise<IGameSource>): McpServer {
  const server = new McpServer({ name: "satd", title: "SATD", version, websiteUrl: "https://satd.ouss.es" }, { instructions: INSTRUCTIONS });
  let game: Promise<IGameSource> | undefined;

  for (const { description, input, isReading, isReplacing = false, name, run, title } of TOOLS) {
    server.registerTool(name, { title, description, inputSchema: input, annotations: { title, readOnlyHint: isReading, destructiveHint: isReplacing, openWorldHint: false } }, async (given) => {
      try {
        game ??= openGame();

        return { content: await toContent(await run(given, await game)) };
      }
      catch (error) {
        return { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true };
      }
    });
  }

  return server;
}
