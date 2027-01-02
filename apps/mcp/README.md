# SATD for your AI

TextDraws for [SA-MP](https://www.sa-mp.mp) and [open.mp](https://open.mp) servers, designed together with your own AI. This is an [MCP](https://modelcontextprotocol.io) server: it gives the AI app you already use the tools to write a screen, see it the way the game draws it, find what is wrong with it, and export its Pawn code.

It belongs to [SATD](https://satd.ouss.es), the TextDraw editor, and works without it being open.

> Make a speedometer for the bottom right, with the speed, the gear and a fuel bar that turns red when it is low. Export it for open.mp into `speedo.inc`.

## Setting it up

You need [Node.js](https://nodejs.org) 22 or later, and an AI app that takes MCP servers.

**Claude Code**

```sh
claude mcp add satd -- npx -y @eoussama/satd-mcp --game "/path/to/GTA San Andreas"
```

**Claude Desktop, Cursor, Windsurf and most others** have a file of settings for MCP servers, which takes this:

```json
{
  "mcpServers": {
    "satd": {
      "command": "npx",
      "args": ["-y", "@eoussama/satd-mcp", "--game", "C:/Games/GTA San Andreas"]
    }
  }
}
```

**Visual Studio Code** calls it `servers` and not `mcpServers`, in `.vscode/mcp.json`.

On Windows, an app that does not find `npx` takes `"command": "cmd"` with `"/c", "npx"` in front of the other arguments.

### The folder of your game

`--game` is the folder `gta_sa.exe` is in. The server reads the letters, the pictures and the models of the game from there, so the AI sees what your players will see. It changes nothing in it and sends nothing anywhere.

It is optional. Without it the letters are drawn from an open font, as high as the game's and about as wide, and pictures and models show as shapes. `SATD_GAME` in the environment does the same.

## What your AI can do with it

| Tool                   | What it does                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_guide`            | Tells the AI how a screen is written                                                                                                                          |
| `start_from_template`  | Gives it a whole screen to begin with: login, shop, inventory, speedometer, stats, scoreboard, dialog or phone                                                |
| `write_screen`         | Writes a screen into a `.tds` file of your project, says what is wrong with it and shows it                                                                   |
| `look_at_screen`       | Shows a screen on any size of display, a part of it close up, or over a screenshot                                                                            |
| `check_screen`         | Finds texts that do not fit, touch or overlap, what is hidden or off the screen, what is hard to click, letters the game lacks and the limits of the server   |
| `measure_text`         | Says how wide a text really is, and which letter size fits                                                                                                    |
| `compare_with_picture` | Holds a screen against a screenshot: a score from 0 to 100, and for each thing that is off how far to move it, its size, its font or its color                |
| `find`                 | Finds the pictures, models and colors of the game by what they show                                                                                           |
| `export_pawn`          | Makes the Pawn code, for open.mp or SA-MP, with functions that show and hide the screen and are called for clicks                                             |
| `import_pawn`          | Makes a screen of TextDraws that are in a script already                                                                                                      |
| `open_in_editor`       | Opens the screen in SATD in your browser, where you change it by hand, and gives a link to share, with a password if you want one                             |

Screens are [plain text](https://github.com/eoussama/satd/blob/master/docs/dsl.md), in files of your own project. They go into version control with your scripts, and SATD opens them.

## What it never does

- It sends nothing anywhere: it opens no connection, counts nothing and reports nothing. What your AI app sends to its own AI is between you and that app.
- It reads and writes no other files than screens, pictures you name, and scripts you name. It writes over nothing but screens, unless it is told to.
- It comes with no file of the game.

## License

[MIT](https://github.com/eoussama/satd/blob/master/LICENSE), by [Oussama Essamadi](https://ouss.es). What it has in it of others, and under which licenses, is in `NOTICES.txt`.

SATD is not affiliated with Rockstar Games, Take-Two Interactive, SA-MP or open.mp.
