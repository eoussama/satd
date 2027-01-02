# The game files the editor reads

This is the reference for the packages that read the game's own files in the browser. `@satd/fonts` reads the file of glyph widths, and `@satd/assets` reads the texture dictionaries, which hold the font sheets and the sprites. The models have a reference of their own, [The models a preview draws](models.md). It gives each format in enough detail to write a parser from, the contents of the files that matter, and what reading them costs.

How the game turns these files into pixels on the screen is a separate subject, covered in [How the game draws a TextDraw](rendering.md), and is not repeated here.

Every statement was checked against the source it names in [Sources](#sources), and the layouts against real files. Where something could not be checked, the text says so.

## Contents

- [Policy](#policy)
- [Which file is for what](#which-file-is-for-what)
- [With no files](#with-no-files)
- [Getting the files in a browser](#getting-the-files-in-a-browser)
- [data/fonts.dat](#datafontsdat)
- [Texture dictionaries (TXD)](#texture-dictionaries-txd)
- [models/fonts.txd](#modelsfontstxd)
- [Sprite libraries](#sprite-libraries)
- [Models](#models)
- [Budgets](#budgets)
- [Sources](#sources)

## Policy

The editor ships no file made by Rockstar, whole or in part, converted or not. That covers the font atlases, the width tables of `fonts.dat`, the sprites, the models, the lists that say which model a number is, and anything cut out of them. The repository holds none, the published site serves none, and the tests use files they generate themselves. Two things show what is drawn from such files, and are named here for that.

The two pictures of the editor in the README show a screen as it draws it once it was given the game's files, with letters of the game on it. They are not part of the published site.

And the editor comes with five pictures of the running game, the backgrounds in [`apps/editor/public/backgrounds`](../apps/editor/public/backgrounds), which players took and gave away, and which the owner of the project decided to ship. They are no files of the game, but what they show is Rockstar's, so they are not under the license of the project. Their folder says so, with who made each and how they are taken out. So does [`apps/editor/public/templates`](../apps/editor/public/templates), which has a picture of each template in each of its colors, with letters and icons of the game on it.

Fonts, sprites and models are read in the browser from the copy of the game the user has installed. The files stay on the user's machine: they are parsed in the page, kept in the browser's own storage for that site, and never uploaded.

What SA-MP and open.mp add as data is carried, by the owner's decision. It is what a script writes or a user looks for: numbers, names and colors, with no file behind them. `@satd/catalog` holds it, and each of its tables says in the code where it comes from:

| What                                                                                                     | Where it comes from                                                                                                       |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| The client's 256 vehicle colors                                                                          | The code of the 0.3.7 client. The documentation of open.mp has the same 256                                               |
| The names of skins, vehicles, weapons, vehicle parts, the objects SA-MP adds and some objects of the map | The documentation and the model library of open.mp                                                                        |
| What the client declares that no file of a player does: 45 skins and 4 objects                           | The definition files the client serves the game, and for skins 300 to 311 open.mp's library and two gamemodes             |
| The names of the sprites a TextDraw can use, and of the weapon icons                                     | The documentation of open.mp, and for the two libraries it leaves out the names in the stock files. No picture is carried |
| The names of colors, and the colors the text of a TextDraw switches to                                   | The documentation of open.mp                                                                                              |

The models SA-MP adds are files like the game's, and are not carried: they are read from the player's own SA-MP, as the next sections say. The game's own colors of a vehicle, which `carcols.dat` lists by model, are read from the player's file too.

Two consequences shape everything below. The editor must be useful before the user has given it any file, and giving it the two font files must be as easy as a browser allows.

## Which file is for what

Paths are relative to the game's folder. Sizes are those of the stock PC files described in [Sources](#sources).

| To draw                              | The editor needs                                                             | Size                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Text in fonts 0 to 3                 | `models/fonts.txd` and `data/fonts.dat`                                      | 524,584 and 3,576 bytes                                         |
| The buttons a token draws in a text  | `models/pcbtns.txd`                                                          | Not measured                                                    |
| Sprites from `hud`                   | `models/hud.txd`                                                             | 51,624 bytes                                                    |
| Sprites from the other libraries     | The library's file in `models/txd/`, for example `models/txd/ld_spac.txd`    | 6,568 to 605,368 bytes each                                     |
| Sprites from `particle`              | `models/particle.txd`                                                        | 650,536 bytes                                                   |
| Sprites from `samaps`, `vehicleprev` | `SAMP/samaps.txd`, `SAMP/vehicles128.txd`, which the SA-MP installer adds    | Not measured                                                    |
| Custom sprites (`mdl-...`)           | The TXD the server hands its players, which the user supplies                | Any                                                             |
| Model previews                       | The game's folder: the archives and the files listed under [Models](#models) | About 0.9 GB, of which a preview reads a fraction of a megabyte |

Fonts need exactly two files, half a megabyte together. Nothing else is needed for text, in any font, at any size, but for the pictures of the buttons.

A token such as `~u~` draws the picture of a button in a text. On PC the game has four of them, up, down, left and right, which its font code loads from `models/pcbtns.txd` as the textures `up`, `down`, `left` and `right`. It is a texture dictionary like the others, read with the same parser. The copy of the game examined does not have the file, so nothing of it was measured. How a button is drawn is in [Inline tokens](rendering/tokens.md#buttons).

## With no files

What the editor can do before it has been given anything, and what it cannot.

| Exact without any file                                    | Needs the font files                              | Needs a sprite or model file       |
| --------------------------------------------------------- | ------------------------------------------------- | ---------------------------------- |
| Every property of every TextDraw, in the game's own units | The shape of each glyph                           | The picture inside a sprite        |
| Reading and writing Pawn code and the project file        | The width of each glyph, so the width of any text | The picture inside a model preview |
| Positions, and the rectangle of a sprite or a preview     | Where a text wraps, so how many lines it has      |                                    |
| Colors                                                    | The height of a box around wrapped text           |                                    |
| A box whose text is the one-glyph placeholder `_`         |                                                   |                                    |
| Every check a linter makes on the code                    |                                                   |                                    |

Without the font files the editor draws text with a stand-in, a font the browser already has, and says so on the canvas. The widths of a stand-in are not the game's, so a text may wrap elsewhere in the game. A sprite or a preview without its file is drawn as its rectangle with its name.

The widths come from `data/fonts.dat`, a Rockstar file, so they are not shipped either. That is why the font files are asked for first and as early as possible.

## Getting the files in a browser

A page cannot read a folder on its own. The user must hand the files over, and browsers differ in how that can be done.

| Way                                               | Chrome and Edge | Firefox | Safari | Notes                                                           |
| ------------------------------------------------- | --------------- | ------- | ------ | --------------------------------------------------------------- |
| File input, one or several files                  | Yes             | Yes     | Yes    | Works everywhere                                                |
| Dropping files on the page                        | Yes             | Yes     | Yes    | The same files as a file input gives                            |
| File input for a whole folder (`webkitdirectory`) | 7               | 50      | 11.1   | Gives every file under the folder with its relative path        |
| Directory picker (`showDirectoryPicker`)          | 86              | No      | No     | Gives a handle that can be kept and used again on a later visit |

Numbers are the first version with support. Under Chrome and Edge, here and in the next table, the number is Chrome's. Edge took Chrome's engine at version 79 and has the same number from there on; for the two entries older than that, the folder input and `persist`, Edge's own numbers are 13 and 79. On phones the folder input arrived late (Chrome for Android 132, Firefox for Android 142, Safari on iOS 18.4) and the directory picker exists only in Chrome for Android 132 and later.

### The directory picker and Program Files

Chromium refuses to hand a page certain folders through the directory picker, whatever the user chooses. On Windows the list includes, with everything beneath them:

- `Program Files`, `Program Files (x86)` and the 64-bit `Program Files` as seen from a 32-bit process
- `Windows`
- The roaming, local and common application data folders

It also refuses the home folder, the desktop, Documents and Downloads themselves, but allows the folders inside them.

The usual install folders of the disc version and of Steam are both under `Program Files (x86)`, so for a player who kept them the directory picker cannot open the game's folder. The picker is still worth offering, for the users whose game lives elsewhere and because its handle can be remembered: Chromium lets the user allow a site to use a folder on every visit, after which the handle stored by the page works without another prompt.

### What follows for onboarding

- The first thing offered is a plain file input and a drop target that ask for two named files, `fonts.txd` and `fonts.dat`. The list of refused folders belongs to the File System Access interface, which the directory picker is part of and a plain file input is not.
- Files are recognized by name and checked by content, never trusted by name alone. A user will drop the wrong `fonts.txd` sooner or later.
- The folder input is the fallback for everything beyond fonts, since sprites are a few dozen files in two folders. Whether Chromium applies its list to a folder input was not tested.
- The directory picker is an extra for Chromium, never the only way.

### Keeping the files between visits

What the user hands over is copied into the origin private file system, a storage area that belongs to the site and that no other site or program sees.

| Fact                                | Chrome and Edge       | Firefox                                   | Safari                 |
| ----------------------------------- | --------------------- | ----------------------------------------- | ---------------------- |
| Origin private file system          | 86                    | 111                                       | 15.2                   |
| Fast synchronous access in a worker | 102                   | 111                                       | 15.2                   |
| How much a site may store           | Up to 60% of the disk | The smaller of 10% of the disk and 10 GiB | Around 60% of the disk |
| Asking for persistence (`persist`)  | 55                    | 57                                        | 15.2                   |

One rule decides the design. Safari, when its tracking prevention is on, deletes everything a site stored by script if the user has not interacted with the site for seven days of browser use. Other browsers delete only under storage pressure, and rarely. So the stored copy is a cache: the editor must work when it is gone, notice that it is gone, and ask for the files again without losing the user's project. The project itself therefore cannot live only in that storage.

Of the archives of models only what the previews in use were made of is stored, as if the archive were a folder: `models/gta3.img/infernus.dff`. How much that is stands under [Sizes](#sizes). So a project with previews opens with no folder at hand. A folder can also be made of the kept files, each read from the storage when a preview first needs it. When the folder is given again, each file is held against what the folder has now, those out of archives included.

What is stored is the files as given, not what was decoded from them. Decoding is fast enough to repeat on every start (see [Budgets](#budgets)), and the original bytes are what a later version of the parser will want.

## data/fonts.dat

A text file that holds, for each of two font tables, the width of every glyph. The stock file is 3,576 bytes, 103 lines ending in a carriage return and a line feed, with no line end after the last.

### Format

The file is read line by line, a line being at most 511 bytes; a longer one is read in pieces. Before a line is looked at, every byte below 32, every byte from 128 up and every comma in it becomes a space, and leading spaces are dropped. The bytes from 128 up are part of that because the game compares each byte as a signed number; the stock file has 145 of them, all in comments.

| Line                        | Meaning                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Empty, or starting with `#` | Skipped                                                                              |
| `[TOTAL_FONTS]`             | The next line holds the number of fonts. The game reads it and does nothing with it  |
| `[FONT_ID]`                 | The next line holds the number of the table that the following sections fill, from 0 |
| `[PROP]`                    | The next 26 lines hold 8 integers each: the 208 proportional widths, in order        |
| `[UNPROP]`                  | The next line holds one integer: the width used when proportional is off             |
| `[REPLACEMENT_SPACE_CHAR]`  | The next line holds one integer, kept after the 208 widths                           |
| Anything else               | Ignored                                                                              |

A section name is the first word of its line and must match exactly, capitals and brackets included; what follows it on the line is ignored. The value lines are taken as they come: the game does not skip a comment or an empty line between a section name and its values, or inside the 26 lines of `[PROP]`. Whatever follows the integers on a line is ignored, which is how the stock file carries a comment on every row. Integers are separated by spaces or tabs, and by commas, since those have become spaces. Every value is stored in one unsigned byte.

A value line with fewer integers than its section asks for does not stop the game: it keeps the numbers the line before left behind. A parser must not copy that; such a line is an error.

The stock file has this shape:

```text
[TOTAL_FONTS]
2

[FONT_ID]
0

[PROP]
12  13  13  28  28  28  28  8     # a comment, which the game ignores
...25 more lines...

[UNPROP]
27

[REPLACEMENT_SPACE_CHAR]
10

[FONT_ID]
1
...the same three sections...
```

### The two tables

Each table is 210 bytes in the game: the 208 widths, then the replacement space value, then the fixed width.

| Table | Comment in the file | Used by TextDraw fonts | Texture | Fixed width | Replacement space | Sum of the 208 widths |
| ----- | ------------------- | ---------------------- | ------- | ----------- | ----------------- | --------------------- |
| 0     | GOTHIC              | 0 and 2                | `font2` | 27          | 10                | 4479                  |
| 1     | GTA HEADER          | 1 and 3                | `font1` | 20          | 10                | 3906                  |

Table 0 starts `12 13 13 28 28 28 28 8` and ends `26 26 26 21 25 30 27 27`. Table 1 starts `15 9 17 27 20 34 23 12` and ends `19 19 19 19 21 19 10 9`. The sums are there so that a test can tell the stock tables without holding them.

Slot n of a table is the glyph in cell n of the texture, counted along the rows. The first font of each texture maps byte b of the text to slot b - 32. The second font of each texture (fonts 2 and 3) reaches its glyphs, which sit in the higher slots, through a remapping that belongs to the drawing rules.

Which fixed width goes with which table is a trap. Another editor, whose tables are otherwise right, pairs 27 with the table that starts `15 9 17 27` and 20 with the other, the opposite of the file. The file is the authority: table 0, which starts `12 13 13 28`, has 27.

### Validation

A parser should read the way the game does and then check what it got:

- Both tables 0 and 1 are present, and no other.
- Each has exactly 208 widths, a fixed width and a replacement space value, and every value line held all its integers.
- Every value is an integer from 0 to 255.
- `[TOTAL_FONTS]`, when present, says 2. A different number is worth a warning, not a refusal, since the game ignores it.

A file that fails is refused with the reason; a half-read table must never reach the renderer.

A file that passes is then compared with the stock one by its SHA-256:

```text
0b6ecb4493b0261eece4b025e31aa7b55ae68ca8529c4f7064b5b3b7297c913c
```

A different hash is not an error. Modified files circulate: of the three other copies found while writing this, none equals the stock one, and in one of them the two tables are identical. With such a file the preview matches that user's game and not other players'. The editor says which it is, stock or modified, wherever it names the loaded fonts.

The hash is that of the file in one public copy of the PC version, whose keepers say their hashes are not a certificate of a retail disc. Its two tables equal, value for value, the tables embedded in another editor.

## Texture dictionaries (TXD)

A TXD is a RenderWare file that holds named textures. Fonts and sprites are both read from TXDs, with the same parser.

### Chunks

The file is a tree of chunks. Every chunk starts with a 12-byte header of three little-endian 32-bit integers:

| Offset | Field      | Meaning                                                                                    |
| ------ | ---------- | ------------------------------------------------------------------------------------------ |
| 0      | Type       | What the chunk is                                                                          |
| 4      | Size       | Length of what follows the header, in bytes                                                |
| 8      | Library id | The RenderWare version that wrote it. San Andreas files have `0x1803FFFF`, version 3.6.0.3 |

The library id packs the version with a build number. When any of its upper 16 bits is set, the version is `(((id >> 14) & 0x3FF00) + 0x30000) | ((id >> 16) & 0x3F)`, which makes `0x36003` of `0x1803FFFF`. An id with none of them set is an older one that holds the version alone, and the version is `id << 8`.

The game looks for a chunk by its type, and skips the chunks of any other type on the way. It refuses the chunk it finds when a RenderWare older than 3.4.0.0, which is `0x34000`, or newer than its own 3.6.0.3 wrote it. The version of a chunk it skips is not looked at.

A TXD uses four types:

| Type   | Name               | Holds                                            |
| ------ | ------------------ | ------------------------------------------------ |
| `0x16` | Texture dictionary | The whole file                                   |
| `0x01` | Struct             | The data of the chunk it is in                   |
| `0x15` | Texture native     | One texture                                      |
| `0x03` | Extension          | Optional additions. Empty in every file examined |

They nest like this:

```text
Texture dictionary
  Struct                 4 bytes: texture count (uint16), device id (uint16)
  Texture native         once per texture
    Struct               the header below, an optional palette, then the pixel data
    Extension
  Extension
```

The device id is 2 in every stock file examined. Nothing in the game asks for that: it reads the field and does nothing with it, so a dictionary with another number there loads all the same.

The game reads as many texture natives as the count says, one after the other, and nothing after them. When it cannot read one of them it gives up the whole dictionary, and no texture of the file is to be had. So a parser reads a file whole or refuses it whole.

It looks for each texture native from where it stopped reading the one before, which is behind the last level it read, and not from the end of that chunk. In a file of the game that place is where the extension of the texture starts, and the search steps over it. The two differ in a file whose struct holds more than the game reads: see [Mip levels](#mip-levels).

A parser must walk the chunks by their sizes and skip any type it does not know, not assume this exact sequence: an extension may have content, and a file made by a tool may hold chunks the game's files do not.

### The texture header

The struct inside a texture native starts with an 88-byte header. Offsets are from the start of the struct's data, after its 12-byte chunk header.

| Offset | Size | Type   | Field                                                                                                             |
| ------ | ---- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| 0      | 4    | uint32 | Platform. 9 for the PC version of San Andreas (Direct3D 9); 8 in files made for the earlier games                 |
| 4      | 4    | uint32 | Filter and addressing: bits 0 to 7 filter mode, bits 8 to 11 addressing along u, bits 12 to 15 along v            |
| 8      | 32   | bytes  | Name, ended by a zero byte                                                                                        |
| 40     | 32   | bytes  | Mask name, ended by a zero byte. Empty in every stock file examined                                               |
| 72     | 4    | uint32 | Raster format, see below                                                                                          |
| 76     | 4    | uint32 | Direct3D format, see below                                                                                        |
| 80     | 2    | uint16 | Width                                                                                                             |
| 82     | 2    | uint16 | Height                                                                                                            |
| 84     | 1    | uint8  | Depth in bits per pixel: 16 for compressed textures, 32 for the uncompressed ones examined, 8 or 4 with a palette |
| 85     | 1    | uint8  | Number of mip levels                                                                                              |
| 86     | 1    | uint8  | Raster type. 4, a texture                                                                                         |
| 87     | 1    | uint8  | Flags: bit 0 has alpha, bit 1 cube map, bit 2 the graphics card makes the mip levels, bit 3 compressed            |

Then, in order:

1. A palette, only when the raster format says so. An 8-bit palette is 256 entries of 4 bytes: red, green, blue, alpha. A 4-bit palette is 32 entries of the same 4 bytes, whatever the depth: that is what the game's own code writes and would read, and it looks at the 4-bit flag first. No stock file examined has a palette.
2. For each mip level the file holds: a uint32 giving the length of the level's data in bytes, then the data. How many it holds is under [Mip levels](#mip-levels).

A name is the bytes up to the first zero byte, and what follows that byte is not always zero. In the 504 stock textures examined the name fields are clean, but 308 of the mask fields start with a zero byte and then hold leftover bytes. A parser that only strips zero bytes from the end reads those as names. A name that fills its 32 bytes with no zero byte among them is cut by the game at 31 characters.

The game compares the names of textures without regard to the case of the letters a to z, and of those only: it brings these 26 letters to capitals and compares every other byte as it is. Two names that differ in the case of an accented letter are two names to it. When a dictionary holds several textures of one name, the game finds the one that comes last in the file. The stock files mix cases freely (`radar_ZERO`, `Health`, `DUALITY`), the game finds a dictionary by an uppercase form of its name, and every tool read for this document lowercases texture names before comparing them.

Filter mode is 1 for nearest, 2 for linear, 3 to 6 for the four mip variants. Addressing is 1 for wrap, 2 for mirror, 3 for clamp, 4 for border. Of the 504 stock textures examined, 503 say nearest and all say wrap. The game sets the filter itself when it draws text and sprites, so the renderer does not take its sampling from these fields.

The game reads platform 9 and no other. It refuses a texture that names another platform, and the whole dictionary with it. That goes for platform 8, which the files of the earlier games have and which a tool written for those games can still write. Such a file differs in two fields: offset 87 holds the compression as a number, 1 to 5 for DXT1 to DXT5 and 0 for none, and offset 76 is not a format code. The game never gets as far as reading them. The stock files examined are all platform 9. A parser refuses what the game refuses and says why, since a texture the game cannot read shows nothing on a server either.

### Raster format

A set of bits. The low byte is zero in every file examined, and it has to be: the game keeps the bits `0xFF00` of the field and then compares what it kept with the field itself, so it refuses a texture whose raster format has any other bit set.

| Bits     | Meaning                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `0x0F00` | Pixel format: `0x0100` 1555, `0x0200` 565, `0x0300` 4444, `0x0400` luminance 8, `0x0500` 8888, `0x0600` 888, `0x0A00` 555 |
| `0x1000` | Mip levels were generated automatically                                                                                   |
| `0x2000` | 8-bit palette                                                                                                             |
| `0x4000` | 4-bit palette                                                                                                             |
| `0x8000` | Has mip levels                                                                                                            |

For a compressed texture the pixel format names the format the data would have uncompressed, and tells DXT1 with one bit of alpha (1555) from DXT1 without (565).

The game cannot make a texture with a 4-bit palette. It refuses a raster format that has the 4-bit flag beside a pixel format, and what it makes of the flag without one does not match the header. Either way the texture is refused before its palette is read, and the dictionary with it.

With an 8-bit palette the pixel format has to be 888 or 8888, which is the format of the palette's colors, and the Direct3D format is 41. The game asks the graphics card too: it refuses the texture on a card that takes no paletted textures, and an 8888 one on a card whose palettes hold no alpha.

### Direct3D format

This field alone does not say how to read the data. The game goes by the compressed flag of the header first, bit 3 at offset 87.

With the flag, the data is compressed, and this field names how:

| Value                      | Data                                                     |
| -------------------------- | -------------------------------------------------------- |
| The four characters `DXT1` | DXT1 blocks                                              |
| `DXT3`                     | DXT3 blocks                                              |
| `DXT5`                     | DXT5 blocks                                              |
| `DXT2`, `DXT4`             | As DXT3 and DXT5, with color already multiplied by alpha |

The four characters are stored in order, so `DXT1` is the integer `0x31545844`. The game does not check that a flagged texture names one of these: it hands the data to the graphics card under whatever format the field names, if the card has it. No file examined names another, and a parser gives such a texture no layout.

Without the flag, the raster format's pixel format says what the data is. This field then has to hold the Direct3D format that goes with that pixel format, or the game refuses the texture:

| Pixel format | Direct3D format | Bytes per pixel | Layout                                                                                                       |
| ------------ | --------------- | --------------- | ------------------------------------------------------------------------------------------------------------ |
| 8888         | 21              | 4               | Blue, green, red, alpha                                                                                      |
| 888          | 22              | 4               | Blue, green, red, one unused byte                                                                            |
| 1555         | 25              | 2               | A little-endian word: alpha in bit 15, red in bits 10 to 14, green in bits 5 to 9, blue in bits 0 to 4       |
| 555          | 24              | 2               | As 1555, with bit 15 unused                                                                                  |
| 565          | 23              | 2               | A little-endian word: red in bits 11 to 15, green in bits 5 to 10, blue in bits 0 to 4                       |
| 4444         | 26              | 2               | A little-endian word: alpha in bits 12 to 15, red in bits 8 to 11, green in bits 4 to 7, blue in bits 0 to 3 |
| Luminance 8  | 50              | 1               | One gray level, taken for red, green and blue                                                                |

So a texture that names `DXT1` here and does not have the flag is not read as DXT1. It is refused.

One kind of texture without the flag goes by this field after all: one that is no cube map and whose raster format names neither a pixel format nor a palette, so that it is 0 or holds only the two bits for mip levels. The game makes it from the Direct3D format alone, gives it the raster format that goes with that one, and then compares it with the header as it does any other. So it refuses the formats RenderWare has a raster format for: those of the table, 41 of a palette, the five of DXT, and those of a depth buffer, 70 to 80, 82 and 83. It takes any other that the graphics card has, such as 51, a gray level and an alpha of 8 bits each. No file examined holds such a texture. A parser keeps it and gives it no layout, as it does a compressed one whose format is not DXT.

A cube map, bit 1 of the flags at offset 87, is read only when it is flagged as compressed. Without that flag the game makes the cube texture and then compares the Direct3D format of the header with one it never set for a raster made that way, so it refuses the texture whatever the header names. A parser refuses it too. A compressed one holds the levels of six faces, one face after the other, and the game reads them all: a parser does the same, and keeps the levels of the first face.

A channel of fewer than 8 bits is scaled to the range 0 to 255: four bits times 17, five and six bits by repeating their high bits as in a DXT block below, one bit to 0 or 255. A format without alpha is opaque. Only the first two rows occur in the stock files examined, where both were read this way and matched another tool's pictures. The layouts of the other rows are as another library reads them and were not compared with a file; that library scales five bits by rounding, which differs from repeating the high bits by at most one level.

With an 8-bit palette, the data of a level is one byte per pixel, the number of a palette entry. The game hands the palette to the graphics card as the file has it, alpha included, and never looks at the alpha flag of the header for it. It flags the texture by the pixel format: 8888 has alpha, and 888 has none. That flag says when the game blends the texture, and not what its pixels hold. A card whose palettes hold alpha draws the alpha of an entry wherever it blends, for an 888 palette as for an 8888 one, and it is the only kind of card the game makes a texture with an 8888 palette on. So a parser keeps an entry's alpha for either palette, whatever the header flags, and tells the flag beside it. On a card whose palettes hold no alpha an 888 palette is opaque throughout. A 4-bit palette has no pixels to read, since the game refuses the texture.

What the game's own files use, counted in two ways:

| Format            | The 504 font and sprite textures examined | A catalog of 32,216 model textures |
| ----------------- | ----------------------------------------- | ---------------------------------- |
| DXT1              | 323                                       | 29,113                             |
| DXT3              | 145                                       | 2,189                              |
| 888 uncompressed  | 16                                        | 785                                |
| 8888 uncompressed | 20                                        | 118                                |
| 1555 uncompressed | 0                                         | 11                                 |
| DXT5              | 0                                         | 0                                  |

So DXT1, DXT3 and three uncompressed layouts cover the game's own files. DXT5 appears in neither count; it and palettes are for textures made by players.

### Mip levels

Level 0 is the full size. Level n is `max(1, width >> n)` by `max(1, height >> n)`. Each level is stored whole, with its own length in front. The editor only ever needs level 0, and skips the rest by their lengths.

The file holds as many levels as the count at offset 85 says, with one exception. A texture whose levels the graphics card makes holds level 0 alone, whatever its count: the game writes the count the texture has on the card, and stops after the first level. Bit 2 of the flags at offset 87 marks such a texture, and a parser goes by that bit.

The game itself goes by what it can do. It has the card make the levels of a texture whose raster format has both `0x8000` and `0x1000`, when the card can do that for the texture's format, and then reads one level. It refuses a texture that has the bit and that it cannot treat that way. Two kinds no card changes that for, and a parser refuses them: a texture that has the bit and whose raster format lacks either of the two, and one that has the bit and a palette without being flagged as compressed, which the game never has a card make the levels of.

The count can be zero, and a level can be stored shorter than its layout takes. The game refuses neither. It makes the texture from the header before it reads a level, then reads into it as many bytes as each stored length says, and a texture with no level is given nothing at all. What the file does not hold is left as the texture's memory was. Direct3D does not say what a new texture holds, and the game keeps the textures it lets go of to hand one out again for a new texture of the same format and size, so what shows can be nothing or an older picture. Neither can be told from the file.

A parser reads such a texture as the game does, and decodes it with zero for every byte the file lacks: black, without alpha in the layouts where every pixel has an alpha of its own (DXT3, DXT5, 8888, 4444 and 1555), opaque in the others, DXT1 among them, and the first entry of a palette. A stored length that is longer than the layout takes is not something to copy from the game, which writes past the texture: a parser ignores the bytes beyond what the level takes.

A count of zero does not always mean that the file holds no level. Tools write it: of the 12,327 textures in the custom dictionaries of three gamemodes, six have a count of zero, in four dictionaries, and each has its one level stored all the same, whole, behind its header. The game reads none of it, and does not step over it either. It looks for the next texture from where it stopped, so it takes the bytes of that level for the headers of chunks. Worked through on the four files, the search leaves the file in three of them, and the game gives those dictionaries up. In the fourth the texture is the last one, the game looks for nothing after it, and the dictionary loads with that one texture never written. A parser does the same: it looks for the next texture from behind the last level the game reads, and refuses the file when it comes to none. That goes for whatever a struct holds behind the levels the game reads, more levels than the header counts among it.

Two things in a header make the game read into no memory at all, which its code does not guard against, so a file with either should crash it. One is a count of more levels than the texture has: the game makes every level down to 1 by 1 when the raster format has `0x8000`, and one level when it does not. The other is an 8-bit palette on a texture that is flagged as compressed, which is made without a place for one. No file examined has either, and nothing of this was seen in the game. A parser reads both without a word.

Every one of the 504 font and sprite textures examined has exactly one level, of the length its layout takes. In the custom dictionaries no level at full size is stored shorter or longer than its layout takes, and 14 of the smaller levels are stored shorter.

### DXT blocks

All three formats cut the image into blocks of 4 by 4 pixels, stored row by row from the top left. A texture has `ceil(width / 4)` by `ceil(height / 4)` blocks; when a side is not a multiple of 4, the pixels of the edge blocks that fall outside are dropped. Within a block the 16 pixels are numbered 0 to 15 along the rows, so pixel i is at column `i % 4`, row `floor(i / 4)`.

**The color block**, 8 bytes, is the whole of DXT1 and the second half of DXT3 and DXT5:

| Offset | Size | Field                                                                       |
| ------ | ---- | --------------------------------------------------------------------------- |
| 0      | 2    | Color c0, a little-endian 565 word                                          |
| 2      | 2    | Color c1, the same                                                          |
| 4      | 4    | A little-endian 32-bit word of indexes. Pixel i uses bits `2i` and `2i + 1` |

A 565 word has red in bits 11 to 15, green in bits 5 to 10 and blue in bits 0 to 4. Each is widened to 8 bits by repeating its high bits:

```text
red8   = (red5 << 3)   | (red5 >> 2)
green8 = (green6 << 2) | (green6 >> 4)
blue8  = (blue5 << 3)  | (blue5 >> 2)
```

The four colors an index can choose are:

| Index | When c0 > c1 as integers, and always in DXT3 and DXT5 | In DXT1 when c0 <= c1 |
| ----- | ----------------------------------------------------- | --------------------- |
| 0     | c0                                                    | c0                    |
| 1     | c1                                                    | c1                    |
| 2     | `(2 * c0 + c1) / 3`, per channel                      | `(c0 + c1) / 2`       |
| 3     | `(c0 + 2 * c1) / 3`, per channel                      | Transparent black     |

DXT1 has no other alpha: a pixel is opaque unless it is that fourth entry. The block alone decides, and the header's alpha flag agrees with it in the stock files: of the 323 DXT1 textures examined, the 165 flagged as having alpha all have such pixels, and the 158 others have none, although 152 of them use the three-color form.

Graphics cards do not agree on how to round the two blended colors, so two correct decoders can differ by one or two levels in a channel. Rounding to nearest is a sound choice. A decoder written from this description and compared with another tool's output for nine of the stock libraries gave the same alpha in every pixel and colors within 2 levels.

**DXT3**, 16 bytes: 8 bytes of alpha, then the color block. The alpha is a little-endian 64-bit word holding 4 bits for each pixel, pixel i in bits `4i` to `4i + 3`; in bytes, pixel i is in byte `floor(i / 2)`, the low half for an even i and the high half for an odd one. The 4 bits become 8 by multiplying by 17.

**DXT5**, 16 bytes: two alpha values a0 and a1 of one byte each, a little-endian 48-bit word holding 3 bits for each pixel, pixel i in bits `3i` to `3i + 2`, then the color block. The 3 bits choose among eight values:

| Index  | When a0 > a1                                    | When a0 <= a1                                   |
| ------ | ----------------------------------------------- | ----------------------------------------------- |
| 0      | a0                                              | a0                                              |
| 1      | a1                                              | a1                                              |
| 2 to 7 | `((8 - k) * a0 + (k - 1) * a1) / 7` for index k |                                                 |
| 2 to 5 |                                                 | `((6 - k) * a0 + (k - 1) * a1) / 5` for index k |
| 6      |                                                 | 0                                               |
| 7      |                                                 | 255                                             |

Each division is rounded to the nearest whole number: 3 is added before dividing by 7 and 2 before dividing by 5, and the fraction is dropped.

No stock file uses DXT5, so this part could not be compared with real data. It agrees with the DXT5 decoder of another RenderWare library, the rounding included.

**DXT2 and DXT4** are DXT3 and DXT5 whose color was multiplied by alpha when the file was made. To give back plain color, a pixel whose alpha is from 1 to 254 has each color channel multiplied by 255, divided by that alpha, rounded and held to 255. No stock file examined uses them either; this is how the same library reads them.

A level of DXT1 takes `blocks * 8` bytes and a level of DXT3 or DXT5 takes `blocks * 16`. A decoder that is handed bytes alone refuses fewer than that. A level of a texture whose stored length is shorter is another matter, since the game shows it: see [Mip levels](#mip-levels).

### What a parser returns

For each texture: its name, its size, the pixels of level 0 as 8-bit red, green, blue and alpha, and the alpha flag from the header, which says whether the texture is meant to have transparency.

The game does not always go by that flag. It takes it for a texture that is flagged as compressed, a cube map among them, which it reads in no other form. Any other texture it makes from the raster format, and flags by the pixel format that names, whatever the header says and with a palette or without one: 8888, 4444 and 1555 have alpha, and the others have none. One whose raster format names no pixel format it flags by its Direct3D format. What the flag decides when a sprite is drawn is in [Sampling](rendering/sampling.md#blending-of-a-sprite-that-follows-a-box). In the 504 stock textures examined the two agree: the 20 stored as 8888 are flagged in their header, and the 16 stored as 888 are not. A texture a server hands its players can have them apart.

## models/fonts.txd

What the stock file contains, read from the file itself.

| Property           | Value                                                                     |
| ------------------ | ------------------------------------------------------------------------- |
| Size               | 524,584 bytes                                                             |
| SHA-256            | `5ca77cddb15f96de29b3786cb5620492dbc310d29af2d1374e644d74f1a61cbf`        |
| Textures           | 2, in this order: `font2`, `font1`                                        |
| Size of each       | 512 by 512                                                                |
| Format of each     | DXT3, raster format `0x0300` (4444), depth 16, flags alpha and compressed |
| Mip levels         | 1, of 262,144 bytes                                                       |
| Filter, addressing | Nearest, wrap along both axes                                             |
| Mask names         | Empty: both fields are zero throughout                                    |

Each texture is an atlas of 16 columns. The cells are 32 pixels wide and 40 tall, which makes twelve full rows and a last row of 32. `font2` holds font 0 in its upper rows and font 2 in its lower rows, and uses width table 0. `font1` holds fonts 1 and 3 and uses width table 1.

Three facts about the pixels, measured on the file:

- Every pixel of both textures is pure white. Each of the 16,384 color blocks has c0 `0xFFFF`, c1 `0x0000` and all indexes 0. The glyphs are in the alpha alone.
- The alpha has few levels. `font2` uses 11 of the 16 possible values and `font1` uses 10.
- `font1` never reaches full opacity: its highest alpha is 13 of 15, which is 221 of 255. `font2` does reach 255.

### From atlas to alpha map

The editor keeps each atlas as one byte per pixel:

1. Find the textures named `font1` and `font2`, in any case and any order.
2. Accept any size. The game addresses a cell as a fraction of the texture, a sixteenth of its width and its height divided by 12.8, so a modified font with larger atlases works in the game and must work here.
3. Decode level 0. For the stock DXT3 this is only the alpha half of each block: 4 bits per pixel, times 17.
4. Keep the alpha, one byte per pixel: 262,144 bytes for a stock atlas. If any pixel is not white, keep the color too, since a texture's color is multiplied with the text color when it is drawn; in the stock file none is.

The values are used as they are. They are not rescaled so that 221 becomes 255, not smoothed, and not thresholded: text in the game is as soft and as faint as these bytes make it, and an editor that draws it crisper is drawing something else.

Decoded this way, the stock atlases are equal byte for byte to the alpha of the atlas images another editor ships.

## Sprite libraries

A sprite TextDraw names its picture as `library:texture`. The library is a TXD and the texture is one of its entries.

### How the client finds a library

Read from a rebuild of the 0.3.7 client:

| Library name                                  | Where the texture comes from                                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `hud`                                         | The game's HUD dictionary, which is always loaded                                                                                    |
| `samaps`                                      | `SAMP/samaps.txd`                                                                                                                    |
| `vehicleprev`                                 | `SAMP/vehicles128.txd`                                                                                                               |
| Starts with `mdl`, shorter than 10 characters | The dictionary of a custom model. The rest of the name is read as a number, so `mdl-2000` is model -2000: the hyphen is a minus sign |
| Anything else                                 | A dictionary the game already has under that name; if there is none, `models/txd/<name>.txd`                                         |

The last row is why libraries outside `models/txd` work at all: `particle` and the weapon icon dictionaries are known to the game from elsewhere. It is also why they are unreliable: a dictionary the game knows but has not loaded gives no picture. The editor finds the dictionary of a weapon in the archives and shows the icon, which a player sees while something uses the weapon's model. Only the first 10 characters of the name are used for the lookup.

Some dictionaries the game loads itself when it starts, and keeps for as long as it runs. A sprite reaches each through the last row, by the name the game gave it, which is not always the name of its file. Read in the game's code:

| Library name | The file the game loads it from | What it holds                                                      |
| ------------ | ------------------------------- | ------------------------------------------------------------------ |
| `particle`   | `models/particle.txd`           | The textures of shadows, coronas, clouds and skid marks            |
| `fonts`      | `models/fonts.txd`              | `font1` and `font2`, the two font sheets                           |
| `ps2btns`    | `models/pcbtns.txd`             | `up`, `down`, `left` and `right`, the pictures of the four buttons |
| `vehicle`    | `models/generic/vehicle.txd`    | The textures every vehicle shares                                  |
| `fx`         | `models/effectsPC.txd`          | The textures of the particle effects                               |
| `grass_pc`   | `models/grass/plant1.txd`       | The textures of the grass                                          |
| `generic`    | None                            | Nothing: the game makes it empty                                   |
| `skin`       | None                            | Nothing: the game makes it empty too                               |

`hud` is loaded the same way, from `models/hud.txd`, and is the one of them the client names itself. So by the client's rule `fonts:font1` names a whole font sheet and `ps2btns:up` the picture of a button, on any server. Of these files only `particle.txd`, `fonts.txd` and `hud.txd` were measured.

The client makes room for a dictionary before it looks for its file. It adds a dictionary under those 10 characters to the game's list, then checks that the file is there, and gives up when it is not. The empty dictionary stays. So a library with no file costs the game one dictionary that holds nothing, and every later sprite of that library finds that dictionary at once and no texture in it. The outcome on screen is the same, no picture, and nothing in the editor needs to model the leftover.

The first three names are compared exactly and in lowercase. `HUD` works all the same, because it falls to the last row and the game finds its dictionaries without regard to case. `SAMAPS` does not, unless an earlier TextDraw already loaded the dictionary under its lowercase name: the last row looks for a file of that name in `models/txd`. `VEHICLEPREV` never does. The last row keeps 10 characters of a name, so it asks the game for a dictionary called `VEHICLEPRE`, and the one the lowercase name loaded is kept under all 11 characters of `vehicleprev`. The `mdl` row applies only on a client that downloads custom models; on any other, such a name also falls to the last row.

The documentation says only the libraries in `models/txd` and `SAMP` can be used, and then lists weapon icons from other dictionaries. The table above is the client's own rule and explains both.

### What the stock files hold

Measured on the stock files. The count is the number of textures; pixels are summed over them.

| File                     | Bytes   | Textures | Pixels  | Largest    | Formats                |
| ------------------------ | ------- | -------- | ------- | ---------- | ---------------------- |
| `models/hud.txd`         | 51,624  | 69       | 50,688  | 128 by 128 | DXT1 59, DXT3 10       |
| `models/particle.txd`    | 650,536 | 34       | 161,536 | 128 by 128 | 888 14, 8888 20        |
| `models/txd/ld_beat.txd` | 22,312  | 14       | 20,480  | 64 by 64   | DXT3 14                |
| `models/txd/ld_bum.txd`  | 16,816  | 3        | 32,784  | 128 by 128 | DXT1 3                 |
| `models/txd/ld_card.txd` | 441,000 | 53       | 868,352 | 128 by 128 | DXT1 53                |
| `models/txd/ld_drv.txd`  | 258,096 | 16       | 258,064 | 256 by 256 | DXT1 2, DXT3 14        |
| `models/txd/ld_grav.txd` | 262,440 | 22       | 286,720 | 256 by 256 | DXT1 4, DXT3 18        |
| `models/txd/ld_none.txd` | 113,864 | 24       | 122,176 | 256 by 256 | DXT1 21, DXT3 3        |
| `models/txd/ld_otb.txd`  | 605,368 | 57       | 581,636 | 256 by 256 | DXT1 1, DXT3 54, 888 2 |
| `models/txd/ld_otb2.txd` | 198,056 | 11       | 327,680 | 512 by 512 | DXT1 1, DXT3 10        |
| `models/txd/ld_plan.txd` | 84,528  | 4        | 102,416 | 256 by 256 | DXT1 3, DXT3 1         |
| `models/txd/ld_poke.txd` | 480,936 | 61       | 946,176 | 256 by 256 | DXT1 61                |
| `models/txd/ld_pool.txd` | 9,000   | 2        | 17,408  | 128 by 128 | DXT1 2                 |
| `models/txd/ld_rce1.txd` | 197,416 | 6        | 393,216 | 256 by 256 | DXT1 6                 |
| `models/txd/ld_rce2.txd` | 197,416 | 6        | 393,216 | 256 by 256 | DXT1 6                 |
| `models/txd/ld_rce3.txd` | 197,416 | 6        | 393,216 | 256 by 256 | DXT1 6                 |
| `models/txd/ld_rce4.txd` | 197,416 | 6        | 393,216 | 256 by 256 | DXT1 6                 |
| `models/txd/ld_rce5.txd` | 32,936  | 1        | 65,536  | 256 by 256 | DXT1 1                 |
| `models/txd/ld_roul.txd` | 6,568   | 3        | 12,288  | 64 by 64   | DXT1 3                 |
| `models/txd/ld_shtr.txd` | 277,544 | 33       | 290,560 | 256 by 256 | DXT1 16, DXT3 17       |
| `models/txd/ld_slot.txd` | 13,096  | 6        | 24,576  | 64 by 64   | DXT1 6                 |
| `models/txd/ld_spac.txd` | 186,312 | 17       | 237,120 | 256 by 256 | DXT1 15, DXT3 2        |
| `models/txd/ld_tatt.txd` | 104,488 | 48       | 196,608 | 64 by 64   | DXT1 48                |

Together: 23 files, 4,605,184 bytes, 502 textures, 6,175,668 pixels.

The radar icons in `hud` are 16 by 16. `ld_spac:white`, which the comments of open.mp's standard library recommend for a plain rectangle, is 8 by 8 and DXT1.

Not measured, because the copy examined does not have them: `intro1` to `intro4`, `ld_chat`, `ld_dual`, `ld_race`, `loadscs`, `outro`, `splash1` and `splash2` in `models/txd`, and the two files in `SAMP`. The documentation lists them, except `vehicleprev`, which it does not mention. Another tool's extraction gives 57 libraries and 626 textures in all, with the loading screens (`loadscs` and its relatives, 512 by 512 and larger) making up more than half of the pixels. Its sizes are not the stock ones: the tool that made it can merge several installs and keeps the largest version of each texture, and its `hud` icons are 64 by 64.

The documentation's own list is shorter than the files. It gives 7 textures for `LD_POKE`, which has 61, and 1 for `LD_PLAN`, which has 4; it has no entry for `LD_SPAC` or `particle`. The picker of sprites is built from the user's files, and only without them from the list of `@satd/catalog`, which has the names the documentation leaves out as well.

### What gets used

In the four gamemodes scanned for the scripting reference, 129 create calls have a quoted text of the form `library:texture`. Six of those are clock texts such as `00:00`, which is a reminder that the form alone does not make a sprite; the font does.

| Library                  | Uses   |
| ------------------------ | ------ |
| Custom models, `mdl-...` | 101    |
| `ld_beat`                | 12     |
| `ld_poke`                | 6      |
| `ld_drv`                 | 2      |
| `ld_pool`, `ld_chat`     | 1 each |

The sample is small and narrow, as that reference explains, and all the custom ones are in the two gamemodes that share code. What it shows is that custom textures are not a corner case: on a server that has them, they can be most of the sprites.

So the order of work is: `ld_spac`, `hud` and the other small `ld_` files first, since they are what a stock server can use and they cost 4 megabytes in all; custom TXDs next, since they need no more than the same parser and a way to give the file a model number; the loading screens and the menu art last or never.

### Custom textures

A server that offers custom models hands its players a DFF and a TXD for each. Custom models came with SA-MP 0.3.DL, which is how the documentation of `AddSimpleModel` marks them, and need a client that downloads them. A sprite can use a texture of such a TXD by naming the library `mdl` followed by the model number, which for custom objects is negative, from -1000 to -30000: `mdl-2000:logo` is the texture `logo` in the TXD of model -2000.

The client keeps what it downloads in `Documents\GTA San Andreas User Files\SAMP\cache`, in a folder for each server and under names made from checksums, so a file cannot be found there by its model number. The editor asks the user for the DFF and the TXD, which they have because they made them or run the server, for the number of the model, and for the number of the model it is based on, which the script names too. With those a custom model is previewed, stored and read back like any other, and a sprite can take a texture from its dictionary. The TXD is read as any other is, including DXT5 and palettes, which is where such formats turn up.

## Models

A model preview is a small 3D rendering of a skin, a vehicle or an object. This section says what it needs and what that costs. The formats, the rules by which the game builds a model from its files and the way the client draws one are in a reference of their own, [The models a preview draws](models.md).

### What a preview needs

| Input                                  | Where it comes from                                                                                                                                                                                                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| What the model number is               | The definition files (`.ide`) that `data/default.dat` and `data/gta.dat` name, then `SAMP/samp.ide` and `SAMP/custom.ide`. They give the kind of the model, a skin, a vehicle or an object, and the names of its two files. `@satd/catalog` has what the client declares that none of these does |
| The model's shape                      | Its DFF file, RenderWare's model format, built from the same chunks as a TXD, in one of the archives                                                                                                                                                                                             |
| Its textures                           | Its TXD, in one of the archives, and those of that one's parents. For a vehicle `models/generic/vehicle.txd` comes first                                                                                                                                                                         |
| Where an object stands                 | The bounds of its collision model, in one of the collision files (`.col`) of the archives                                                                                                                                                                                                        |
| Where a vehicle stands, and its wheels | The collision model in its own DFF, its line in `data/handling.cfg` and its definition line: the game grows the sphere to hold the wheels                                                                                                                                                        |
| A vehicle's two colors                 | The numbers of the preview, in a table of 256 colors the client has, which is in `@satd/catalog`. For a preview that does not set both, the list of the model in `data/carcols.dat`                                                                                                              |
| A skin's pose                          | `data/animgrp.dat` for the animation, and `anim/ped.ifp` for its keys. One group of skins has its animations in an archive                                                                                                                                                                       |

A custom model of a server is two files the user hands over and two numbers: its own and that of the model it is based on. It needs nothing else that a stock model does not.

`@satd/game` goes from the folder to the picture. It reads each of these files when a preview first needs it, tells of each one that is missing what the previews are like without it, and draws a preview with what there is. Only without its model file is a model not drawn.

Two of these are easy to miss. The client repaints a vehicle only when neither preview color is -1, so the editor should make the user choose both. And the palette is not the game's: `carcols.dat` gives the first 127 colors, and the other 129 are in the client alone. See [The models a preview draws](models.md).

### Where the files are

Models and their textures are packed in archives: `models/gta3.img` for almost everything, `models/gta_int.img` for interiors, and on a client `SAMP/CUSTOM.img` and `SAMP/SAMP.img` before those two, with `SAMP/SAMPCOL.img` and `models/cutscene.img` after them. A file of an earlier archive replaces the one of the same name in a later archive. The order is the client's own, whatever the player's `gta.dat` says: see [Which archives](models.md#which-archives).

An archive of this version starts with the four characters `VER2` and a uint32 count of entries. Each entry is 32 bytes:

| Offset | Size | Field                                                      |
| ------ | ---- | ---------------------------------------------------------- |
| 0      | 4    | Where the file starts, in sectors of 2048 bytes            |
| 4      | 2    | Its length in sectors                                      |
| 6      | 2    | A second length, which replaces the first when it is not 0 |
| 8      | 24   | Its name with extension, ended by a zero byte              |

The archive is far too large to read whole. The browser reads the directory once, then one file at a time by slicing the archive at the entry's offset, which costs nothing for the part not read. The collision files are the exception: nothing says which of them an object is in, so the first object whose collision is looked for in an archive has all of that archive's read, 39 MB for the whole game, and what a preview needs of them is kept. See [How the bounds are found](models.md#how-the-bounds-are-found). How the game matches an entry to a model is under [The archive](models.md#the-archive).

### Sizes

| What                                   | Size                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `models/gta3.img`                      | 937,680,896 bytes in the copy examined                    |
| One model file, in a sample of 143     | Median 180,224 bytes, from 6,144 to 280,576               |
| All model textures, by one catalog     | 3,456 dictionaries, 32,216 textures, 1,002,513,984 pixels |
| The same as uncompressed pixels        | 3.7 GiB                                                   |
| Models in that catalog                 | 11,336 objects, 312 skins, 212 vehicles                   |
| `models/generic/vehicle.txd`           | 1,360,296 bytes, 19 textures                              |
| `anim/ped.ifp`                         | 1,433,248 bytes, 294 animations                           |
| The picture a preview is rendered into | 256 by 256, so 262,144 bytes                              |

Nothing of this can be loaded ahead of need. A preview loads one model and its dictionaries when it is first drawn and renders again only when its model, rotation, zoom, colors or background color change.

What a model takes in the browser's storage, by the files on disk. No stock dictionary but two was among them:

| Model               | Its DFF                                             | With its dictionary                                                 |
| ------------------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| Stock vehicles      | 97 files, 219 KB in the middle, 281 KB at the most  | 225 and 264 KB, for the two whose dictionary is on disk             |
| Stock skins         | 23 files, 88 KB in the middle, 102 KB at the most   | Not on disk                                                         |
| Stock weapons       | 23 files, 29 KB in the middle, 88 KB at the most    | Not on disk                                                         |
| Custom skins        | 399 files, 119 KB in the middle, 767 KB at the most | 313 KB in the middle, nine of ten below 637 KB, 1.9 MB at the most  |
| Other custom models | 674 files, 44 KB in the middle, 2.2 MB at the most  | 205 KB in the middle, nine of ten below 1.1 MB, 10.2 MB at the most |

And once for all previews: 1.36 MB for `vehicle.txd`, 1.43 MB for `anim/ped.ifp`, 0.75 MB for the definition files and the two lists, 0.08 MB for the three other text files, and 0.83 MB for the bounds of every object. That is 4.5 MB, and a project of twenty different models adds some 5 MB. A browser gives a site far more: see [Keeping the files between visits](#keeping-the-files-between-visits).

### What is still open

The readers and the renderer are specified. What no file and no code settles is listed in [What is not known](models.md#what-is-not-known), with the screenshot that would settle each point. The three that change a picture most:

- A stock vehicle is lit by the game's own lights, which change with its clock and weather. The editor draws it as at midday in clear weather, by [How lit a place is](models.md#how-lit-a-place-is). The exact numbers are in the game's `data/timecyc.dat`, which is not read, and one of them, the strength of the sun, is in no file.
- A vehicle's extra parts and, when no colors are set, its colors are not the same each time the game makes one. No preview of one can match every time. Its dirt is not among them: on a client every vehicle is clean.
- Skin 0 has no model file. The game builds it from parts, by code that was not read.

Until a model's files are given, a preview is drawn as its rectangle, filled with its background color and labeled with its model number, which is exact for layout.

## Budgets

Measured on Node 26, on one core of a 2.3 GHz server processor, with the code of the packages: `parseFontData` of `@satd/fonts`, and `parseTextureDictionary`, `toAlphaMap` and `decodeTexture` of `@satd/assets`. Each step was run 21 times or more in one process, and the time given is the median. The first run of a step, before the engine has compiled the code, takes several times as long: about 2 ms for `fonts.dat`, 30 ms for the font atlases, and 60 to 90 ms for the sprites. Other machines will differ; what matters is the order of magnitude. The last row is `hashBytes` of `@satd/game`, the SHA-256 the game folder is told apart by. It was measured later, as the median of 101 runs on a 2.1 GHz processor of the same kind that was busy with other work: about 130 megabytes a second, and a first run that takes no longer.

| Step                                                 | Input                          | Time   | Result in memory            |
| ---------------------------------------------------- | ------------------------------ | ------ | --------------------------- |
| Parse `fonts.dat`                                    | 3,576 bytes                    | 0.3 ms | 420 numbers                 |
| Read `fonts.txd` and make both alpha maps            | 524,584 bytes                  | 5.5 ms | 524,288 bytes as alpha maps |
| Decode every compressed sprite in the 23 files above | 466 textures, 5,997,744 pixels | 47 ms  | 22.9 MiB as RGBA            |
| Read the same 23 files and decode all 502 textures   | 4,605,184 bytes                | 48 ms  | 23.6 MiB as RGBA            |
| Hash `fonts.dat` and `fonts.txd`                     | 528,160 bytes                  | 4 ms   | Two hashes of 64 characters |

Decoding runs at about 130 megapixels a second. A loop that does nothing but decode blocks, with no check on what it is given, ran at 160 to 180 on the same machine. The conclusions:

- Fonts cost nothing that matters: half a megabyte to keep, a few milliseconds to decode and about 30 on a first run, half a megabyte in memory as two alpha maps, 2 MiB if they are uploaded to the graphics card as RGBA.
- The stock sprites cost 4.6 megabytes to keep and under a tenth of a second to decode in full, a first run included. Decoding does not need a worker for speed, only to keep long lists off the main thread.
- Memory is the one thing to budget. 23.6 MiB for the libraries measured is acceptable, but the loading screens would more than double it. A texture is decoded when a TextDraw first uses it or the picker first shows it, and the picker shows small versions.
- Compressed data can be given to the graphics card as it is on desktop browsers (the extension `WEBGL_compressed_texture_s3tc`, in Chrome since 26, Firefox since 22, Safari since 8), at a quarter of the memory for DXT3 and an eighth for DXT1. Chrome and Firefox for Android do not have it. So the decoder is always needed and the compressed path is an optimization for later, if memory ever asks for it.
- Models are a different order of size and are handled one at a time, as their section says. What one takes is below.

### Previews

Measured in Chromium on a 2.1 GHz server processor that was busy with other work, with `@satd/game` on a folder handed to a file input. The folder was made for it: the stock text files, `vehicle.txd` and `ped.ifp`, and archives with the stock and custom models on disk, `gta3.img` 900 MB long with 16,316 entries and 39 MB of collision files. The time runs from the call to the finished picture.

| Step                                                                                              | Read from the folder                  | Time           |
| ------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------- |
| The first preview, a vehicle: the definition files, four directories, `vehicle.txd` and the model | 3.0 MB, 0.8 MB of it from archives    | 0.3 to 0.4 s   |
| Another vehicle                                                                                   | 0.2 to 0.3 MB                         | 35 to 90 ms    |
| The first skin, with `ped.ifp`                                                                    | 1.9 MB                                | 60 to 110 ms   |
| An object SA-MP adds                                                                              | 0.4 MB                                | 35 to 55 ms    |
| The first object of the map, with every collision file                                            | 40 MB                                 | 0.25 to 0.35 s |
| A weapon                                                                                          | 0.04 MB                               | 10 ms          |
| A preview that is turned, or changes in any other way                                             | Nothing                               | 10 to 35 ms    |
| A preview that did not change                                                                     | Nothing                               | Under 1 ms     |
| Twenty vehicles turned at once                                                                    | Nothing                               | 0.3 to 0.4 s   |
| A project with 17 vehicles opened with no folder, first run                                       | Nothing                               | 0.6 s          |
| The files of 24 models held against the folder                                                    | 45 MB, the collision files among them | 0.4 to 0.6 s   |

In memory a vehicle takes 0.9 MB, its picture included. What the model numbers are takes 4.6 MB, and the bounds of every object some 8.

The conclusions:

- Reading is not what costs. Rendering is, and it is work for the thread it is called on: twenty previews hold it for a third of a second, in which a page neither scrolls nor answers. `loadTextures` renders all the previews of a screen in one go. On a page's main thread, go through `listPreviews` and call `loadPreview` for each, with a break between two, show each picture as it comes, and call `loadTextures` with what that has read. In a worker the one call will do.
- A preview is rendered again for every step of a drag that turns it. At 10 to 35 ms a step one preview keeps up with a hand, and a whole selection does not.
- A picture is kept until 200 newer ones are, which is as many as a screen can show, and a model until 64 newer ones are.

## Sources

The files were read from clones and copies made on 24 December 2026. The game files themselves were read where they lay and are not in this repository.

The game's files:

- Stock PC files as collected by [Sir-Teo/web-gta](https://github.com/Sir-Teo/web-gta/tree/7126fbc3be5bb60af16704810d30bc09d1b9071d) at `7126fbc`, under `public/play/world/files`: `data/fonts.dat`, `models/fonts.txd`, `models/hud.txd`, `particle.txd` and 21 files of `models/txd`. Its `scripts/content/world-sources.json` records where they come from and states that its hashes are not a certificate of a retail copy. Every figure headed "measured" or "examined" above comes from these files, read with scripts that are not part of this repository.

Files made by tools, for what the game's own files never hold:

- The custom dictionaries of three gamemodes: [DignitySAMP/gta-chronicles](https://github.com/DignitySAMP/gta-chronicles/tree/73ab10c17fd6def214af0377076f4cfd2906ddd1) at `73ab10c`, [DignitySAMP/SP-RP](https://github.com/DignitySAMP/SP-RP/tree/b4dea02d73ad4660c7a02536b2d11be7c2a42ded) at `b4dea02` and [DignitySAMP/Wild-West-Roleplay](https://github.com/DignitySAMP/Wild-West-Roleplay/tree/97717002a9a6e06472a8069936f1726fdcb5129e) at `9771700`: 1,152 dictionaries that differ in content, with 12,327 textures. They were read where they lay, and what the game makes of the four that hold a level their header does not count was worked through with a script that follows the game's reader step by step, on a stream that ends where the file does.

How the game and the client read them:

- [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, a byte-matching decompilation of the game: `src/Game/Renderer/font.cpp` (`LoadFontValues`, the font textures), `src/Game/Renderer/font.h` (208 widths, the 210-byte table), `src/Game/Core/Init_overlay.cpp` (`CFont::Initialise`: the dictionary the pictures of the buttons are loaded from, and their names; with `CHud::Initialise` and the function that makes `generic` and loads `particle`, the dictionaries the game keeps loaded), `src/Game/Core/FileLoader_overlay.cpp` (`vehicle`), `src/Game/Effects/fxLoad.cpp` and `fx.cpp` (`fx`), `src/Game/Pipes/PC_PlantsMgr_overlay.cpp` (`grass_pc`), `src/Game/Renderer/PlayerSkin.cpp` (`skin`), and `src/Game/Core/FileLoader.cpp` and `FileMgr.cpp` (`LoadLine`, the 512-byte line buffer).
- The same decompilation, for how the game itself reads a texture dictionary: `src/Game/RwStuff/TxdStore.cpp` (finding the dictionary in a file, and a dictionary by the uppercase form of its name), `src/Game/RwStuff/TxdLoad.cpp` (`RwTexDictionaryGtaStreamRead` and `RwTextureGtaStreamRead`: the count, the device id, the whole dictionary given up for one texture, and the next texture looked for from where the last read stopped), `src/Game/RwStuff/d3d9texdic.c` (`_rwD3D9NativeTextureRead` and `_rwD3D9NativeTextureWrite`: the platform, the compressed flag, the palettes and the levels of a texture), `src/Game/RwStuff/d3d9raster.c` (which raster formats the game makes a texture of, the Direct3D format that goes with each, the alpha flag it gives a texture it makes from a raster format, and when the graphics card makes the levels), `src/Game/RwStuff/TexturePool.cpp` (the textures the game lets go of and hands out again), and in its RenderWare part `src/RenderWare/src/plcore/babinary.c` (`RwStreamFindChunk`: the library id, the chunks skipped and the versions refused) and `src/RenderWare/src/batextur.c` (how a name is kept, how two names are compared, and which of two textures of one name is found).
- [Almamu/sa_modern](https://github.com/Almamu/sa_modern/tree/6524be83da5ded81420815705f12172dbd45c81c) at `6524be8`, `src/RenderWare/include/rwplcore.h`, and [Almamu/gtasa-android-matching](https://github.com/Almamu/gtasa-android-matching/tree/3522df1564fa94741cebb7b71bcb704e87d20e52) at `3522df1`, `src/RWMBR/SDK/src/plcore/babinary.h`: two more decompilations by the same author, read for one thing. The oldest and the newest RenderWare version the game reads are named in the file above and written out as numbers in these two, `0x34000` and `0x36003`. `gta-reversed` gives `0x35000` for the oldest, in `source/game_sa/RenderWare/rw/rwversion.h`: that is the header of a later RenderWare, 3.7.0.2, and not the game's.
- [gta-reversed/gta-reversed](https://github.com/gta-reversed/gta-reversed/tree/7beed6d04dc4a113dcce06e096c1d432882896de) at `7beed6d`: `source/game_sa/RenderWare/rw/rwcore.h` and `rwplcore.h` (raster formats, filter and addressing values), `source/game_sa/TxdStore.cpp` (names compared in uppercase), `source/game_sa/Font.cpp` (`Initialise`: the same dictionary and the same names for the pictures of the buttons), `source/game_sa/Directory.h` and `Streaming.cpp` (archive entries, `VER2`), `source/game_sa/Models/VehicleModelInfo.cpp` (the paint colors, `CARCOLS.DAT`), `source/game_sa/Plugins/CollisionPlugin` (collision inside a vehicle's model).
- [ts03-coder/samp-re](https://github.com/ts03-coder/samp-re/tree/4035427d3ee9135ed158388d721ca60fc23ce328) at `4035427`, a rebuild of the 0.3.7 client: `samp-re/src/game/CTextDraw.cpp` (how a library name is resolved), `samp-re/src/game/util/ScriptAndTasks.cpp` (loading a TXD from `models/txd` or `SAMP`), `samp-re/src/gui/Snapshot.cpp` (what a preview takes from a model).

Other readers of the same files, used as cross-checks:

- [Leonardo541/TextDrawEditor](https://github.com/Leonardo541/TextDrawEditor/tree/51fd815ab21799fd476834cb29745229192293d7) at `51fd815`: `assets/js/txd/texturedictionary.js` (header offsets), `assets/js/ui/drawableui/fontui.js` (its copy of the width tables and its pairing of the fixed widths), `assets/images/font1.png` and `font2.png` (the atlases the decoded alpha was compared with).
- [DepsCian/RWKit](https://github.com/DepsCian/RWKit/tree/778942f882d407a7e79d207b7dc13cb59db1ae12) at `778942f`: `src/txd/parser.ts`, `src/txd/texture-decoder.ts`, `src/codecs/formats.ts` (header fields, flags, platforms 8 and 9, palettes), `src/codecs/dxt.ts` (DXT5, DXT2 and DXT4, and the rule that DXT3 and DXT5 always use four colors), `src/codecs/bitmap.ts`, `color.ts` and `palette.ts` (the uncompressed and the paletted layouts). Licensed GPL-3.0; read for the layout, not used.
- [xarutadas/pawn-playground](https://github.com/xarutadas/pawn-playground/tree/93a6b64634543d9c99bc333b442dcce509800869) at `93a6b64`: `tools/sprites.mjs` (which files it reads, and that it merges installs), `web/sprites` (the pictures the DXT decoding was compared with).
- [AmyrAhmady/openmp-models](https://github.com/AmyrAhmady/openmp-models/tree/84e60aa2e79946dcff79f654c7f691fed0b4aca1) at `84e60aa`: `data/source/catalogs` (the catalog of model textures, the counts of models, and the names of the objects SA-MP adds and of skins and vehicles).
- [Fiki-io/textdraw-samp-mobile](https://github.com/Fiki-io/textdraw-samp-mobile/tree/a61a90a343bef6200db5ca5f92c4aa39a0588a7e) at `a61a90a`: the 143 model files whose sizes are quoted.

The sprites and their documentation:

- [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4) at `842c4de`: [`frontend/docs/scripting/resources/textdrawsprites.md`](https://github.com/openmultiplayer/web/blob/842c4dee12ed56f7dca3e77b6f5961709e21e4c4/frontend/docs/scripting/resources/textdrawsprites.md) (35 sections, 496 pictures), `frontend/docs/scripting/functions/AddSimpleModel.md` (custom model numbers, the client's cache).
- [openmultiplayer/omp-stdlib](https://github.com/openmultiplayer/omp-stdlib/tree/716125eaed368456dd8e243bf63e642b7002463c) at `716125e`: the comments of `omp_textdraw.inc`.
- The four gamemodes of the [scripting reference](scripting.md#sources), for the use of sprite libraries.

The browser facts:

- [mdn/browser-compat-data](https://github.com/mdn/browser-compat-data): `api/Window.json` (`showDirectoryPicker`), `api/HTMLInputElement.json` (`webkitdirectory`), `api/StorageManager.json` (`getDirectory`, `persist`), `api/FileSystemSyncAccessHandle.json`, `api/WEBGL_compressed_texture_s3tc.json`.
- [mdn/content](https://github.com/mdn/content): [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) (quotas, Safari's seven days).
- [chromium/chromium](https://github.com/chromium/chromium): [`chrome/browser/file_system_access/chrome_file_system_access_permission_context.cc`](https://github.com/chromium/chromium/blob/main/chrome/browser/file_system_access/chrome_file_system_access_permission_context.cc) (the list of refused folders, the permission that lasts across visits).
