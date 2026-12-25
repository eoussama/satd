# The models a preview draws

This is the reference for the code that turns a model number into the picture of a model preview: the reader of the game's archives, the reader of its model files, the tables that say which files a number means, and the renderer that draws one model the way the client's preview camera sees it. It gives each format in enough detail to write a parser from, and each step the client and the game take between the number and the picture.

Where the picture goes once it exists is a separate subject, covered in [Model previews](rendering/previews.md): the rectangle, the tint and the moment of rendering are not repeated here. Texture dictionaries, which hold a model's textures, are in [The game files the editor reads](assets.md).

Every statement was read in the source named in the table that ends its section, and every layout was run against real files. The keys in those tables are listed in [Sources](#sources), and the marks are those of the [rendering reference](rendering.md#how-each-rule-is-marked): source, file, game and derived. Almost nothing here was seen in the running game, and the points that only a screenshot can settle are listed at its end.

## Contents

- [From a number to a picture](#from-a-number-to-a-picture)
- [The archive](#the-archive)
- [Sources](#sources)

## From a number to a picture

A preview holds a model number. The client turns it into a picture in five steps, and each step reads something else.

| Step                                           | Reads                                                                         | Section                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------- |
| Decide what the number is                      | The definition files: a skin, a vehicle, an object, or nothing                | Which files a number means              |
| Find the model file and its texture dictionary | The definition files for the two names, the archives for the bytes            | [The archive](#the-archive)             |
| Read the model                                 | A DFF file                                                                    | The model file                          |
| Build what is drawn                            | The game's own rules for an object, a vehicle and a skin                      | What the client builds                  |
| Put it in front of the camera and draw it      | The model's collision bounds, the rotation, the zoom, the light and the state | Where the model is put, How it is drawn |

The policy of [The game files the editor reads](assets.md#policy) holds for all of it. No model, no texture and no table of the game is in the repository, and the examples below quote single values only.

## The archive

Models and their texture dictionaries are packed in archives with the extension `.img`. An archive is a directory followed by the files, each of them starting on a boundary of 2,048 bytes.

### Layout

All integers are little-endian.

| Offset | Size | Field                                             |
| ------ | ---- | ------------------------------------------------- |
| 0      | 4    | A tag. `VER2` in every archive of San Andreas     |
| 4      | 4    | The number of entries, a uint32                   |
| 8      | 32   | The first entry. The others follow, 32 bytes each |

An entry:

| Offset | Size | Type   | Field                                                                               |
| ------ | ---- | ------ | ----------------------------------------------------------------------------------- |
| 0      | 4    | uint32 | Where the file starts, in sectors of 2,048 bytes from the archive's start           |
| 4      | 2    | uint16 | Its length in sectors                                                               |
| 6      | 2    | uint16 | A second length in sectors. When it is not 0 the game uses it in place of the first |
| 8      | 24   | bytes  | Its name with the extension, ended by a zero byte                                   |

A file's bytes are `archive.slice(start * 2048, (start + length) * 2048)`. The length is in whole sectors, so what is read ends in up to 2,047 bytes of filling. Every format an archive holds says its own length, and a reader stops there.

The game reads the tag and does nothing with it. It does not compare it with `VER2`, so an archive with another tag is read all the same. A reader refuses a file that does not start with `VER2` all the same: nothing else in the first bytes tells an archive from any other file.

### Names

- The game puts a zero byte in the last of the 24 bytes before it looks at a name, so a name has 23 bytes at most.
- It cuts the name at its first dot. An entry with no dot, or with more than 20 bytes before the dot, is skipped.
- It tells what the file is by the three bytes after the dot, compared without regard to case: `dff` for a model, `txd` for a texture dictionary, `col` for collision data, `ipl`, `dat`, `ifp`, `rrr` and `scm` for the rest. Any other extension is skipped.
- What follows the zero byte is not always zero. In the two stock archives measured every one of the 505 names is followed by leftover bytes. A reader that only strips zero bytes from the end reads those as part of the name.

### How a file is found

The game does not look a file up in an archive when it needs it. It reads every directory once, when it starts, and keeps for each model and each dictionary the archive, the start and the length.

- A model file is matched to a model by its name without the extension: the name must be that of a model the definition files declare. A `dff` whose name no definition has is kept aside and is not a model.
- A dictionary is matched to the dictionary of that name. If no definition named it yet, it is added.
- Both matches go by a checksum of the name in which the letters `a` to `z` count as capitals. So a name is found whatever its case, and `Infernus.DFF` is the file of the model `infernus`.
- The first entry found for a model or a dictionary is kept, and a later one of the same name is not looked at. The archives are read in the order they were registered, so a file in an earlier archive replaces the one of the same name in a later archive.

### Which archives

The stock game registers `MODELS\GTA3.IMG` and `MODELS\GTA_INT.IMG` itself, in that order, and then every archive an `IMG` line of `data/gta.dat` or `data/default.dat` names. The stock `gta.dat` examined has three such lines.

The SA-MP client serves the game its own copies of both files from an archive of its own, `samp.saa`, and stops the game from registering the first two itself. Its `default.dat` names four archives, in this order:

```text
IMG SAMP\CUSTOM.IMG
IMG SAMP\SAMP.IMG
IMG MODELS\GTA3.IMG
IMG MODELS\GTA_INT.IMG
```

Its `gta.dat` names `SAMP\SAMPCOL.IMG`, which holds collision data, in the place of the stock file's archive of car recordings. So on a client, a model is looked for in `SAMP/CUSTOM.img`, then in `SAMP/SAMP.img`, then in the game's two archives, and the first that has it wins. `SAMP.img` holds the objects SA-MP adds, as another tool reads it. Neither of the two was on disk.

A model that a server hands its players is not in any archive: the client downloads it as two loose files.

### Reading one model out of a gigabyte

`models/gta3.img` is about 0.9 GB. A browser never reads it whole.

1. Read the first 8 bytes for the tag and the count.
2. Read the directory, `32 * count` bytes from offset 8. Another reader counts 21,038 entries in the 8 archives of an install, so all the directories together are under 0.7 MB.
3. Build a map from the lowercase name to the start and the length. Do this for each archive in the client's order and keep the first entry of a name.
4. For one file, slice the archive at `start * 2048` for `length * 2048` bytes and read that slice alone.

A `File` handed over by a file input is sliced without reading the rest: `file.slice(a, b).arrayBuffer()` reads `b - a` bytes from the disk. The map is built once per archive and kept.

### Measured

Three archives of this format were on disk, none of them a model archive: the stock `data/Paths/carrec.img` (426 entries, 2,357,248 bytes) and `data/script/script.img` (79 entries, 575,488 bytes), and the `script.img` the SA-MP client serves (18 entries, 194,560 bytes).

| Point                                                       | All three |
| ----------------------------------------------------------- | --------- |
| The tag is `VER2`                                           | Yes       |
| The size is a multiple of 2,048                             | Yes       |
| The bytes between the directory and the first file are zero | Yes       |
| The files follow each other with no gap, in directory order | Yes       |
| The second length is 0 in every entry                       | Yes       |
| The names are lowercase                                     | Yes       |

Another reader of the whole install counts 21,038 entries in its 8 archives, with the second length 0 in all of them and leftover bytes after 20,550 of the names.

### How this is known

| Rule                                                     | Known from   | Where                                                                                                                 |
| -------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| The header, the entry and its three fields               | source       | `gta-m` `Core/Directory.h`, `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                             |
| Sectors of 2,048 bytes                                   | source       | `gta-m` `Renderer/streaming.cpp` (`CDSTREAM_SECTOR_SIZE`, `ConvertBufferToObject`)                                    |
| The tag is not checked                                   | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                                                 |
| The zero byte, the dot, the 20 bytes and the extensions  | source       | The same                                                                                                              |
| The second length replaces the first                     | source       | The same                                                                                                              |
| Matched by name, by a checksum of capitals               | source       | The same; `gta-m` `Core/KeyGen.cpp` (`GetUppercaseKey`), `RwStuff/TxdStore.cpp` (`FindTxdSlot`)                       |
| The first entry of a name is kept                        | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                                                 |
| The two archives the game registers, and the `IMG` lines | source       | `gta-m` `Renderer/streaming.cpp` (`CStreaming::InitImageList`), `Core/FileLoader_overlay.cpp` (`LoadLevel`)           |
| The client's `default.dat` and `gta.dat`                 | file         | `samp-dashr` `archive/files/default.dat`, `gta.dat`                                                                   |
| The client serves them and disables the game's own list  | source, game | `samp-r4` `docs/phase3/trace-notes.md`, from what the original client was seen to read; `saa2-notes.md` for the patch |
| What `SAMP.img` holds                                    | source       | `preview-studio` `public/js/game/localgame.js`, another tool's reading                                                |
| What the measured archives hold                          | file         | `stock` `data/Paths/carrec.img`, `data/script/script.img`; `samp-dashr` `archive/files/script.img`                    |
| The counts over a whole install                          | file         | `sa-engine` `docs/re/formats.md`, another reader's count, not repeated here                                           |
| A sliced `File` reads only the slice                     | derived      | From the File API. Not measured on an archive of this size                                                            |

## Sources

The files were read from clones and copies made on 24 and 25 December 2026. The game's files were read where they lay and are not in this repository. The scripts that measured them are not part of it either.

The game and RenderWare:

- `gta-m`: [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, the decompilation of the game that [the rendering reference](rendering/sources.md) describes. It holds the game's code under `src/Game` and RenderWare's own under `src/RenderWare`. Paths above are relative to those two folders.
- `gta-r`: [gta-reversed/gta-reversed](https://github.com/gta-reversed/gta-reversed/tree/7beed6d04dc4a113dcce06e096c1d432882896de) at `7beed6d`, read for the names of RenderWare's constants in `source/game_sa/RenderWare/rw`.
- `sa-engine`: [ghosty2004/sa-engine](https://github.com/ghosty2004/sa-engine/tree/da48049) at `da48049`, the notes of a reader of every file of an install, `docs/re/formats.md`. Used for counts over files that were not on disk here, and always named as another reader's.

The SA-MP client:

- `samp-r3`, `samp-r4`, `samp-r5` and `resamp` are the keys of [the rendering reference](rendering/sources.md).
- `preview-studio`: [devbluen/samp-preview-studio](https://github.com/devbluen/samp-preview-studio/tree/f78b94b) at `f78b94b`, another tool that reads a player's game folder for previews. Used as a cross-check only.
- `samp-dashr`: [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf) at `44395b4`. Besides its code it carries, under `archive/files`, the data files the client serves the game from `samp.saa`.

The game's files:

- `stock`: the PC files collected by [Sir-Teo/web-gta](https://github.com/Sir-Teo/web-gta/tree/7126fbc3be5bb60af16704810d30bc09d1b9071d) at `7126fbc`, under `public/play/world/files`, as in [The game files the editor reads](assets.md#sources).
