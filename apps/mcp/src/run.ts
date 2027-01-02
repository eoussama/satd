import process from "node:process";
import { parseArgs } from "node:util";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { version } from "../package.json" with { type: "json" };
import { openGame } from "./core/game.helper.ts";
import { createServer } from "./server.ts";



/**
 * @description
 * What is said to someone who starts the server by hand
 */
const HELP = `SATD ${version}, TextDraws for SA-MP and open.mp designed together with your own AI.

This is an MCP server: your AI app starts it and talks to it. Put it into the settings of the app:

  {
    "mcpServers": {
      "satd": {
        "command": "npx",
        "args": ["-y", "@eoussama/satd-mcp", "--game", "C:/Games/GTA San Andreas"]
      }
    }
  }

  --game <folder>   The folder of the game, for its own letters and pictures. Optional. SATD_GAME does the same.
  --version         Show the version.
  --help            Show this.

More is at https://satd.ouss.es`;

const { values } = parseArgs({ options: { game: { type: "string" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" } }, strict: false });

if (values.help === true || values.version === true) {
  process.stdout.write(`${values.help === true ? HELP : version}\n`);
}
else {
  const folder = typeof values.game === "string" ? values.game : process.env.SATD_GAME;

  // What the server says of itself goes to the other output: this one is the AI app's.
  serveStdio(() => createServer(async () => openGame(folder)));
}
