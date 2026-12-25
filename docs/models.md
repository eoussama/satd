# The models a preview draws

This is the reference for the code that turns a model number into the picture of a model preview: the reader of the game's archives, the reader of its model files, the tables that say which files a number means, and the renderer that draws one model the way the client's preview camera sees it. It gives each format in enough detail to write a parser from, and each step the client and the game take between the number and the picture.

Where the picture goes once it exists is a separate subject, covered in [Model previews](rendering/previews.md): the rectangle, the tint and the moment of rendering are not repeated here. Texture dictionaries, which hold a model's textures, are in [The game files the editor reads](assets.md).

Every statement was read in the source named in the table that ends its section, and every layout was run against real files. The keys in those tables are listed in [Sources](#sources), and the marks are those of the [rendering reference](rendering.md#how-each-rule-is-marked): source, file, game and derived. Almost nothing here was seen in the running game, and the points that only a screenshot can settle are listed in [What is not known](#what-is-not-known).

## Contents

- [From a number to a picture](#from-a-number-to-a-picture)
- [The archive](#the-archive)
- [The model file](#the-model-file)
- [Which files a number means](#which-files-a-number-means)
- [Collision bounds](#collision-bounds)
- [What the client builds](#what-the-client-builds)
- [Where the model is put](#where-the-model-is-put)
- [How it is drawn](#how-it-is-drawn)
- [What is not known](#what-is-not-known)
- [Sources](#sources)

## From a number to a picture

A preview holds a model number. The client turns it into a picture in five steps, and each step reads something else.

| Step                                           | Reads                                                                         | Section                                                                                |
| ---------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Decide what the number is                      | The definition files: a skin, a vehicle, an object, or nothing                | [Which files a number means](#which-files-a-number-means)                              |
| Find the model file and its texture dictionary | The definition files for the two names, the archives for the bytes            | [The archive](#the-archive)                                                            |
| Read the model                                 | A DFF file                                                                    | [The model file](#the-model-file)                                                      |
| Build what is drawn                            | The game's own rules for an object, a vehicle and a skin                      | [What the client builds](#what-the-client-builds)                                      |
| Put it in front of the camera and draw it      | The model's collision bounds, the rotation, the zoom, the light and the state | [Where the model is put](#where-the-model-is-put), [How it is drawn](#how-it-is-drawn) |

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
- It cuts the name at its first dot. An entry with no dot, or with more than 20 bytes before the dot, is skipped. A name of 20 bytes before its dot is skipped as well: the 23 bytes leave it two for its extension, which is none the game knows. So the name of a file the game takes has 19 bytes at most before its dot.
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

The game means to pass over an `IMG` line that names `MODELS\GTA_INT.IMG`, which it has registered already. It compares what follows the first word of the line with that name as the line stands, and by then the line break that ends the line is a space. So the test holds only for a last line that no line break ends, and any other line that names the archive is registered like the rest. The line of the client's `default.dat` below is one of those.

The SA-MP client serves the game its own copies of both files from an archive of its own, `samp.saa`, and stops the game from registering the first two itself. Its `default.dat` names four archives, in this order:

```text
IMG SAMP\CUSTOM.IMG
IMG SAMP\SAMP.IMG
IMG MODELS\GTA3.IMG
IMG MODELS\GTA_INT.IMG
```

Its `gta.dat` names three more: `SAMP\SAMPCOL.IMG`, which holds collision data, in the place of the stock file's archive of car recordings, then the stock file's `DATA\SCRIPT\SCRIPT.IMG` and `MODELS\CUTSCENE.IMG`. A trace of the original client shows it register them in that order. So on a client a file is looked for in these, and the first that has it wins:

| Archive               | What it holds                                                                                                                                                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SAMP/CUSTOM.img`     | Nothing, until the player puts something in it                                                                                                                                                                                                      |
| `SAMP/SAMP.img`       | What SA-MP adds: 1,462 model files, 208 dictionaries and 3 animation files, by another tool's count                                                                                                                                                 |
| `models/gta3.img`     | Nearly all of the game's models                                                                                                                                                                                                                     |
| `models/gta_int.img`  | The objects of interiors                                                                                                                                                                                                                            |
| `SAMP/SAMPCOL.img`    | One file, `AllSAMPCOLs.col`: the collision models of what SA-MP adds                                                                                                                                                                                |
| `models/cutscene.img` | The models of the game's scenes, with their textures. Some of the objects SA-MP adds use the game's own dictionaries: 46 of the 72 from 11682 to 11753 name one `SAMP.img` does not have, and one of these, `csmafcouch`, has the name of a scene's |

A player's own `data/gta.dat` and `data/default.dat` say nothing of this: a game that runs the client never reads them. A reader still needs them for the definition files they name, which the client's lists name as well. The archives of SA-MP were not on disk.

A model that a server hands its players is not in any archive: the client downloads it as two loose files. See [Custom models](#custom-models).

### Reading one model out of a gigabyte

`models/gta3.img` is about 0.9 GB. A browser never reads it whole.

1. Read the first 8 bytes for the tag and the count.
2. Read the directory, `32 * count` bytes from offset 8. Another reader counts 21,038 entries in the 8 archives of an install, so all the directories together are under 0.7 MB. A count is refused when its directory would not fit in the archive, and above 131,072, some five times what the game has room for: a damaged one could otherwise have the archive read to its end.
3. Build a map from the lowercase name to the start and the length. Do this for each archive in the client's order and keep the first entry of a name.
4. For one file, slice the archive at `start * 2048` for `length * 2048` bytes and read that slice alone.

A `File` handed over by a file input is sliced without reading the rest: `file.slice(a, b).arrayBuffer()` reads `b - a` bytes from the disk. The map is built once per archive and kept. What that comes to on an archive of 900 MB is measured under [Budgets](assets.md#budgets) in the other reference.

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

| Rule                                                     | Known from   | Where                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The header, the entry and its three fields               | source       | `gta-m` `Core/Directory.h`, `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                                                                                                                                                                                              |
| Sectors of 2,048 bytes                                   | source       | `gta-m` `Renderer/streaming.cpp` (`CDSTREAM_SECTOR_SIZE`, `ConvertBufferToObject`)                                                                                                                                                                                                     |
| The tag is not checked                                   | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                                                                                                                                                                                                                  |
| The zero byte, the dot, the 20 bytes and the extensions  | source       | The same                                                                                                                                                                                                                                                                               |
| The second length replaces the first                     | source       | The same                                                                                                                                                                                                                                                                               |
| Matched by name, by a checksum of capitals               | source       | The same; `gta-m` `Core/KeyGen.cpp` (`GetUppercaseKey`), `RwStuff/TxdStore.cpp` (`FindTxdSlot`)                                                                                                                                                                                        |
| The first entry of a name is kept                        | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)                                                                                                                                                                                                                  |
| The two archives the game registers, and the `IMG` lines | source       | `gta-m` `Renderer/streaming.cpp` (`CStreaming::InitImageList`), `Core/FileLoader_overlay.cpp` (`LoadLevel`)                                                                                                                                                                            |
| The test on `MODELS\GTA_INT.IMG`                         | source, file | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadLevel`), `Core/FileLoader.cpp` (`LoadLine`); `samp-dashr` `default.dat`                                                                                                                                                                    |
| The client's `default.dat` and `gta.dat`                 | file         | `samp-dashr` `archive/files/default.dat`, `gta.dat`                                                                                                                                                                                                                                    |
| The order the original client registers the archives in  | game         | `libsamp` `docs/re/samp_custom_asset_pipeline.md`, a trace of 0.3.7-R5                                                                                                                                                                                                                 |
| The client serves them and disables the game's own list  | source, game | `samp-r4` `docs/phase3/trace-notes.md`, from what the original client was seen to read; `saa2-notes.md` for the patch                                                                                                                                                                  |
| What `SAMP.img`, `SAMPCOL.img` and `samp.IDE` hold       | source       | `libsamp` `docs/re/samp_custom_asset_pipeline.md`, which counts the files by kind and names the one collision file, and `sa-encyclopedia` `RE-Data/data/samp_structure.md`, each another tool's reading; `preview-studio` `public/js/game/localgame.js`, which reads the same archives |
| What the measured archives hold                          | file         | `stock` `data/Paths/carrec.img`, `data/script/script.img`; `samp-dashr` `archive/files/script.img`                                                                                                                                                                                     |
| The counts over a whole install                          | file         | `sa-engine` `docs/re/formats.md`, another reader's count, not repeated here                                                                                                                                                                                                            |
| A sliced `File` reads only the slice                     | derived      | From the File API. Not measured on an archive of this size                                                                                                                                                                                                                             |

## The model file

A model file, with the extension `.dff`, is a RenderWare stream like a texture dictionary: a tree of chunks, each with the 12-byte header that [The game files the editor reads](assets.md#chunks) describes. The game finds a chunk by its type and skips the chunks of any other type on the way, and it refuses a chunk written by a RenderWare older than 3.4.0.0 or newer than its own 3.6.0.3. The lower of the two limits is the one point here that the sources differ on: see the table that ends this section.

A model is a clump. The game looks for the first chunk of type `0x10` in the file and reads that one. What the file holds after it is not read, with one exception: the body parts the player's own model is put together from, each of which is a file of several clumps that the game reads all of. A file may hold other chunks before its clump. Another reader found a dictionary of texture animations, type `0x2B`, in front of the clump in 25 files of an install; the game reads it, and a reader for previews skips it.

### The tree

```text
Clump (0x10)
  Struct                   12 bytes: the numbers of atomics, lights and cameras
  Frame list (0x0E)
    Struct                 4 bytes, then 56 for each frame
    Extension              once per frame, in the frames' order
  Geometry list (0x1A)
    Struct                 4 bytes: the number of geometries
    Geometry (0x0F)        once per geometry
      Struct               a header, then colors, texture coordinates, triangles and positions
      Material list (0x08)
        Struct             a count, then one int32 per material
        Material (0x07)    once per material that is not shared
          Struct           28 bytes
          Texture (0x06)   only when the struct says so
            Struct         4 bytes: filter and addressing
            String (0x02)  the texture's name
            String (0x02)  the name of its mask
            Extension
          Extension
      Extension
  Atomic (0x14)            once per atomic
    Struct                 16 bytes: frame, geometry, flags
    Extension
  Struct, Light (0x12)     once per light
  Struct, Camera (0x05)    once per camera
  Extension
```

A reader walks the chunks by their sizes, as for a texture dictionary, and does not assume that nothing else stands between two of them.

An Extension, type `0x03`, holds a run of chunks, one per addition, each with an ordinary header. The engine hands each to the code that registered its type and skips the ones nobody registered. The additions that matter are under [Extensions](#extensions).

### Clump

| Offset | Size | Type  | Field   |
| ------ | ---- | ----- | ------- |
| 0      | 4    | int32 | Atomics |
| 4      | 4    | int32 | Lights  |
| 8      | 4    | int32 | Cameras |

The game reads 12 bytes here whatever the size of the struct. A clump written for the earlier games has a struct of 4 bytes, the atomics alone, and RenderWare 3.2 or older in its header: the game refuses it for its version before it reads past the struct.

A light is a Struct that holds the index of its frame, an int32, and then a Light chunk. A camera is the same with a Camera chunk. The game's models have lights and no cameras, and a preview draws neither: a reader skips both by their sizes.

### Frames

A frame is a place: a rotation and a position relative to a parent frame. Atomics are attached to frames, and frames form the tree that makes a vehicle's parts or a skin's bones.

The struct of the frame list starts with the number of frames, an int32. Each frame is 56 bytes:

| Offset | Size | Type      | Field                                                     |
| ------ | ---- | --------- | --------------------------------------------------------- |
| 0      | 12   | 3 float32 | `right`: where the frame's `x` axis points, in its parent |
| 12     | 12   | 3 float32 | `up`: its `y` axis                                        |
| 24     | 12   | 3 float32 | `at`: its `z` axis                                        |
| 36     | 12   | 3 float32 | `pos`: its origin                                         |
| 48     | 4    | int32     | The index of its parent in the list. Negative for none    |
| 52     | 4    | uint32    | Not used: the game reads it and does nothing with it      |

A point `p` of the frame is, in the parent's space:

```text
p.x * right + p.y * up + p.z * at + pos
```

RenderWare keeps a matrix as these four rows and multiplies a point from the left, so the matrix of a frame in its root's space is `M(frame) * M(parent) * ... * M(root)`: the frame's own matrix applies first.

- Frame 0 is the clump's own frame, the root.
- A parent comes before its children: the game attaches a frame to `frames[parent]` as it reads it. A reader refuses a parent index that is not lower than the frame's own.
- After the struct comes one Extension for each frame, in order. It holds the frame's name, and for a skin its place among the bones.

### Geometry

The struct of the geometry list holds the number of geometries, an int32. Each Geometry chunk starts with a struct:

| Offset | Size | Type   | Field             |
| ------ | ---- | ------ | ----------------- |
| 0      | 4    | uint32 | Format, see below |
| 4      | 4    | int32  | Triangles         |
| 8      | 4    | int32  | Vertices          |
| 12     | 4    | int32  | Morph targets     |

The format is a set of bits:

| Bits         | Name      | Meaning, and what the engine does with it                                                                               |
| ------------ | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| `0x00000001` | Tri strip | The geometry was made for triangle strips. What is drawn goes by the flag of its [meshes](#the-split-into-meshes)       |
| `0x00000002` | Positions | It has positions                                                                                                        |
| `0x00000004` | Textured  | It has one set of texture coordinates                                                                                   |
| `0x00000008` | Prelit    | It has a color for each vertex                                                                                          |
| `0x00000010` | Normals   | It has a normal for each vertex. Without them no directional light is applied                                           |
| `0x00000020` | Light     | It is lit. Without this bit the engine turns lighting off for it: see [Light](#light)                                   |
| `0x00000040` | Modulate  | The color of each material multiplies what is drawn with it. Without this bit a material's color is not used            |
| `0x00000080` | Textured2 | It has two sets of texture coordinates or more                                                                          |
| `0x00FF0000` |           | The number of sets of texture coordinates. When it is 0 the number is 2 with Textured2, 1 with Textured, 0 with neither |
| `0x01000000` | Native    | The vertex data is in a form made for one graphics card, in an extension. No file measured has it; a reader refuses it  |

Then, unless the geometry is native and in this order:

1. With Prelit, a color for each vertex: 4 bytes, red, green, blue and alpha.
2. For each set of texture coordinates, a pair of float32 for each vertex: `u`, then `v`. The first set of all vertices comes before the second.
3. For each triangle, 8 bytes: four uint16, which are the second vertex, the first vertex, the index of the material in the material list, and the third vertex, in that order.

Then for each morph target:

| Offset | Size | Type      | Field                                  |
| ------ | ---- | --------- | -------------------------------------- |
| 0      | 12   | 3 float32 | Center of a sphere around the vertices |
| 12     | 4    | float32   | Its radius                             |
| 16     | 4    | uint32    | Not 0 when positions follow            |
| 20     | 4    | uint32    | Not 0 when normals follow              |

followed by a position of 3 float32 for each vertex, when the first of the two says so, and then a normal of 3 float32 for each vertex, when the second does.

- A morph target is one shape of the geometry. Every geometry measured has exactly one. A reader takes the first and skips any other by its size. The engine reads one even where the header says there is none.
- A geometry of no vertices holds neither colors, texture coordinates nor triangles, whatever its format and its number of triangles say: the engine reads the three only when there are vertices. No geometry measured is without vertices.
- A vertex index is 16 bits, and the engine refuses a geometry of 65,536 vertices or more.
- The engine has room for 8 sets of texture coordinates in a geometry, and writes past it for one that says it has more. A reader refuses such a geometry. None measured has more than 2.
- A geometry written by a RenderWare older than 3.4.0.1 has 12 more bytes after the first 16: three float32 that give its materials their surface values. Of the versions the game accepts only 3.4.0.0 is that old, and a reader skips the 12 bytes for it. The two files of version 3.2.0.0 measured have them.
- The sphere is not what the preview camera goes by. That is the collision sphere: see [Where the model is put](#where-the-model-is-put).

A texture coordinate is used as it is: `u` runs across the texture and `v` down it, from the top left texel, as Direct3D has it.

### Materials

The struct of a material list is a count, an int32, and then one int32 for each material of the list. A negative value stands for a material whose chunk follows. Any other value is the index of an earlier entry of the same list, which this entry shares. The Material chunks then follow in the order of the negative values. Every list measured has only negative values.

A material's struct is 28 bytes:

| Offset | Size | Type    | Field                                                                 |
| ------ | ---- | ------- | --------------------------------------------------------------------- |
| 0      | 4    | int32   | Not used. 0 in every file measured                                    |
| 4      | 4    | 4 bytes | Color: red, green, blue, alpha                                        |
| 8      | 4    | int32   | Not used. Leftover bytes in the files measured                        |
| 12     | 4    | int32   | Not 0 when a Texture chunk follows                                    |
| 16     | 4    | float32 | Ambient: how much of the ambient light the surface gives back, 0 to 1 |
| 20     | 4    | float32 | Specular. RenderWare itself does not use it                           |
| 24     | 4    | float32 | Diffuse: how much of a directional light it gives back                |

The order of the last three is ambient, specular, diffuse. What each does to a pixel is under [Light](#light).

The engine reads as many bytes as the struct holds over 28 bytes of zeros, so a struct that is shorter stands for zeros in what it lacks. Every struct measured has the 28.

A Texture chunk names a texture and does not hold one:

| Part            | Holds                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Struct, 4 bytes | A uint32: bits 0 to 7 a filter mode, bits 8 to 11 the addressing along `u`, bits 12 to 15 along `v`, bit 16 set when mip levels come with the texture |
| String          | The texture's name, ended by a zero byte and filled with zeros to a multiple of 4 bytes                                                               |
| String          | The name of a mask. The game does not use it                                                                                                          |
| Extension       | Nothing a preview needs                                                                                                                               |

A string may also be of type `0x13`, a string of 16-bit characters, of which the engine keeps the low byte of each. None was measured. The engine looks for each of the two strings from where it stands and steps over the chunks of any other type. It refuses the texture when a chunk on the way, the string included, was written by a RenderWare outside the two limits.

The game finds the texture by its name in the texture dictionary of the model: see [The textures of a model](#the-textures-of-a-model). The filter and the addressing of this struct are those of a texture the engine would make itself, which the game never lets it do: a texture found in a dictionary keeps the filter and the addressing the dictionary gave it. A reader takes the name and nothing else.

### Atomics

An atomic binds a geometry to a frame. It is the thing that is drawn.

| Offset | Size | Type  | Field                                                |
| ------ | ---- | ----- | ---------------------------------------------------- |
| 0      | 4    | int32 | The index of its frame in the frame list             |
| 4      | 4    | int32 | The index of its geometry in the geometry list       |
| 8      | 4    | int32 | Flags: `0x01` tested for collisions, `0x04` rendered |
| 12     | 4    | int32 | Not used                                             |

- RenderWare draws a clump by drawing each atomic that has `0x04`. Of the 4,326 atomics measured, 4,305 have flags 5 and 21 have 4.
- The struct is read like that of a material: as many bytes as it holds, over 16 bytes of zeros. Every struct measured has the 16.
- When the geometry list is empty, each atomic holds its own Geometry chunk after its struct. No file measured is made that way.
- The engine keeps the atomics of a clump in a list and adds each new one at its head. So the atomics of a clump just read stand in the reverse of the file's order, which is the order the game visits them in. A copy of a clump is made by visiting them and adding each copy at the head again: the copy has them in the file's order.

### Extensions

The type of an addition is a number whose upper 24 bits name who made it. `0x0253F2` is Rockstar.

| Type         | In               | Holds                                                           | A preview needs it for                         |
| ------------ | ---------------- | --------------------------------------------------------------- | ---------------------------------------------- |
| `0x0253F2FE` | Frame            | The frame's name                                                | Vehicles, and the choice of an object's atomic |
| `0x0000011E` | Frame            | The frame's bone number, and on one frame the list of all bones | Skins                                          |
| `0x0000050E` | Geometry         | The meshes: the triangles again, grouped by material            | Everything                                     |
| `0x00000116` | Geometry         | The skin: bones and weights for each vertex                     | Skins                                          |
| `0x0253F2F9` | Geometry         | A second set of vertex colors, for the night                    | Objects that have it                           |
| `0x00000120` | Material, atomic | A material effect: for the game's files an environment map      | Vehicles                                       |
| `0x0253F2FC` | Material         | How the environment map is laid on                              | Vehicles                                       |
| `0x0253F2F6` | Material         | A specular highlight                                            | Vehicles                                       |
| `0x0253F2F3` | Atomic           | Which of the game's own ways of drawing the atomic asks for     | A few objects                                  |
| `0x0253F2FA` | Clump            | The collision model of a vehicle                                | The distance of a vehicle                      |
| `0x0253F2FF` | Clump            | The collision model of a custom object                          | The distance of a custom object                |
| `0x0000001F` | Atomic, material | Which addition's way of drawing the engine attaches             | Nothing: the other chunks already say it       |
| `0x0253F2F8` | Geometry         | Lights, particles and other effects placed on the model         | Nothing                                        |
| `0x0253F2FD` | Geometry         | The pieces the model breaks into                                | Nothing                                        |
| `0x00000135` | Material         | An animation of the texture coordinates                         | Nothing: a preview is one instant              |

Anything else is skipped: among the files measured and counted, a morph addition (`0x105`), mip settings of another console (`0x110`) and a marker of triangle fans (`0x134`).

#### The name of a frame

The chunk's content is the name itself, as many bytes as the chunk's size. In the game's own files no zero byte ends it. The game copies it into 24 bytes and writes the zero byte itself, so a name has 23 bytes at most; a longer one would overwrite what follows it in the game's memory. No name measured is longer than 23 bytes. Of the 23,595 frames measured, 508 have no name, and the game reads those as an empty name.

A tool can write zero bytes after a name all the same. In 16 of the custom files measured, 464 names are followed by one to four of them inside their chunk. To the game a name is a text that a zero byte ends, so it reads such a name without them, and a reader cuts a name at its first zero byte.

Names are how the game tells the parts of a vehicle apart and how it tells a damaged version from a whole one. It looks for the frames of its own lists without regard to case, and so for the `gunflash` of a weapon. What marks a name, such as `_dam`, `_ok` and `_vlo` inside it or `windscreen` at its start, it compares with regard to case. No frame of the stock vehicles measured has a name of the lists in capitals.

#### The split into meshes

What the engine sends to the graphics card is not the triangle list of the geometry. It is this chunk, which holds the same triangles grouped by material:

| Offset | Size | Type   | Field                                              |
| ------ | ---- | ------ | -------------------------------------------------- |
| 0      | 4    | uint32 | Flags: 0 for triangle lists, 1 for triangle strips |
| 4      | 4    | uint32 | The number of meshes                               |
| 8      | 4    | uint32 | The number of indices in all meshes together       |

Then for each mesh:

| Offset | Size | Type   | Field                                                 |
| ------ | ---- | ------ | ----------------------------------------------------- |
| 0      | 4    | uint32 | The number of indices                                 |
| 4      | 4    | int32  | The index of its material in the material list        |
| 8      | 4n   | uint32 | The indices: vertex numbers, 32 bits each in the file |

- A mesh is drawn in one call with one material. The meshes are drawn in the order of the chunk.
- With flag 0, every three indices are a triangle. With flag 1 the indices are one strip: triangle `i` is made of the indices `i`, `i + 1` and `i + 2`, and every second one is wound the other way, as Direct3D reads a strip. A strip repeats indices to jump from one run of triangles to the next, which makes triangles of no area that draw nothing.
- The engine tells the two apart by the low byte of the flags and does not look at the bits above it, but for one: `0x100` marks meshes it draws without their indices, one vertex after the other. The low byte can also name triangle fans, 2, lines, 4 and 8, and points, 16. Every geometry measured has 0 or 1 and no other bit. A reader goes by the low byte as the engine does, and refuses what is not a triangle list or a triangle strip drawn by its indices.
- The engine keeps a vertex number in 16 bits: of the 32 bits an index has in the file it takes the low 16. It keeps the number of meshes in 16 bits as well. No index and no number of meshes measured needs more.
- Every geometry measured has this chunk. Without it the engine builds the meshes itself from the triangle list, one for each material.
- 396 of the 4,326 geometries measured do not have their meshes in the order of the material list, so a reader goes by the index each mesh names.

#### Skin

A skin is in the extension of the geometry. `n` is the geometry's number of vertices.

| Size         | Type       | Field                                                                                                     |
| ------------ | ---------- | --------------------------------------------------------------------------------------------------------- |
| 1            | uint8      | `bones`: the number of bones                                                                              |
| 1            | uint8      | `used`: how many of them a vertex uses                                                                    |
| 1            | uint8      | `weights`: the most weights a vertex has, 1 to 4. 0 marks an older layout                                 |
| 1            | uint8      | Not used                                                                                                  |
| `used`       | uint8 each | The numbers of the used bones. Absent in the older layout                                                 |
| `4 * n`      | uint8 each | For each vertex, the numbers of four bones                                                                |
| `16 * n`     | float32    | For each vertex, four weights, one for each of its four bones                                             |
| `64 * bones` | float32    | For each bone, a matrix of 16 float32 that takes a vertex of the model into the space of that bone        |
| 12           | 3 int32    | A split of the skin for graphics cards that take few bones: a limit, a number of meshes, a number of runs |

- The 16 float32 of a matrix are the four rows of a frame, `right`, `up`, `at` and `pos`, each followed by a fourth value. The fourth values are not part of the matrix: the files measured hold zeros in most of them and leftover bytes in the rest. A reader takes the first three of each row.
- When the number of meshes of the split is above 0, `bones + 2 * (meshes + runs)` more bytes follow. Every skin measured has a split of three zeros.
- In the older layout there is no list of used bones, and each bone's matrix is preceded by 4 bytes that are skipped. One of the 524 skins measured has it.
- The game scales the four weights of each vertex so that they add up to 1 when it takes a skinned model in. 47 of the 524 skins measured have vertices whose weights do not.
- The engine has two ways of moving the vertices of a skin, on the processor and in a vertex shader, and it picks the routine of either by `weights`. On the processor it blends no more weights of a vertex than that number: the first bone alone, at full weight, for 1, the first two for 2, and all four above that. The routine for four takes the first bone alone when its weight is 1 or more, the third bone only when its weight is above 0, and the fourth only when the third counted. With 1 and a list of one used bone, every vertex is moved by that bone. For an older skin the engine works the number out: it starts from 1, and at each vertex counts on for as long as the next weight is not 0. The 523 skins measured that are in the newer layout come out the same this way as by the plain sum of their four weights.
- A file older than these keeps the skin in the extension of the atomic, and the engine reads it from there when the geometry has none. No atomic measured has one.

#### Bones

The extension of a frame holds, for a skin:

| Offset | Size | Type  | Field                                                         |
| ------ | ---- | ----- | ------------------------------------------------------------- |
| 0      | 4    | int32 | A version, `0x100`. The engine refuses any other              |
| 4      | 4    | int32 | The frame's bone number, by which animations name it          |
| 8      | 4    | int32 | The number of bones of the hierarchy. 0 on all frames but one |

and when that number is above 0:

| Size | Type   | Field                                                          |
| ---- | ------ | -------------------------------------------------------------- |
| 4    | uint32 | Flags of the hierarchy. 0 in every file measured               |
| 4    | int32  | The size of a key of its animations. 36 in every file measured |

and then for each bone, 12 bytes: its bone number, its index in the hierarchy, and its flags, an int32 each.

The list is the tree of the bones written out in one line. Bone `i` of the list is bone `i` of the skin's matrices and of each vertex's four bone numbers. The flags say how to walk it:

| Flag | Meaning                                                                   |
| ---- | ------------------------------------------------------------------------- |
| 1    | This bone has no children: after it, go back to the parent last kept      |
| 2    | This bone has a brother that comes later: keep its parent before going on |

To give each bone its matrix in the model's space, walk the list with a stack of matrices and a current parent, which starts as the matrix of the frame above the one that holds the list:

```text
for each bone i, in order:
  world[i] = local[i] * parent
  if flags[i] has neither 1 nor 2: parent = world[i]
  if flags[i] is 1:                parent = pop()
  if flags[i] is 2:                push(parent); parent = world[i]
  if flags[i] is 3:                the parent is left as it is
```

The last bone of a list has the flag 1 with nothing left to take back. Nothing follows it, so nothing is read from the stack there.

With the list on the first frame below the root, as in all but one of the skins measured, the walk starts from the root. In the space of the clump's root that is the identity, whatever matrix the file gives the root: [the game writes the place of the ped over it](#a-skin).

`local[i]` is the matrix of the frame whose bone number the entry names, or the matrix of that bone in a pose. The game only ever draws a skin in a pose, and [the pose it builds](#from-a-pose-to-vertices) takes neither the rotation nor the position of a bone from its frame. A pose gives a bone a rotation as a quaternion (x, y, z, w) and a position, and the three rows of its matrix are:

```text
right = (1 - 2 * (y*y + z*z),  2 * (x*y + w*z),      2 * (x*z - w*y))
up    = (2 * (x*y - w*z),      1 - 2 * (x*x + z*z),  2 * (y*z + w*x))
at    = (2 * (x*z + w*y),      2 * (y*z - w*x),      1 - 2 * (x*x + y*y))
```

A vertex `v` then lands, in the space of the clump's root, at:

```text
sum over its four bones b of:  weight[b] * (v * skin[b] * world[b])
```

with `skin[b]` the matrix of the skin chunk. A normal is turned the same way, without the positions. The frame the atomic hangs on plays no part.

With the frames of the file as the pose, `skin[b] * world[b]` is one and the same matrix for every bone in all 54 stock skin clumps measured: the frames of a stock file are the pose its skin was made in. That matrix is not the identity. The vertices of a stock skin are stored in the space of one of its bones, with the body's height along `x`, and in the file's own pose the figure lies along `y` with its arms out. It is the animation that stands it up. In 405 of the 468 custom skins measured the frames are not the pose the skin was made in at all.

In the 524 skins measured the list is on frame 1, the first below the root, or once on frame 2. The stock skins have 32 bones, or 37 or 61 where the model has fingers or a face that move.

#### Night colors

A uint32 that is 0 when nothing follows. Otherwise a color of 4 bytes for each vertex follows it: the vertex colors for the night. The vertex colors of the geometry itself are then those for the day. What the game makes of the two is under [Vertex colors](#vertex-colors).

#### Material effects

In the extension of a material, a uint32 of flags, 2 for an environment map, and then two entries. Each starts with a uint32 that is its kind, and a kind of 0 holds nothing more. An environment map, kind 2, holds:

| Size | Type    | Field                                    |
| ---- | ------- | ---------------------------------------- |
| 4    | float32 | How strong the reflection is             |
| 4    | uint32  | Not 0 to use the alpha of what is behind |
| 4    | uint32  | Not 0 when a Texture chunk follows       |

and then that Texture chunk, which names the picture to reflect. In the stock vehicles measured the first entry is an environment map and the second is empty, and the texture is `xvehicleenv128` or `vehicleenvmap128`. All 3,388 effects measured are of that shape. The engine knows other kinds, whose layouts are not given here: a reader that meets one steps over the chunk by its size and leaves the material without an effect.

In the extension of an atomic the same type is one uint32, not 0 when the atomic uses effects.

The game adds two chunks of its own to a material:

| Type         | Size | Holds                                                                                                                           |
| ------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------- |
| `0x0253F2FC` | 24   | Five float32, the scale of the map along `u` and `v`, how fast it slides along each, and its shininess, then 4 bytes that are 0 |
| `0x0253F2F6` | 28   | A float32, the strength of a highlight, and the name of a texture in 24 bytes                                                   |

What a vehicle's materials do with them is under [Reflections](#reflections).

#### The way an atomic is drawn

The chunk `0x0253F2F3` of an atomic is one uint32. The game knows three values: `0x53F20098` and `0x53F2009C` for the two ways it draws buildings, and `0x53F2009A` for the way it draws vehicles. An atomic without the chunk is drawn the engine's own way, unless its geometry has both vertex colors and night colors, which also makes it a building. See [Vertex colors](#vertex-colors).

#### Collision in a model file

The chunk `0x0253F2FA` in the extension of a clump holds a collision model, the same bytes as an entry of a collision file: see [Collision bounds](#collision-bounds). The game reads it for vehicles, whose collision is nowhere else. All 98 stock vehicle files measured have it, as a `COL3`, and in the 97 looked at closer it is named after the model with `_col` added.

The chunk `0x0253F2FF` is SA-MP's. 1,300 of the 2,187 custom objects measured carry it in the extension of their clump: a collision model, named `samp` in 1,063 of them and otherwise in 237, most of those after the model itself. The game does not know the type and skips it; the client reads it for the models a server hands out. See [Custom models](#custom-models).

### What a reader may skip

Every chunk is stepped over by its size, so skipping costs nothing. A reader for previews need not look inside:

- The lights and the cameras of a clump.
- The triangle list of a geometry that has its meshes, and the sphere of its morph target. What is drawn is the meshes.
- The name of a texture's mask and the Extension of a Texture chunk.
- The split at the end of a skin.
- In the extension of a geometry, the effects and the pieces it breaks into.
- In the extension of an atomic, the chunk `0x1F` and the flag of the material effects.
- In the extension of a material, the animation of texture coordinates.
- A collision chunk beyond its first 72 bytes.
- Any type the table above does not have.

It reads the reflection chunks of a material only when it draws reflections, the bones and the skin only for a skin, and a collision chunk only for a vehicle or a custom object.

### What a reader returns

For a preview a reader gives back:

- The frames: name, matrix, parent, and the bone number and bone list where they are.
- The geometries: positions, normals when present, vertex colors and night colors when present, the sets of texture coordinates, the flags, and the meshes with their index lists and whether they are strips.
- The materials of each geometry: color, the three surface values, the texture's name, and the effect chunks.
- The skin of a geometry, when it has one.
- The atomics: frame, geometry, flags.
- The collision chunk of the clump, as bytes.

It refuses a file whose clump the game would refuse, and says why: a version outside the two limits, a chunk that runs past its parent, a count that does not fit the bytes that follow, a parent that comes after its child, a native geometry.

### Measured

Every `.dff` on disk was read with a parser written from this section: 7,378 files, of which 2,826 differ in content, 244,837,271 bytes together. All of them parse to the last byte of their clump. Four are files a reader refuses all the same: the 2 of version 3.2.0.0, and 2 with a frame out of order. 170 are the game's own or come with tools: 98 vehicles, 35 skins and body parts, and 37 weapons and objects. 2,656 are the custom models of three gamemodes: 469 skins and 2,187 objects.

| Point                       | Measured                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| RenderWare version          | 3.6.0.3 in 2,823 files, 3.5.0.0 in 1, 3.2.0.0 in 2, which the game would refuse                    |
| Chunks at the top           | One clump in 2,816 files. Three clumps in 10, all of them body parts of the player's model         |
| After the last chunk        | Zeros in 178 files, nothing in the others                                                          |
| Clump struct                | 12 bytes in 2,844 clumps, 4 bytes in the 2 of version 3.2.0.0. No cameras; lights in 30 clumps     |
| Geometries                  | 4,326, with 4,801,458 vertices and 3,229,362 triangles. One morph target each. None native         |
| Sets of texture coordinates | 1 in 3,331 geometries, 2 in 987, all of them parts of vehicles, 0 in 8                             |
| Positions and normals       | Both in 3,481 geometries, positions alone in 845                                                   |
| Vertex colors               | In 994 geometries. Night colors in 942                                                             |
| Meshes                      | Lists in 2,710 geometries, strips in 1,616. The stock vehicles are all strips, the skins all lists |
| Materials                   | 24,872, each with a struct of 28 bytes. 24,241 name a texture, 877 of those a mask                 |
| Material lists              | No shared entry in any                                                                             |
| Atomic struct               | 16 bytes in all 4,326                                                                              |
| Skins                       | 524: 32 bones in 493, 37 in 24, 61 in 6, 2 in 1. At most 4 weights in 467, 3 in 51, 2 in 4, 1 in 1 |
| Frames                      | 23,595. One root in every clump. A single frame in 2,169 clumps, 33 in 495, 66 at most             |
| Frames out of order         | A parent that comes after its child in 2 files, a custom object and a test file                    |
| Vehicle files               | 2 to 26 atomics and 6 to 66 frames                                                                 |

Four geometries, all in the animal models of one gamemode, name a material their list does not have. The parser reports them, and the game would read past the list.

The custom object with a frame out of order is `apple_red.dff` of one gamemode: its frame 0 names frame 1 as its parent. The game attaches a frame to its parent as it reads it, so here it would attach frame 0 to whatever its memory held in the place of a frame not read yet.

Another reader parsed the 15,347 model files of a whole install and found the same picture: no native geometry, no geometry inside an atomic, 2,203 lights and no camera, and the versions 3.6.0.3, 3.5.0.0 in 1,122 chunks and 3.4.0.3 in 6.

### How this is known

| Rule                                                          | Known from   | Where                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The first clump of the file is read                           | source       | `gta-m` `Core/FileLoader.cpp` (`LoadAtomicFile`, `LoadClumpFile`)                                                                                                                                                                                                                                                                |
| The player's body parts are read whole                        | source, file | `gta-m` `Core/FileLoader.cpp` (`LoadClumpFile`), `Clothes/ClothesBuilder.cpp` (`RequestGeometry`), `Renderer/streaming.cpp` (`RequestPlayerSection`); `stock` `player`                                                                                                                                                           |
| A dictionary of texture animations in front of the clump      | source, file | `gta-m` `Renderer/streaming.cpp` (`ConvertBufferToObject`); `sa-engine` `docs/re/formats.md` for the count                                                                                                                                                                                                                       |
| The clump: its struct and the order of what follows           | source       | `gta-m` `world/baclump.c` (`RpClumpStreamRead`)                                                                                                                                                                                                                                                                                  |
| Versions refused                                              | source       | The same, and every reader below: each compares the version of its struct with the two limits. The limits, `0x34000` and `0x36003`, are the constants of the same RenderWare in `gta-android` `src/RWMBR/SDK/src/plcore/babinary.h`. The headers `gta-r` carries are those of RenderWare 3.7.0.2, whose lower limit is `0x35000` |
| The frame list and the extension of each frame                | source       | `gta-m` `src/babinfrm.c` (`_rwFrameListStreamRead`)                                                                                                                                                                                                                                                                              |
| A matrix is four rows and a point is multiplied from the left | source       | `gta-m` `src/plcore/bamatrix.c` (`RwMatrixMultiply`, `RwMatrixRotate`), `src/baframe.c`                                                                                                                                                                                                                                          |
| The geometry: format, colors, coordinates, triangles, shapes  | source       | `gta-m` `world/bageomet.c` (`RpGeometryStreamRead`, `RpGeometryCreate`); `gta-r` `rpworld.h` for the names of the bits                                                                                                                                                                                                           |
| The order of a triangle's four values                         | source       | `gta-m` `world/bageomet.c` (`RpGeometryStreamRead`): two 32-bit words, the vertices 0 and 1, then vertex 2 and the material                                                                                                                                                                                                      |
| 65,536 vertices are refused                                   | source       | `gta-m` `world/bageomet.c` (`RpGeometryCreate`)                                                                                                                                                                                                                                                                                  |
| A texture coordinate is used as it is                         | derived      | The engine hands the coordinates to Direct3D unchanged, and [a texture's rows are stored from the top](assets.md#dxt-blocks). `gta-m` `driver/d3d9/D3D9pipe.c` (`_rxD3D9Instance`)                                                                                                                                               |
| The material list and its shared entries                      | source       | `gta-m` `world/bamatlst.c` (`_rpMaterialListStreamRead`)                                                                                                                                                                                                                                                                         |
| The material's 28 bytes                                       | source       | `gta-m` `world/bamateri.c` (`RpMaterialStreamRead`); `gta-r` `rpworld.h` (`RpMaterialChunkInfo`), `rwplcore.h` (`RwSurfaceProperties`)                                                                                                                                                                                           |
| The texture's struct, its two strings and its lookup          | source       | `gta-m` `src/babintex.c` (`RwTextureStreamRead`), `src/plcore/rwstring.c`, `src/batextur.c` (`RwTextureRead`)                                                                                                                                                                                                                    |
| A texture found keeps its own filter and addressing           | source       | `gta-m` `src/babintex.c` (`RwTextureStreamRead`)                                                                                                                                                                                                                                                                                 |
| The atomic's 16 bytes, and a geometry inside an atomic        | source       | `gta-m` `world/baclump.c` (`ClumpAtomicStreamRead`)                                                                                                                                                                                                                                                                              |
| Only atomics with `0x04` are drawn                            | source       | `gta-m` `world/baclump.c` (`RpClumpRender`)                                                                                                                                                                                                                                                                                      |
| The order of a clump's atomics, read and copied               | source       | `gta-m` `world/baclump.c` (`RpClumpAddAtomic`, `RpClumpClone`); `gta-r` `rwplcore.h` (`rwLinkListAddLLLink`)                                                                                                                                                                                                                     |
| How an extension is read                                      | source       | `gta-m` `src/plcore/batkbin.c` (`_rwPluginRegistryReadDataChunks`)                                                                                                                                                                                                                                                               |
| The name of a frame                                           | source, file | `gta-m` `RwStuff/NodeNamePlugin.cpp`; the custom models measured for the names that zero bytes follow                                                                                                                                                                                                                            |
| The meshes                                                    | source       | `gta-m` `world/bamesh.c` (`_rpMeshRead`), `world/bageomet.c` (`RpGeometryUnlock`)                                                                                                                                                                                                                                                |
| The flags of the meshes                                       | source       | `gta-m` `world/bamesh.c` (`_rpMeshOpen`), `driver/d3d9/D3D9pipe.c` (`_rxD3D9Instance`); `gta-r` `rpworld.h` (`RpMeshHeaderFlags`)                                                                                                                                                                                                |
| How a strip is read                                           | derived      | From Direct3D's triangle strip, which is what the engine draws a strip mesh as. `gta-m` `driver/d3d9/D3D9pipe.c`                                                                                                                                                                                                                 |
| The skin                                                      | source       | `gta-m` `plugin/skin2/rpskin.c` (`SkinGeometryRead`, `SkinAtomicRead`), `plugin/skin2/bsplit.c`                                                                                                                                                                                                                                  |
| The weights are scaled to add up to 1                         | source       | `gta-m` `ModelInfo/ClumpModelInfo.cpp` (`CClumpModelInfo::SetClump`)                                                                                                                                                                                                                                                             |
| The bones, and how the list is walked                         | source       | `gta-m` `plugin/hanim/rphanim.c` (`HAnimRead`, `RpHAnimHierarchyUpdateMatrices`)                                                                                                                                                                                                                                                 |
| The matrix of a quaternion                                    | source       | `gta-r` `rtquat.h` (`RtQuatUnitConvertToMatrix`), which the bone code calls for each key                                                                                                                                                                                                                                         |
| The frames of a stock skin are the pose it was made in        | file         | The skins on disk: the product of the two matrices, bone by bone                                                                                                                                                                                                                                                                 |
| Where a skinned vertex lands                                  | source       | `gta-m` `plugin/skin2/d3d9/x86matbl.c` (`_rpSkinPrepareAtomicMatrix`)                                                                                                                                                                                                                                                            |
| How many weights of a vertex are blended                      | source, file | `gta-m` `plugin/skin2/d3d9/skind3d9.c`, `skind3d9generic.c`, `plugin/skin2/rpskin.c` (`SkinFindMaxWeights`); the skins on disk                                                                                                                                                                                                   |
| Night colors                                                  | source       | `gta-m` `Pipes/MBR/CustomBuildingDNPipeline.cpp` (`pluginExtraVertColourStreamReadCB`)                                                                                                                                                                                                                                           |
| Material effects                                              | source       | `gta-m` `plugin/matfx/rpmatfx.c` (`MatFXMaterialStreamRead`, `MatFXAtomicStreamRead`)                                                                                                                                                                                                                                            |
| The game's two chunks on a material                           | source       | `gta-m` `Pipes/MBR/CustomCarEnvMapPipeline.cpp` (`pluginEnvMatStreamReadCB`, `pluginSpecMatStreamReadCB`), its header                                                                                                                                                                                                            |
| The chunk that says how an atomic is drawn                    | source       | `gta-m` `RwStuff/PipelinePlugin.cpp`, `Pipes/CustomBuildingRenderer.cpp`, `Pipes/CarFXRenderer.cpp`                                                                                                                                                                                                                              |
| Collision in a vehicle's file                                 | source       | `gta-m` `Collision/CollisionPlugin.cpp` (`ClumpCollisionStreamRead`), `Core/FileLoader.cpp` (`LoadClumpFile`)                                                                                                                                                                                                                    |
| The chunk `0x0253F2FF`                                        | source, file | `samp-r3` `game/FontMenuPad.cpp` (`ReadCustomCollision`); the custom models measured                                                                                                                                                                                                                                             |
| Everything under Measured                                     | file         | The model files on disk: see [Sources](#sources)                                                                                                                                                                                                                                                                                 |
| The counts over a whole install                               | file         | `sa-engine` `docs/re/formats.md`, another reader's                                                                                                                                                                                                                                                                               |

## Which files a number means

A model number says nothing about files. The game learns what each number is from text files, the definition files, which it reads once when it starts.

### The two lists

`data/default.dat` is read first and `data/gta.dat` second. Both are read line by line with the reader that [The game files the editor reads](assets.md#format) describes for `fonts.dat`: every byte below 32 and every comma becomes a space, and leading spaces are dropped. A line that starts with `#` is skipped. The others are told apart by their first word:

| Line starts with | What the game does with the rest of the line                            |
| ---------------- | ----------------------------------------------------------------------- |
| `IMG`            | Registers the archive                                                   |
| `IDE`            | Reads the definition file                                               |
| `TEXDICTION`     | Reads the texture dictionary and adds its textures to a common one      |
| `COLFILE`        | Reads the collision file, after a number that it skips                  |
| `MODELFILE`      | Reads the loose model file as an object                                 |
| `HIERFILE`       | Reads the loose model file as a clump                                   |
| `IPL`            | Reads a file that places things on the map. A preview has no use for it |
| `EXIT`           | Stops reading the list                                                  |

Paths are relative to the game's folder and written with backslashes. The stock `gta.dat` examined has 54 `IDE` lines. The stock `default.dat` was not on disk; the client's own names three more, `DATA\DEFAULT.IDE`, `DATA\VEHICLES.IDE` and `DATA\PEDS.IDE`, and another reader counts three in the stock file too.

### Definition files

A definition file, with the extension `.ide`, is read line by line the same way. An empty line and a line that starts with `#` are skipped. The others belong to sections: a line whose first four characters are a section's name opens it, and a line that starts with `end` closes it. A line is split at spaces, which is what the commas have become.

| Section        | A line holds, in order                                                                                                                                                                                            | Makes                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `objs`         | number, model name, dictionary name, draw distance, flags                                                                                                                                                         | An object                              |
| `tobj`         | the same, then two hours                                                                                                                                                                                          | An object shown during part of the day |
| `weap`         | number, model name, dictionary name, animation file, a count, draw distance                                                                                                                                       | A weapon, which is a clump             |
| `hier`         | number, model name, dictionary name                                                                                                                                                                               | A clump                                |
| `anim`         | number, model name, dictionary name, animation file, draw distance, flags                                                                                                                                         | A clump that can be animated           |
| `cars`         | number, model name, dictionary name, kind, handling name, game name, animation file, class, frequency, flags, component rules in hexadecimal, wheel model, front wheel size, rear wheel size, wheel upgrade class | A vehicle                              |
| `peds`         | number, model name, dictionary name, type, stats, animation group, two values in hexadecimal, animation file, two radio stations, three names for its voice                                                       | A skin                                 |
| `txdp`         | dictionary name, name of its parent                                                                                                                                                                               | A parent for a dictionary              |
| `path`, `2dfx` | Nothing a preview needs                                                                                                                                                                                           |                                        |

- The model file of a number is its model name with `.dff`, and its texture dictionary is its dictionary name with `.txd`. Both are looked up in the archives without regard to case. A name is 20 characters at most in an object's line.
- An `objs` or `tobj` line is tried in the form above first. If it does not give all its values, or if its draw distance is below 4, the game reads it in an older form, which has a count of 1 to 3 after the dictionary name, then that many draw distances, then the flags. Two of the 14,205 lines measured are read in the older form, and one of the two stops before its flags.
- The kind of a vehicle is one of `car`, `mtruck`, `quad`, `heli`, `plane`, `boat`, `train`, `f_heli`, `f_plane`, `bike`, `bmx` and `trailer`.
- A `cars` line may stop after the component rules: 11 of the 212 stock lines do, all of them vehicles without road wheels. The wheel sizes of such a vehicle are then whatever the game's memory held.
- The game counts the values of a line only for `hier`, which has to give 3, for `anim`, which has to give 6, and for an object, by the two forms above. A `weap`, `cars`, `peds` or `txdp` line that stops early, or holds a value that is not of the kind the game reads there, is taken all the same, with whatever its memory held in the place of what it did not read. A reader has nothing to put there. It gives no model for a line that stops before what a preview needs of it: the draw distance of a weapon, the animation group of a skin, the component rules of a vehicle.

The flags of an object that bear on a picture:

| Bit        | Meaning                                 |
| ---------- | --------------------------------------- |
| `0x4`      | Drawn after the other things of a scene |
| `0x8`      | Drawn additively, and after the others  |
| `0x40`     | Does not write depth                    |
| `0x1000`   | Has a damaged version in its model file |
| `0x200000` | Drawn without culling of back faces     |

A preview draws one object alone and directly, so of these only `0x1000` changes it: see [An object](#an-object).

### What the stock files declare

Measured on 56 definition files of the stock copy examined: 53 of the 54 that its `gta.dat` names, and the three that `default.dat` names. The one it lacks is `DATA\TXDCUT.IDE`. The copy holds two more files that its `gta.dat` does not name and that are not counted here: one with 15 `txdp` lines and one with 7 `objs` lines.

| Section | Lines  | Numbers       |
| ------- | ------ | ------------- |
| `peds`  | 276    | 0 to 299      |
| `hier`  | 35     | 1 to 397      |
| `weap`  | 50     | 321 to 373    |
| `cars`  | 212    | 400 to 611    |
| `objs`  | 14,045 | 320 to 18630  |
| `tobj`  | 160    | 1657 to 18097 |
| `anim`  | 54     | 2873 to 18102 |

No number from 612 to 614 is declared. The dictionary of a model has the model's own name for 726 of the 14,832 models and another name for the rest, so the definition files cannot be guessed around.

### The textures of a model

When the game reads a model file it first makes the model's dictionary the current one. Each material's texture name is then looked for:

1. In the current dictionary.
2. In the parent of that dictionary, then in the parent's parent, and so on.

A texture that is in none of them is not an error. The material has no texture, and it is drawn with its color and the light alone.

A dictionary gets a parent in one of two ways. A `txdp` line names one. And the dictionary of every vehicle gets the dictionary called `vehicle` as its parent, which the game fills from `models/generic/vehicle.txd`.

Vehicles are looked up differently all the same. While a vehicle's model file is read, a texture name is looked for:

1. In `vehicle.txd`.
2. In the vehicle's own dictionary.

and in no parent. A texture of `vehicle.txd` therefore wins over one of the same name in the vehicle's own dictionary. A texture whose name starts with `remap` is the vehicle's paint job: the game marks it by turning the first character of its name into `#`.

Names are compared as [a dictionary's names are](assets.md#the-texture-header): without regard to the case of the letters `a` to `z`.

`vehicle.txd` is 1,360,296 bytes in the stock copy and holds 19 textures, all of them stored uncompressed. The materials of the 98 stock vehicles measured name `vehiclegeneric256` 2,346 times, `vehiclegrunge256` 807 times and `vehiclelights128` 560 times, and their reflection chunks name `xvehicleenv128`, `vehicleenvmap128` and `vehiclespecdot64`. The client serves the game its own `vehicle.txd` from `samp.saa`, of the same size and with the same 19 names. 18 of its textures are those of the stock file, pixel for pixel. The one that differs is `vehiclegrunge256`: see [Dirt](#dirt).

### What SA-MP adds

The client changes the game's lists before the game reads them: it serves its own `gta.dat`, `default.dat`, `default.ide`, `peds.ide` and `vehicles.ide`, among other files, and its `gta.dat` names two more definition files, `SAMP\samp.IDE` and `SAMP\custom.IDE`, after the stock ones.

| What                    | Change                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skins                   | Its `peds.ide` declares 299 skins where the stock file has 276. The 23 more are 1 to 6, 8, 42, 65, 86, 119, 149, 208, 265 to 273 and 289. It also gives 290 to 299 models of their own, such as `ROSE` and `CESAR`, where the stock file has the placeholders `special01` to `special10` with the dictionary `generic` |
| Numbers 300 to 319      | The stock `default.ide` declares 20 clumps there, the placeholders of the game's scenes. The client's does not                                                                                                                                                                                                         |
| Vehicles                | Its `vehicles.ide` declares the same 212 vehicles. It serves its own `handling.cfg` too, which differs in the model flags of two lines: 0x1 of `BRAVURA`, which counts for rear doors, and 0x8 of `LINERUN`, which no preview goes by                                                                                  |
| Objects                 | `SAMP\samp.IDE` declares the client's own objects. The file was not on disk. Another tool lists 1,435 of them: 11682 to 11753 and 18631 to 19999                                                                                                                                                                       |
| Four objects of the map | Its `LAxref.ide`, `LAn2.ide` and `LAw2.ide` give 3781, 4587, 4605 and 6391 the models `LSOffice1Floors`, `LSOffice1`, `LSOffice1Glass` and `LSBeachSide`, which are in `SAMP.img`                                                                                                                                      |
| Room                    | The game's table of objects is enlarged from 14,000 to 20,000 entries, and its table of skins to 319                                                                                                                                                                                                                   |

No folder of a player has the client's copies of the game's files, so what they declare beyond the stock ones is carried by the editor: the 33 skins and the four objects above, by the names the client's files give them. They are laid over the player's own files, and `SAMP/samp.ide` and `SAMP/custom.ide` over those.

The client's `peds.ide` declares no skin for 74 and none above 299. The documentation lists skins up to 311 and says that 300 to 311 came with 0.3.7. One tool counts 1,447 lines in `SAMP\samp.IDE`, 1,363 of them from 18631 on, and two others list the objects: 1,435, of which 1,363 are from 18631 on. So the 12 lines that are left are of numbers below 18631 and no objects, and skins 300 to 311 are 12: that file declares them. Their animation groups are not known from a file. The editor has the ones two gamemodes and another tool agree on, for a folder whose `samp.ide` does not say. Skin 0 is declared with the model name `null` and the dictionary `generic`: it has no model file of its own, and the game puts it together from body parts and clothes kept in `models/player.img`. That case is not covered here: see [What is not known](#what-is-not-known).

### The placeholder

Model 18631 is the first of the client's own objects. The client shows it in the place of an object it cannot show: a number with no definition, a custom object that has not arrived, and four stock objects it never previews. Another tool lists it under the name `NoModelFile`. Its files are in `SAMP/SAMP.img`, which was not on disk, so its shape was not measured.

### Custom models

A server can hand its players models of its own, on a client that downloads them (0.3.DL and open.mp).

| Kind   | Numbers         | Declared by the script with                      |
| ------ | --------------- | ------------------------------------------------ |
| Skin   | 20001 to 30000  | `AddCharModel(baseid, newid, dff, txd)`          |
| Object | -1000 to -30000 | `AddSimpleModel(world, baseid, newid, dff, txd)` |

- Each is a loose `.dff` and a loose `.txd`. The client keeps what it downloads in `Documents\GTA San Andreas User Files\SAMP\cache`, in a folder for each server and under names made from checksums, so a file cannot be found there by its number. The editor asks the user for the two files and the number.
- The base number is the model the client falls back to when the download fails, and also the one it makes the new model from. It copies what the game knows of the base, byte for byte, and then puts the new dictionary and the new model file in. So a custom skin has the animation group of its base, and a custom object the collision model of its base until its own file brings another.
- The base of a skin has to be a skin, and that of an object has to be an object of a section `objs` or `tobj`. With any other the client makes no model, and shows the placeholder.
- A custom model has its own dictionary and nothing behind it: the dictionary of the base is not looked in, and neither is any parent.
- A custom model's file may start with one dictionary of texture animations, which the client skips, and must then hold a clump.
- A custom object's collision is in its model file, in the chunk `0x0253F2FF` of the clump's extension. The client takes it only when it is a `COL3` of at most 262,144 bytes. 887 of the 2,187 custom objects measured have no such chunk, and stand as far away as the object they are based on would.
- The dictionaries of custom models are where formats outside the game's own turn up. The 1,152 measured hold 12,327 textures: 10,892 DXT1, 1,181 DXT3, 164 and 64 of the two uncompressed kinds, 24 DXT5, and 2 that name DXT3 without the flag that [the game goes by](assets.md#direct3d-format), which it refuses. 4,138 of them hold more than one mip level.

### How this is known

| Rule                                                        | Known from   | Where                                                                                                                                                                                                                                             |
| ----------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default.dat` first, then `gta.dat`                         | source       | `gta-m` `Core/Game.cpp` (`CGame::Initialise`)                                                                                                                                                                                                     |
| The first words of a list's lines                           | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CFileLoader::LoadLevel`)                                                                                                                                                                                  |
| Sections, their names and how a line is split               | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObjectTypes`), `Core/FileLoader.cpp` (`LoadLine`)                                                                                                                                                     |
| The values of each section's line                           | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObject`, `LoadTimeObject`, `LoadWeaponObject`, `LoadClumpObject`, `LoadAnimatedClumpObject`, `LoadVehicleObject`, `LoadPedObject`, `LoadTXDParent`)                                                   |
| The older form of an object's line                          | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObject`)                                                                                                                                                                                              |
| The flags of an object                                      | source       | `gta-m` `Core/FileLoader.h`, `Core/FileLoader_overlay.cpp` (`SetBaseModelInfoFlags`)                                                                                                                                                              |
| A model's dictionary is found or made by name               | source       | `gta-m` `ModelInfo/BaseModelInfo.cpp` (`SetTexDictionary`), `RwStuff/TxdStore.cpp`                                                                                                                                                                |
| The current dictionary, then its parents                    | source       | `gta-m` `Renderer/streaming.cpp` (`ConvertBufferToObject`), `RwStuff/TxdStore.cpp` (`TxdStoreFindCB`)                                                                                                                                             |
| A texture that is not found leaves the material without one | source       | `gta-m` `RwStuff/TxdStore.cpp` (`TxdStoreLoadCB`), `world/bamateri.c` (`RpMaterialStreamRead`)                                                                                                                                                    |
| Every vehicle's dictionary has `vehicle` as its parent      | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadVehicleObject`, `CVehicleModelInfo::SetupCommonData`)                                                                                                                                                 |
| How a vehicle's textures are looked for, and `remap`        | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`FindTextureCB`, `UseCommonVehicleTexDicationary`), `Core/FileLoader.cpp` (`LoadClumpFile`)                                                                                                             |
| What the stock files declare                                | file         | `stock` `gta.dat`, `data`, `ide`, `vehicles`: 56 definition files                                                                                                                                                                                 |
| `vehicle.txd`                                               | file         | `stock` `vehicles/vehicle.txd`; `samp-dashr` `archive/files/vehicle.txd`; the stock vehicle files for the names used                                                                                                                              |
| The client's lists and its definition files                 | file         | `samp-dashr` `archive/files`: `gta.dat`, `default.dat`, `default.ide`, `peds.ide`, `vehicles.ide`, `LAxref.ide`, `LAn2.ide`, `LAw2.ide`, `props.ide` and `handling.cfg`, each compared with the file of the name in `stock`                       |
| The client serves them to the game                          | game         | `samp-r4` `docs/phase3/trace-notes.md`, from what the original client was seen to read                                                                                                                                                            |
| The enlarged tables                                         | source       | `samp-r4` `docs/phase3/saa2-notes.md`, `docs/re/subsystems/gta-patches.md`                                                                                                                                                                        |
| The client's own objects                                    | source       | `preview-studio` `data/samp-objects.json`, another tool's list                                                                                                                                                                                    |
| Skin 0 is built from parts                                  | source, file | `samp-dashr` `archive/files/peds.ide`; `gta-m` `Clothes/ClothesBuilder.cpp`                                                                                                                                                                       |
| Skins 300 to 311 in the documentation                       | source       | `omp-docs` `resources/skins.md`                                                                                                                                                                                                                   |
| That `samp.IDE` declares them                               | derived      | From the counts of `sa-encyclopedia`, `libsamp` and `preview-studio`. The file was not seen                                                                                                                                                       |
| When the placeholder is shown                               | source       | `samp-r3` `game/CTextDraw.cpp` (`CreatePreview`), `gui/Snapshot.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                                                                                    |
| The numbers of custom models and where they are kept        | source       | `omp-docs` `functions/AddCharModel.md`, `functions/AddSimpleModel.md`                                                                                                                                                                             |
| What the client accepts as a custom model's file            | source       | `samp-r5` `closure_rw_clump_file.cpp`                                                                                                                                                                                                             |
| The chunk `0x0253F2FF` and its limits                       | source       | `samp-r3` `game/FontMenuPad.cpp` (`ReadCustomCollision`, `RegisterCollisionChunk`)                                                                                                                                                                |
| What a custom model takes from its base                     | source       | `samp-r3` `game/FontMenuPad.cpp` (`ClonePedModelInfo`, `CloneAtomicModelInfo`, `LoadModelTxd`, `LoadCustomPedModel`, `LoadCustomObjectModel`), `game/util/ModelInfo.cpp` (`ModelHasDrawDist`), whose five kinds are those `gta-r` has for objects |
| What the custom dictionaries hold                           | file         | The dictionaries of three gamemodes: see [Sources](#sources)                                                                                                                                                                                      |

## Collision bounds

The preview camera does not look at a model's vertices to decide how far away to stand. It reads two values of the model's collision data: the radius of its bounding sphere, and for an object the center of that sphere. Where those come from depends on the kind of model.

| Kind                             | The bounds come from                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Object, `objs`, `tobj` or `anim` | A collision file in an archive                                                                                           |
| Weapon, `weap`                   | One collision model all weapons share: radius 0.25, center (0, 0, 0)                                                     |
| Clump, `hier`                    | One all of them share: radius 2, center (0, 0, 0)                                                                        |
| Vehicle                          | The chunk `0x0253F2FA` of its model file, which the game then changes: see [A vehicle](#a-vehicle)                       |
| Custom object                    | The chunk `0x0253F2FF` of its model file. Without one the client takes, the collision model of the object it is based on |
| Skin                             | Not read: a skin stands at a fixed distance                                                                              |
| A model with no collision data   | Radius 0 and center (0, 0, 0)                                                                                            |

### A collision model

A collision file, with the extension `.col`, is a run of collision models one after the other. Each starts with 32 bytes:

| Offset | Size | Type   | Field                                                                    |
| ------ | ---- | ------ | ------------------------------------------------------------------------ |
| 0      | 4    | bytes  | A tag: `COLL`, `COL2`, `COL3` or `COL4`                                  |
| 4      | 4    | uint32 | The length of what follows this field, so the model is this plus 8 bytes |
| 8      | 22   | bytes  | The name of the model it belongs to, ended by a zero byte                |
| 30     | 2    | uint16 | A model number                                                           |

and goes on with the bounds. For `COL2`, `COL3` and `COL4`:

| Offset | Size | Type      | Field                     |
| ------ | ---- | --------- | ------------------------- |
| 32     | 12   | 3 float32 | The least corner of a box |
| 44     | 12   | 3 float32 | Its greatest corner       |
| 56     | 12   | 3 float32 | The center of the sphere  |
| 68     | 4    | float32   | The radius of the sphere  |

For `COLL`, the form of the earlier games, the same four values come in another order: the radius at 32, the center at 36, the least corner at 48 and the greatest at 60.

The rest of a collision model, its spheres, boxes and triangles, is of no use to a preview. A reader takes the 72 bytes and steps to the next model by the length.

The game gives a collision model to the model with the number at offset 30 when that model has the name at offset 8, and otherwise to a model of that name, whatever the case of either. No two objects the stock lists declare share a name, but a player's own files may, and the number is what tells such two apart. A model that is given several keeps the last. So the collision of an object is the last in the order the game reads them that has its name and does not carry the number of another object of that name.

The collision files are entries of the archives like any other. Another reader counts 251 of them in an install, with 10,161 collision models: 9,270 `COL3`, 885 `COL2` and 6 `COLL`. The game reads the bounds of all of them when it starts, so the sphere of an object is known before the object is. None of the game's own collision files was on disk. The layout above was run against the collision chunks of model files, 98 of vehicles and 1,300 of custom objects, all `COL3` and each as long as its length field says, and against 292 loose collision files that two gamemodes and one tool keep beside their models: one collision model a file, 291 `COL3` and 1 `COL2`. Their bounds read as bounds should, with the center of the sphere inside the box in 289. In 58 of them the length field says 4 bytes more than the file holds, so a reader does not go past the end of a file on the word of that field.

### How the bounds are found

Nothing says which collision file an object is in. A name such as `LAe_4.col` names a part of the map, and a definition does not name the file. The game does not need to know, since it reads them all. A reader that wants one object has to do as much once, and there are three ways to:

| Way                                                                 | Time, for 39 MB in 251 files with 10,161 collision models |
| ------------------------------------------------------------------- | --------------------------------------------------------- |
| Read each collision file whole, one after the other                 | 0.08 to 0.19 s                                            |
| Read 64 KB at a time, and step from one collision model to the next | About 0.18 s                                              |
| Read the 72 bytes of each collision model alone                     | 2.7 to 6.5 s                                              |

Measured in Chromium on files made to the counts above, whose lengths follow those of the loose collision files on disk. The shortest reading is the slowest, since each has a price of its own.

So the first way it is. Of each collision model the first 72 bytes are kept and the rest is let go of. All of them together are 0.73 MB, and are themselves a collision file, so they are kept with the rest and no collision file is read again.

The archives are gone through from the last to the first, and an earlier one is read only when the later ones have nothing for the object. An object of SA-MP is then found in `SAMPCOL.img`, a tenth of a megabyte, without the game's own. The game keeps one collision file of a name, that of the first archive that has it, so one that an earlier archive has as well is passed over.

An object can have no collision model at all. That is no fault of the files, unless an archive that may hold it is missing.

### How this is known

| Rule                                                       | Known from | Where                                                                                                                                               |
| ---------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| The client reads the radius and the center                 | source     | `samp-r5` `closure_model_preview_utilities.cpp`; `samp-r3` `game/util/GameUtils.cpp` (`GetModelColRadius`)                                          |
| Radius 0 with no collision data                            | source     | The same                                                                                                                                            |
| Weapons and clumps share a collision model                 | source     | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadWeaponObject`, `LoadClumpObject`), `Core/Init_overlay.cpp` (`CTempColModels::Initialise`)               |
| A collision file does not replace a shared one             | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`): only a model that owns its collision model is given one                                        |
| The header and the two orders of the bounds                | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`, `LoadBoundingBox`, `LoadCollisionModelVer2`), `Collision/ColModel.h`                            |
| By number if the name agrees, else by name                 | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`)                                                                                                 |
| The last of several counts, and one file of a name is kept | source     | The same, which writes over what the model has; `gta-m` `Collision/ColStore.cpp`, `Core/FileLoader_overlay.cpp` (`CStreaming::LoadCdDirectory`)     |
| No two objects share a name                                | file       | The definition files `stock` `gta.dat` names. One file beside them that no list names, `leveldes.ide`, repeats the names of seven objects of others |
| The bounds of all are read at the start                    | source     | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadLevel`: `CColStore::LoadAllBoundingBoxes`)                                                              |
| The counts over a whole install                            | file       | `sa-engine` `docs/re/formats.md`, another reader's                                                                                                  |
| The chunks measured                                        | file       | The model files on disk                                                                                                                             |
| The loose collision files measured                         | file       | 292 `.col` files that differ in content, in two of the gamemodes and in the repository `stock` is part of: see [Sources](#sources)                  |

## What the client builds

The client does not draw a model file. It asks the game for the thing the game would put in the world, and the game builds that from the file by rules of its own, different for each kind.

### Which kind

The client reads the model number as a signed 16-bit value and tests it in this order:

1. A number from 0 to 30000 that the definition files declare as a skin is drawn as a skin.
2. Otherwise 400 to 611 is a vehicle.
3. Otherwise 321 to 373, and 615 or more, is an object. With no definition for it, the placeholder is drawn.
4. Otherwise a negative number is a custom object. If the client does not have it, the placeholder is drawn.
5. Anything else is never drawn.

This is the table of [Model previews](rendering/previews.md#which-models), with what the first row means: a skin is whatever a `peds` section declares, so the same number can be a skin on a client and nothing in a stock game.

### An object

An object's model file is read as a clump, and the game then takes the clump apart.

- It visits the atomics in the reverse of the file's order. For each it reads the name of the atomic's frame.
- A name that ends in `_dam` marks the damaged version, which is kept apart. The game expects the object's definition to have the flag `0x1000` then. Without the flag it writes through a null pointer, so such a file does not load.
- Any other atomic becomes the object's atomic, replacing the one taken before. So when a file has several, the object is the first in the file whose frame's name does not end in `_dam`.
- A name that ends in `_l0` or `_L0` is read without those three characters. Nothing follows from it for a preview.
- The atomic is taken off its frame and given a new, empty one. Whatever rotation and position the file gave its frame is gone: an object's vertices are used as they stand in the geometry.

A preview shows the whole version. The damaged one is made only when the game is told to break an object.

A weapon, a `hier` clump and an `anim` clump are not taken apart. The preview draws a copy of the whole clump: every atomic that has the flag `0x04`, each placed by its frame and the frames above it. Here the root keeps the matrix its file gave it, and the client's move and turns go in front of it: see [Where an object stands](#where-an-object-stands). Three things the game sets when it takes such a model in:

- In a weapon, the atomic on the frame named `gunflash` is hidden.
- A weapon's atomics are drawn only while the model is nearer to the camera than its draw distance in the definition file, which is 50 for 35 of the 50 stock weapons and 30 for 9. In a preview a distance of 50 is a zoom of about 75.
- An `anim` clump is given its animation, at its start. The preview does not advance it.

Of the stock weapons and objects measured, 14 files have two or three atomics. All 14 are weapons, and the first atomic of each is its `gunflash`.

### A vehicle

A vehicle is the most work. Its model file is one clump of 2 to 26 atomics on up to 66 frames, in which every part comes in several versions, and the game picks among them by name.

As for a skin, the game keeps the vehicle's place in the clump's root, frame 0, and the matrix the file gives that frame is written over. It is the identity in all 98 stock vehicle files measured.

#### Parts and their names

The game looks for frames with the names of a list fixed for each kind of vehicle. For a car, the frames `chassis`, `wheel_rf_dummy`, `wheel_rm_dummy`, `wheel_rb_dummy`, `wheel_lf_dummy`, `wheel_lm_dummy`, `wheel_lb_dummy`, `door_rf_dummy`, `door_rr_dummy`, `door_lf_dummy`, `door_lr_dummy`, `bump_front_dummy`, `bump_rear_dummy`, `wing_rf_dummy`, `wing_lf_dummy`, `bonnet_dummy`, `boot_dummy`, `windscreen_dummy`, `exhaust_ok` and `misc_a` to `misc_e` are parts. The atomics hang on these frames or on frames below them.

What is drawn follows from the name of each atomic's frame:

| The frame's name     | The atomic is                                                                     |
| -------------------- | --------------------------------------------------------------------------------- |
| Contains `_dam`      | The damaged version of a part. Hidden: the game clears its flags                  |
| Contains `_ok`       | The whole version of a part. Drawn                                                |
| Contains `_vlo`      | The low detail body. Drawn only far from the camera, where everything else is not |
| `extra1` to `extra6` | An extra. Taken out of the model; up to two are put back at random                |
| Anything else        | Drawn. This is the chassis itself, `chassis`, and whatever else the model has     |

The test for `_dam` comes first, so a frame named `door_lf_dam` is hidden whatever else its name holds.

Where an atomic hangs changes as well. For every part that can be damaged, which in a car are the four doors, the two bumpers, the two wings, the bonnet, the boot, the windscreen and `exhaust_ok`, and for the wheel frame `wheel_rf_dummy`, the game deletes all the frames below the part's frame and hangs their atomics on the part's frame itself. The matrices of the deleted frames are lost. So `bonnet_ok` is not placed by its own frame: it is placed by `bonnet_dummy` and the frames above that, and nothing else. In 54 of the 78 stock vehicle files measured that have the frames of a car, at least one drawn part loses a matrix that is not the identity this way: 128 parts, 26 of them shifted by more than a hundredth of a unit, and a body part by 0.047 at most. An atomic on any other frame, `chassis` and the `misc` frames among them, keeps its frame and is placed by it.

Three groups of frames are not parts at all:

- Places: `ped_frontseat`, `ped_backseat`, `headlights`, `taillights`, `headlights2`, `taillights2`, `exhaust`, `engine`, `petrolcap`, `hookup`, `ped_arm` and `miscpos_a` to `miscpos_d`. The game keeps their positions and deletes the frames.
- Places for tuning parts, with names that start with `ug_`. They stay as empty frames.
- The six extras.

The other kinds of vehicle have lists of their own, with the same rules. A bike's wheels are `wheel_front` and `wheel_rear`, each with its own atomic. A helicopter's rotors are on `moving_rotor` and `moving_rotor2`, a boat's hull is `boat_hi`.

#### Far and near

`d` is the distance from the camera to the vehicle's origin, which in a preview is the placement distance of [Where the model is put](#where-the-model-is-put), and `g` and `l` are two multipliers the game takes from its own camera, both 1 on a screen of the usual shape.

| Distance                           | What is drawn                                                              |
| ---------------------------------- | -------------------------------------------------------------------------- |
| Below `99 * g`                     | The parts. The low detail body is not drawn                                |
| From `99 * g`                      | The low detail body, and the wheels, which are drawn at any distance       |
| Above `20 * l`, and below `99 * g` | The parts, without some of those that face away from the camera: see below |
| Below `63.6 * g`                   | Reflections are on. Beyond it the parts are drawn plain                    |

The thresholds are `sqrt(2) * 70`, 20 and `sqrt(2) * 45` units. For a plane or a train the first is `sqrt(2) * 150`, 212 units. A helicopter has the thresholds of a car, and only its main rotor is drawn out to 212 units. A car at zoom 1 stands 4 to 22 units away, so the third row applies to large vehicles and to any vehicle at a higher zoom.

The third row is a saving of the game's. `v` is the vector from the camera to the origin of the frame an atomic hangs on, and `right`, `front` and `top` are the vehicle's `x`, `y` and `z` axes as its rotation leaves them. Each atomic has a number `n` by the part its frame belongs to:

| Part                                   | `n`                                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `door_rf_dummy`, `door_rr_dummy`       | `v . right + 0.25 * (v . top)`                                                                |
| `door_lf_dummy`, `door_lr_dummy`       | `-(v . right) + 0.25 * (v . top)`                                                             |
| `bump_front_dummy`, `windscreen_dummy` | `v . front`                                                                                   |
| `bump_rear_dummy`, `exhaust_ok`        | `-(v . front)`                                                                                |
| `boot_dummy`                           | `-(v . front)`, plus `2.5 * (v . top)` when the handling line has the model flag `0x80000000` |
| Anything else                          | 0                                                                                             |

- A door gets a second number, `v . front` for a front door and `-(v . front)` for a rear one. When both numbers are above 0, or both below, the second is added to the first.
- On a vehicle whose handling line has the model flag `0x1`, a van, the first term of the two rear doors is `-(v . front)`.
- An atomic is left out when `n` is above 0 and either it is a door or `n * n` is above `0.1 * d * d`.
- The game also asks that the camera be less than 0.2 radians above the vehicle's origin. In a preview both are at a height of 50, so that always holds.
- Wheels and extras are never left out, and neither is anything on a frame the table does not have.

What is left out is mostly hidden anyway, and it can be missed through the windows.

A skin has one such limit: it is not drawn at all from `84.9 * l` units on, which is a zoom of 37.7.

#### Wheels

A car has one wheel, the atomic on the frame `wheel_rf_dummy` or on the first frame below it that has one, which the stock files name `wheel`. The game copies that atomic onto each of the other five wheel frames the model has. A vehicle whose handling line has the model flag `0x20000000`, for double rear wheels, gets a second copy on each wheel frame but the two front ones, at -0.2875 along the frame's `x`. Three of the 144 stock cars have it.

Each wheel is drawn where the file has its frame, turned as the file turns it. The game has a place of its own for it, by the suspension, the wheel sizes and the handling line, and puts the wheel there each time it draws the vehicle, but a preview shows nothing of that: see [What the game moves before it draws](#what-the-game-moves-before-it-draws). Three things follow:

- A wheel on the left side shows the face that is on the inside of a wheel on the right. One atomic serves both sides, and it is the game's own place that turns a left one half round. Of the 78 stock vehicle files measured that have these frames, 77 turn none of them, and the last, the Hydra's, turns all four alike.
- A wheel is as large and as wide as the file makes it. The two wheel sizes of the definition line count for [the collision sphere](#the-collision-sphere-of-a-vehicle) alone, and the handling flags that make a wheel narrower or wider count for nothing.
- A wheel is as high as its frame. The game's own place for the front wheels is a median of 0.05 units away from it over the 65 stock cars measured, and 0.23 at most.

Three models have copies of the wheel that the game hides as it makes the vehicle: those of the two middle frames of model 432, the Rhino, that of the front left frame of model 519, the Shamal, whose nose has one wheel, and those of the two rear frames of model 513, the Stuntplane, whose tail wheel is part of its body.

The Rhino has road wheels in the place of its middle ones, and they are the exception: they are drawn where the game puts them. After everything else of the tank that is not held back, the game draws four more wheels a side with the copy of the wheel on the rear frame of that side:

```text
matrix = scale(sx, sz, sz) * turn * move(x, y, z)
z      = zw + upper - (upper - lower + size / 2) * (upper - lower) / (upper - lower + front / 2)
```

- The four are a fifth, two fifths, three fifths and four fifths of the way from the front wheel frame of the side to the rear one. `x`, `y`, `zw` and `size` are taken as far between those of the two: the position of the frame, and the size of the wheel.
- `upper` and `lower` are the limits of the suspension in the [handling line](#the-handling-line), and `front` and `rear` the two wheel sizes of the definition line.
- `turn` is half a turn about `z` on the left side and nothing on the right.
- With a wheel model of -1 in the definition line, `sz` is `rear / front` and `sx` is `sz * front / 0.7`. With any other, both are `rear`. `sx` is then multiplied by 0.65, 0.8, 1.1 or 1.25 for the handling flags `0x1000`, `0x2000`, `0x4000` and `0x8000`, by the first of the four that is set.

The wheels of a bike and of a bicycle are atomics like any other, each on a frame of its own, and a boat has none.

#### The handling line

`data/handling.cfg` has a line for each handling name, and a vehicle's definition line names the one it uses in its fifth value. A line that starts with `;` is a comment, and one that starts with `!`, `$`, `%` or `^` belongs to another table. The values of a line are split at spaces, tabs and commas. The game compares the names with regard to case, and only as far as the name it looks for goes: a line named `BOBCATX` is one for `BOBCAT`. A later line for the same name writes over an earlier one, and what a line stops before keeps the value it had. Counted from the name as the first:

| Value | Holds                              |
| ----- | ---------------------------------- |
| 22    | The suspension force               |
| 25    | The upper limit of the suspension  |
| 26    | Its lower limit                    |
| 32    | The model flags, in hexadecimal    |
| 33    | The handling flags, in hexadecimal |

The file's own comments give each value a letter, and call these five `a`, `d`, `e`, `af` and `ag`. The letters cannot be counted: the comments name a value `E` that no line has.

#### Extras

A vehicle's extras are small parts a copy of the vehicle may or may not have: a roof rack, a spoiler, a sign. The game chooses up to two of them when it makes the vehicle, by the component rules of the definition line and by chance. Two previews of one model can differ in them. An extra that is chosen is hung on a new frame that has the matrix its own frame had in the file. In a car that frame is put below the frame `chassis`, whatever the extra's frame was below in the file, and below the root when the model has no `chassis`. 19 of the 97 stock vehicle files looked at closer have at least one.

#### Colors

A vehicle has four color numbers. The game picks all four when it makes the vehicle: the next entry of the list of pairs the model has in `data/carcols.dat`, one entry further for each vehicle of that model made since the game started. A model with a `car4` line has four colors an entry, and any other has two and 0 for the other two. Two cases fall outside that. A model with no line at all gets four zeros, the black of entry 0: 13 of the 212 stock vehicles have none, the models 417, 520, 523, 528, 532, 564, 569, 590, 594, 606, 607, 610 and 611. And when the entry it comes to is the one the player's own vehicle of that model already has, the game takes the one after it. The count starts at the first entry and moves before it is used, so the first vehicle of a model gets the second of its list, or the only one. The editor shows that one.

`data/carcols.dat` has three kinds of section, each closed by a line that starts with `end`: `col` holds the table of colors, `car` the lists of the models whose entries have two colors, and `car4` the lists of those whose entries have four. The game reads the file with a loader of its own, which is not that of the definition files. It takes up to 1,023 bytes of a line at once, turns the commas and the carriage returns of the line into spaces, and skips a line that is empty or starts with `#`.

- A line of `col` gives the next color of the table: its red, its green and its blue.
- A line of `car` gives the name of a model and then up to 8 pairs of color numbers, and a line of `car4` up to 8 entries of four. The numbers left over when the last entry is not whole are not used.
- A color number is kept in one byte.

The client then sets the first two from the preview's two colors, if neither of them is -1. If either is -1 it sets nothing, and the vehicle keeps what the game picked. So a preview with no colors is not a vehicle in a default color: it is the next of the model's pairs, a different one each time.

The numbers do not index `carcols.dat`. The client replaces the game's table of 128 colors with one of 256 that it carries itself:

- Entries 0 to 126 are the `col` section of the stock `carcols.dat` as the game reads it, value for value. Entry 98 reads `77.93,96` in the file, a slip. The game reads a red of 77 there and nothing more, and a value that a line does not give keeps what the line before left: the green and the blue of entry 97. So the game's own entry 98 is (77, 132, 149), and the client's table has the same.
- Entries 127 to 255 are the client's own and are in no file of the game.
- The client takes a color number as one byte, so -1 aside, a number and the same number plus 256 are one color.

Which parts take which color is written into the model as the color of its materials:

| Material color | Becomes          |
| -------------- | ---------------- |
| (60, 255, 0)   | The first color  |
| (255, 0, 175)  | The second color |
| (0, 255, 255)  | The third color  |
| (255, 0, 255)  | The fourth color |

The red, green and blue of such a material are replaced by those of the table's entry. Its alpha stays. Only the first three bytes are compared, so a material of any alpha with one of these colors is paint. The color then counts only where the geometry has the flag Modulate, which all painted parts measured have.

In the 97 stock vehicle files looked at closer, 1,111 materials in 84 files have the first color and 275 in 42 files the second. 5 files use the third and 3 the fourth.

#### Lights

A material that uses the texture `vehiclelights128` of `vehicle.txd` is a lamp. Its own color says which: (255, 175, 0) the front left, (0, 255, 200) the front right, (185, 255, 0) the rear left, (255, 60, 0) the rear right. The game makes the color of every such material white before it draws. A lamp that is on also gets the texture `vehiclelightson128` and an ambient value of 16. A vehicle made for a preview has its lamps off at any hour. The client has the game make it the way a script does, which leaves it with its engine off, and the step that switches lamps on does nothing for such a vehicle.

#### Dirt

No vehicle of a preview is dirty. A material that uses the texture `vehiclegrunge256` is drawn with it as the `vehicle.txd` of the client has it, and there it is white from edge to edge, where the stock file has the dirt on it. A player's own `models/generic/vehicle.txd` is the stock one, so a reader draws this one texture white whatever the file holds.

The game has a step that was meant to change how dirty a vehicle is. It gives a new vehicle a dirt level from 0 to 14 by chance. As it starts it makes 16 versions of the texture, from white to nearly the whole of it, and before it draws a vehicle it hands the version of its level to the materials on a list its model keeps. Nothing of that shows, for two reasons:

- The game never fills the list. What looks for such materials is not in the PC game.
- The client puts a routine of its own in the place of that step, and it changes no texture.

So the stock texture would show in full on every vehicle, were it not for the client's own. [The pictures](#what-pictures-settled) show clean vehicles.

#### Number plates

Two textures of `vehicle.txd` are placeholders, white from edge to edge, and something else is drawn for each. Of the 97 stock vehicles looked at closer, 69 use `carplate`, for the plate itself, and 67 `carpback`, for what is around it.

- For `carpback` the game puts one of its three designs, `plateback1`, `plateback2` or `plateback3` of `vehicle.txd`, read without wrapping. It goes by where the player is when the model is loaded: `plateback3` in Los Santos, `plateback2` in Las Venturas and its desert, and `plateback1` anywhere else.
- For `carplate` the game would write a text at random. The client draws a texture of its own in the place of that one: 64 by 32, cleared to (190, 182, 168), with the text of the plate on it. A vehicle that was given no text, as that of a preview, has `XYZSR998`. The text is written in the font the player has set for the chat, in (68, 68, 112).

#### What the game moves before it draws

Each time it draws a vehicle the game first puts some of its frames where it wants them, by what the vehicle is doing: the wheels and what holds them, a rotor, a rudder, a gun, a hoist, the fork of a bike, the supports of a trailer. A preview shows none of it. Every frame below the root stands where the file has it.

The reason is the order in which the client has it done. A frame has two matrices: its own, which places it in the frame above it, and the one that says where that leaves it in the world, which a thing is drawn by. The engine works out the second from the first when it is asked for, and only for a vehicle that is marked as moved. To draw a vehicle, the client asks three things of the game:

1. To take down how far the vehicle is from the camera. That asks where the root is in the world, so the engine works out where every frame is, by the matrices of the file, and takes the mark away.
2. To make the vehicle ready to be drawn. This is where the game puts its frames in their places. It writes their own matrices, and marks nothing.
3. To draw it. Nothing is marked, so every frame is where the first step found it.

So the turn a file gives a rotor or a gun stays, a bike stands on its wheels as it was modeled, with no weight on them, and nothing has to be known of how each kind of vehicle is posed. In the stock files measured the largest difference this makes is that of the nozzles of the Hydra, which the game would turn down: 0.74 units.

One thing is marked again. For each road wheel of the Rhino the game moves the frame of the rear wheel and marks that frame, so it is drawn there: see [Wheels](#wheels).

#### Rotors and propellers

A helicopter has its two rotors, and a plane and a boat up to two propellers, in two versions each, on frames of their own: `static_rotor` and `moving_rotor`, `static_rotor2` and `moving_rotor2`, `static_prop` and `moving_prop`, `static_prop2` and `moving_prop2`. Each time it draws the vehicle, the game writes an alpha into every material of both versions, and has the geometry of each tinted by its materials:

| Version                   | Alpha                                                                     |
| ------------------------- | ------------------------------------------------------------------------- |
| The one that stands still | 255 on a helicopter and on a plane, and on a boat while its engine stands |
| The one that turns        | 0 on a helicopter and on a plane, and on a boat while its engine stands   |

So a vehicle made for a preview shows the version that stands still, opaque whatever alpha its file gives its materials, and nothing of the one that turns: an alpha of 0 does not pass [the alpha test](#alpha). Of the 20 such atomics that stand still in the stock files measured, 5 have a material with an alpha below 255, from 230 to 247.

#### The collision sphere of a vehicle

The radius the camera goes by is not the one in the file. When the game makes the first vehicle of a model, it grows the model's collision box and sphere to hold the wheels at their lowest:

```text
zEnd = z0 + lower - front / 2
if zEnd < box.min.z:  box.min.z = zEnd
reach = max(length(box.min), length(box.max))
if radius < reach:    radius = reach
```

`length` is the distance of a corner from the model's origin, not from the sphere's center, so `reach` is larger than the file's radius for almost every vehicle: for 63 of the 64 stock cars measured, whose radius after the change runs from 1.6078 to 10.3847. The change stays for as long as the game runs.

- The RC Bandit, model 441, gets a radius of 2 whatever its file says.
- A quad bike, a helicopter and a trailer follow the rule as it stands. A plane does too, with `z0` taken in the space of the model: the height of the wheel frame carried up through every frame above it.
- A bike and a bicycle go by their front wheel. `z0` is the height of the frame `wheel_front` in the space of the model, and `front` the size of the front wheel.
- A monster truck does not lower its box to `zEnd`. It lowers it to how far its body stands above the middle of a wheel at rest, `(1 - 1 / (4 * force)) * (upper - lower) - z0 - upper`, which lies above the box in a model whose wheel frames are below its origin. So its box stays as it is, and its sphere still grows to the far corners.
- Boats and trains are not set on wheels. They keep the sphere of their files.

The growth is largest for the kinds whose file has the smallest sphere. Of the 14 stock bikes, bicycles and monster trucks measured, the radius grows for all: a bike stands 1.13 to 1.35 times further away than the radius of its file would put it, a bicycle 1.57 to 1.79 times, and model 444, the Monster, 1.20 times.

For model 411, the Infernus, the file has a box from (-1.1953, -2.6602, -0.6155) to (1.1870, 2.8903, 0.6859) and a sphere of radius 2.7614. Its front left wheel frame is at a `z` of -0.35, its handling line has limits of 0.25 and -0.10, and its wheel size is 0.7:

```text
zEnd  = -0.35 + -0.10 - 0.35              = -0.8
min   = (-1.1953, -2.6602, -0.8)          length 3.0241
max   = (1.1870, 2.8903, 0.6859)          length 3.1989
radius = max(2.7614, 3.0241, 3.1989)      = 3.1989
```

#### Trains

The models 537, 538 and 449 are not made like other vehicles: the client has the game make a whole train, which the game puts on its rails. 569 and 570, the carriages, are previewed as 537 and 538. What a preview of them shows was not worked out.

### A skin

A skin's model file is one clump with one atomic, a geometry with a skin, and a tree of frames that are its bones.

The client makes a player, gives it the model, runs the game's animation code once with a step of 100 seconds, and draws it. So a skin does not stand in the pose its file holds. It stands in one instant of its idle animation.

The matrix the file gives the clump's root, frame 0, is not used either. The game keeps the place of a ped in that frame, and writes the ped's own matrix over the file's as soon as it has made the clump. In 13 of the 468 custom skins measured the root is not the identity, and in 12 of those it is a quarter turn: a reader that kept it would lay the figure on its side.

#### Which animation

When the game gives a ped its model it starts one animation on it: the idle animation of the model's animation group, which is the sixth value of the skin's definition line. A group is a list of animation names in `data/animgrp.dat`, and the idle animation is the fourth name of the list.

That file is read line by line like the definition files, with commas as spaces, and a line that starts with `#` is skipped. A group starts with a line of four values: its name, the name of the animation file its animations are in without the extension, a word the game does not use, and the number of names. The names follow, one a line, up to a line that reads `end`. Only the first word of such a line counts, and the game has room for as many names as the first line says. The name of a group is compared with regard to case, and the first group of a name is found. The group `player` is not in the file: the game has it built in, before those of the file.

| Group                                                                                                   | Its idle animation |
| ------------------------------------------------------------------------------------------------------- | ------------------ |
| `man`, `shuffle`, `jogger`, `swat`, `drunkman`, `blindman`, `oldfatman`, and the built in `player`      | `idle_stance`      |
| `woman`, `busywoman`, `sexywoman`, `pro`, `shopping`, `oldwoman`, `fatwoman`, `jogwoman`, `oldfatwoman` | `woman_idlestance` |
| `gang1`, `gang2`                                                                                        | `idle_gang1`       |
| `oldman`                                                                                                | `idlestance_old`   |
| `fatman`                                                                                                | `idlestance_fat`   |
| `skate`                                                                                                 | `skate_idle`       |

All of these are in `anim/ped.ifp` but the last, which is in an animation file of its own inside the archives and was not measured. Of the 299 skins of the client's `peds.ide`, 168 are in the group `man` and 34 in `woman`.

#### Which instant

The animation loops. The step of 100 seconds moves every bone 100 seconds along its own track, around the loop as often as it takes, so a bone ends at:

```text
t = 100 mod length
```

with `length` the time of the last key of that bone's track. A track with one key stays on it. Between the two keys around `t` the rotation is interpolated along the shortest arc and the position in a straight line.

A bone starts on the first key of its track, whatever the time of that key, and the way round from the last key to the first takes that time. So for a track whose first key is not at 0 the instant is `(first + 100) mod length`. No track of the idle animations below is such; 45 of the 7,607 tracks of the animation file are.

| Animation          | Length in seconds | `t`              |
| ------------------ | ----------------- | ---------------- |
| `idle_stance`      | 1.5               | 1.0              |
| `woman_idlestance` | 5.3333            | 4.0              |
| `idle_gang1`       | 1.6667            | 0, the first key |
| `idlestance_fat`   | 1.6667            | 0                |
| `idlestance_old`   | 2.0               | 0                |

The lengths were read from the stock `ped.ifp`, where a key's time is a whole number of sixtieths of a second: 90 for the last key of `idle_stance`. Where `t` is 0 the 100 seconds are a whole number of loops, and rounding in 32-bit floats decides whether the bone ends on the first key or just before the last. The two are the same pose in a loop.

#### The animation file

`anim/ped.ifp` is one block of animations, each a set of tracks, one track for a bone. All integers are little-endian, and a name is 24 bytes, ended by a zero byte.

| Offset | Size | Field                                   |
| ------ | ---- | --------------------------------------- |
| 0      | 4    | The characters `ANP3`, or `ANP2`        |
| 4      | 4    | uint32, the number of bytes that follow |
| 8      | 24   | The block's name, `ped`                 |
| 32     | 4    | int32, the number of animations         |

The animations follow one after the other. Each starts with 36 bytes:

| Offset | Size | Field                                                    |
| ------ | ---- | -------------------------------------------------------- |
| 0      | 24   | The animation's name                                     |
| 24     | 4    | int32, the number of its tracks                          |
| 28     | 4    | int32, the number of bytes of the keys of all its tracks |
| 32     | 4    | int32, flags. Not needed to read the keys                |

and holds its tracks, each 36 bytes followed by its keys:

| Offset | Size | Field                                                                |
| ------ | ---- | -------------------------------------------------------------------- |
| 0      | 24   | The name of the track's bone                                         |
| 24     | 4    | int32, the kind of its keys                                          |
| 28     | 4    | int32, the number of its keys                                        |
| 32     | 4    | int32, the bone's number, the one [the bone list](#bones) has, or -1 |

A key of kind 3 is 10 bytes, and one of kind 4 is 16:

| Offset | Size | Field                                                                           |
| ------ | ---- | ------------------------------------------------------------------------------- |
| 0      | 8    | Four int16: the rotation, a quaternion in the order x, y, z, w, each times 4096 |
| 8      | 2    | int16: the key's time from the start of the animation, in sixtieths of a second |
| 10     | 6    | Kind 4 only. Three int16: the position, each times 1024                         |

- Kinds 1 and 2 hold the same values as float32 without the scaling. The stock file has none, and they were not checked on a file. The game reads no key of any other kind, so a track that says one has none.
- In a file that starts with `ANP2` an animation starts with 28 bytes: it has neither the length of its keys nor its flags. No file on disk is of that form. The game reads an older one as well, which starts with `ANPK`. A reader refuses that one.
- An animation is looked up by its name without regard to case: the group list writes `IDLE_STANCE` and the file `IDLE_stance`.
- A track belongs to the bone with its number. A track whose number is -1 is matched by its name instead, and none of the idle animations has one.
- A rotation is used as it is stored. No sign is changed and nothing is turned around.
- A track with one key holds that key at all times.

The stock `ped.ifp` is 1,433,248 bytes and parses to its last byte: 294 animations, 7,607 tracks and 112,150 keys, 7,352 tracks of kind 3 and 255 of kind 4. The times of a track never decrease, and the first key is at 0 in all but 45 tracks. Each of the five idle animations above has 32 tracks, and only the one of bone 0, the root, has positions.

#### From a pose to vertices

- A bone that the animation has a track for takes its rotation from the track. A bone with no track gets no rotation at all: the game does not fall back on the rotation of the bone's frame.
- The first bone of the list, the root, takes its position from its track, and (0, 0, 0) when its track has none.
- Any other bone takes its position from its track when the track has positions, which in these animations only the root's has. Otherwise its position is not the one of its frame in the model file either. The game works it out from the skin, once, when it gives the ped its model: the place of the bone in the bone above it, in the pose the skin was made in.

  ```text
  parent = 0
  for each bone i from 1 on, in the order of the list:
    position[i] = pos(inverse(skin[i])) * skin[parent]
    if flags[i] has 2:  push(parent)
    if flags[i] has 1:  parent = pop()
    otherwise:          parent = i
  ```

  `pos` is the fourth row of a matrix, and the product is that of a point with a matrix. The flags are those of [the bone list](#bones), and the walk is the one given there, with the number of a bone kept where that one keeps a matrix.

- The game takes the movement along the ground out of animations that are marked for it. The idle animations are not, so nothing is taken out.
- The bones are then walked, and the vertices moved, as [Bones](#bones) describes.

So the matrices of the frames that are a skin's bones play no part in the pose: a frame gives its bone a number and nothing else. That is not a detail. In the 35 stock skin files measured the two positions of every bone agree to a millimeter. In 398 of the 468 custom skins measured they are more than a centimeter apart, and posed with the positions of its frames such a skin comes out torn: `fam4.dff` of one gamemode is 0.56 units wide and 1.82 tall by the rule above, and 3.11 wide and 2.86 tall with the positions of its frames.

A pose needs the animation file, so the editor reads `anim/ped.ifp` for it.

These steps were run on stock skins with the keys of the stock `ped.ifp`. The skin `male01` at 1.0 seconds of `idle_stance` comes out as a standing figure that faces `+y`: 1.89 units tall, from 0.98 below its origin to 0.91 above it, 0.61 wide and 0.43 deep. Between the start of the animation and that instant no vertex moves more than 0.03 units, so the idle pose of the group `man` is close to one fixed stance.

Skin 0 and custom skins follow the same steps once they have a clump, with one difference for skin 0 that is under [What is not known](#what-is-not-known).

### How this is known

| Rule                                                                        | Known from   | Where                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The order of the client's tests                                             | source       | `samp-r3` `game/CTextDraw.cpp` (`CreatePreview`), `game/util/TxdAndPools.cpp` (`IsPedModel`); `samp-r5` `closure_actor_model_valid.cpp`                                                                                                                                                                                                                                                                                 |
| An object's clump is taken apart, and the `_dam` and `_l0` names            | source       | `gta-m` `Core/FileLoader.cpp` (`LoadAtomicFile`, `SetRelatedModelInfoCB`, `GetNameAndDamage`)                                                                                                                                                                                                                                                                                                                           |
| The last atomic visited is the object's                                     | source       | The same, with `ModelInfo/AtomicModelInfo.cpp` (`CAtomicModelInfo::SetAtomic`) and the order of a clump's atomics                                                                                                                                                                                                                                                                                                       |
| The atomic gets a new, empty frame                                          | source       | `gta-m` `Core/FileLoader.cpp` (`SetRelatedModelInfoCB`), `ModelInfo/AtomicModelInfo.cpp` (`CreateInstance`)                                                                                                                                                                                                                                                                                                             |
| The damaged version is made on request only                                 | source       | `gta-m` `ModelInfo/AtomicModelInfo.cpp` (`CDamageAtomicModelInfo::CreateInstance`)                                                                                                                                                                                                                                                                                                                                      |
| The client draws an atomic, or a clump whole                                | source       | `samp-r5` `closure_rw_model_dispatch.cpp`; `samp-r3` `game/util/GameUtils.cpp` (`RenderRwObject`); `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                                                                                                                                                                                                                             |
| The `gunflash` of a weapon, and its draw distance                           | source       | `gta-m` `ModelInfo/WeaponModelInfo.cpp` (`SetClump`), `RwStuff/VisibilityPlugins.cpp` (`RenderWeaponCB`)                                                                                                                                                                                                                                                                                                                |
| An `anim` clump is given its animation                                      | source       | `gta-m` `ModelInfo/ClumpModelInfo.cpp` (`CreateInstance`)                                                                                                                                                                                                                                                                                                                                                               |
| The lists of a vehicle's frames                                             | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`carIds` and the lists after it), `ModelInfo/ClumpModelInfo.h`                                                                                                                                                                                                                                                                                                                |
| `_dam`, `_ok` and `_vlo`                                                    | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`HideDamagedAtomicCB`, `SetAtomicRendererCB` and its four variants)                                                                                                                                                                                                                                                                                                           |
| The frames below a part that can be damaged are deleted                     | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`PreprocessHierarchy`, `CollapseFramesCB`, `MoveObjectsCB`), and the flags of `carIds`                                                                                                                                                                                                                                                                                        |
| How many stock parts lose a matrix that way                                 | file         | The stock vehicle files measured                                                                                                                                                                                                                                                                                                                                                                                        |
| Places are deleted, extras taken out, wheels copied                         | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`PreprocessHierarchy`)                                                                                                                                                                                                                                                                                                                                                        |
| The distances at which parts, the low detail body and reflections are drawn | source       | `gta-m` `RwStuff/VisibilityPlugins.cpp` (`SetRenderWareCamera`, `SetupVehicleVariables`, `RenderVehicleHiDetailCB`, `RenderVehicleReallyLowDetailCB`, `GetDotProductWithCameraVector`, `RenderPedCB`)                                                                                                                                                                                                                   |
| Which parts are left out, and the number of each                            | source       | `gta-m` `RwStuff/VisibilityPlugins.cpp` (`RenderVehicleHiDetailCB`, `RenderVehicleHiDetailAlphaCB`, `GetDotProductWithCameraVector`), `ModelInfo/VehicleModelInfo.cpp` (`SetVehicleComponentFlags`)                                                                                                                                                                                                                     |
| Wheels are drawn at any distance                                            | source       | `gta-m` `RwStuff/VisibilityPlugins.cpp` (`RenderWheelAtomicCB`)                                                                                                                                                                                                                                                                                                                                                         |
| A helicopter's thresholds, and its rotor's                                  | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`SetAtomicRenderCallbacks`, `SetAtomicRendererCB_RealHeli`), `RwStuff/VisibilityPlugins.cpp` (`RenderHeliRotorAlphaCB`)                                                                                                                                                                                                                                                       |
| The same distances in units                                                 | derived      | The game compares squares: `2 * (70 * g)^2`, `(20 * l)^2`, `2 * (45 * g)^2`, `2 * (60 * l)^2`                                                                                                                                                                                                                                                                                                                           |
| A frame is drawn where the file has it, whatever the game makes of it       | source, game | `samp-r5` `closure_preview_entity_render.cpp` and `samp-r3` `game/CEntity.cpp` (`DestroyRwObject`) for the order of the three calls; `gta-m` `RwStuff/VisibilityPlugins.cpp` (`SetupVehicleVariables`, `GetDistanceSquaredFromCamera`), `Maths/Matrix.cpp` (`UpdateRW`), and `src/baframe.c` (`RwFrameGetLTM`, `RwFrameUpdateObjects`) and `src/basync.c` of RenderWare. Seen in [the pictures](#what-pictures-settled) |
| What the game would do with the wheels                                      | source, file | `gta-m` `Vehicles/Automobile.cpp` (`UpdateWheelMatrix`); the frames of the stock vehicle files with the lines of `vehicles/handling.cfg`                                                                                                                                                                                                                                                                                |
| The copies of the wheel that are hidden, and the Rhino's road wheels        | source       | `gta-m` `Vehicles/Automobile.cpp` (`CAutomobile::CAutomobile`, `SetupSuspensionLines`, `UpdateWheelMatrix`, `Render`), `Planes.cpp` (`CPlane::CPlane`)                                                                                                                                                                                                                                                                  |
| What the game draws for the textures of a number plate                      | source, file | `gta-m` `Renderer/CustomCarPlateMgr.cpp` (`Initialise`, `SetupClump`, `GetMapRegionPlateDesign`); `vehicle.txd` for the two placeholders                                                                                                                                                                                                                                                                                |
| The plate the client draws                                                  | source       | `samp-r5` `closure_vehicle_plate_renderer.cpp`; `samp-r4` `docs/re/subsystems/vehicles.md`, "Number plates"                                                                                                                                                                                                                                                                                                             |
| The frames the game puts in place before it draws                           | source       | `gta-m` `PreRender` of `Vehicles/Automobile.cpp`, `MonsterTruck.cpp`, `QuadBike.cpp`, `Trailer.cpp`, `Heli.cpp`, `Planes.cpp`, `boat.cpp`, `Bike.cpp` and `Bmx.cpp`, `Vehicles/Vehicle.cpp` (`SetComponentRotation`, `SetTransmissionRotation`)                                                                                                                                                                         |
| The values of a handling line                                               | source, file | `gta-m` `Core/Init_overlay.cpp`, where the line is split and each value taken by its place; `stock` `vehicles/handling.cfg`, whose comments name them                                                                                                                                                                                                                                                                   |
| The flags of a handling line                                                | source       | `gta-m` `Vehicles/handlingMgr.h`                                                                                                                                                                                                                                                                                                                                                                                        |
| How many stock cars have each flag                                          | file         | `stock` `vehicles/handling.cfg`, `vehicles/vehicles.ide`                                                                                                                                                                                                                                                                                                                                                                |
| Extras are chosen when the vehicle is made, and where one is hung           | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`CreateInstance`, `ChooseComponent`)                                                                                                                                                                                                                                                                                                                                          |
| Which stock vehicles have no line of colors                                 | file         | `stock` `vehicles/carcols.dat`, `vehicles/vehicles.ide`                                                                                                                                                                                                                                                                                                                                                                 |
| The game picks the next pair of the model's list                            | source       | `gta-m` `Vehicles/Automobile.cpp` (`CAutomobile::CAutomobile`), `ModelInfo/VehicleModelInfo.cpp` (`ChooseVehicleColour`), `Core/FileLoader_overlay.cpp` (`LoadVehicleColours`)                                                                                                                                                                                                                                          |
| How the file of colors is read                                              | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadVehicleColours`), `ModelInfo/VehicleModelInfo.h`                                                                                                                                                                                                                                                                                                                            |
| The client sets colors only when both are given                             | source       | `samp-r5` `closure_vehicle_preview_render.cpp`; `samp-r3` `gui/Snapshot.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                                                                                                                                                                                                                                                  |
| A color number is one byte                                                  | source       | `samp-dashr` `saco/game/vehicle.cpp` (`CVehicle::SetColor`)                                                                                                                                                                                                                                                                                                                                                             |
| The client's table of 256 colors                                            | source       | `samp-dashr` `saco/game/patches.cpp` (`ApplyVehicleColorPatches`); `samp-r3` `game/hooks/GtaPatches.cpp`; `samp-r4` `docs/re/subsystems/gta-patches.md`                                                                                                                                                                                                                                                                 |
| Its first 127 entries against `carcols.dat`                                 | source, file | `samp-dashr` `saco/game/patches.cpp` compared with `stock` `vehicles/carcols.dat`, read as `gta-m` `Core/FileLoader_overlay.cpp` (`LoadVehicleColours`) reads it                                                                                                                                                                                                                                                        |
| Which materials take which color, and lamps                                 | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`SetEditableMaterialsCB`), `ModelInfo/VehicleModelInfo.h`, `Vehicles/Vehicle.cpp` (`SetupRender`)                                                                                                                                                                                                                                                                             |
| The lamps of a preview are off                                              | source       | `gta-m` `Control/carctrl.cpp` (`CreateCarForScript`), `Vehicles/Vehicle.cpp` (`CVehicle::PreRender`, `DoVehicleLights`)                                                                                                                                                                                                                                                                                                 |
| The game never lays the dirt of a level on a vehicle                        | source       | `gta-m` `Pipes/CarFXRenderer.cpp` (`InitialiseDirtTexture`, `RemapDirt`), `ModelInfo/VehicleModelInfo.cpp` (`SetClump`, `FindEditableMaterialList`), where nothing fills the list; `gta-r` `reversiblebugfixes/Bugs.hpp`, which says the same                                                                                                                                                                           |
| The client takes the place of the step                                      | source       | `samp-r4` `docs/re/subsystems/remote-control-vehicles.md`; `samp-r3` `game/hooks/HookInstallers.cpp`, both at the call `0x6D0E7E` of the game                                                                                                                                                                                                                                                                           |
| The dirt texture of the client is white                                     | file, game   | `samp-dashr` `archive/files/vehicle.txd` against `stock` `vehicles/vehicle.txd`, decoded texture by texture; `samp-r4` `docs/re/samp-saa.md`, which finds the two files to differ as well; [the pictures](#what-pictures-settled)                                                                                                                                                                                       |
| The alpha of rotors and propellers                                          | source, file | `gta-m` `Vehicles/Heli.cpp` (`CHeli::Render`), `Planes.cpp` (`CPlane::PreRender`), `boat.cpp` (`CBoat::PreRender`), `Vehicle.cpp` (`SetComponentAtomicAlpha`); the stock vehicle files measured                                                                                                                                                                                                                         |
| The sphere of a vehicle is grown                                            | source       | `gta-m` `Vehicles/Automobile.cpp` (`SetupSuspensionLines`), `Bike.cpp`, `MonsterTruck.cpp`, `Trailer.cpp`, `QuadBike.cpp`; `ModelInfo/VehicleModelInfo.cpp` (`GetWheelPosn`)                                                                                                                                                                                                                                            |
| How far the sphere of a bike and of a monster truck grows                   | file         | `stock` `vehicles/handling.cfg`, `vehicles/vehicles.ide`, and the 14 stock model files of those kinds measured                                                                                                                                                                                                                                                                                                          |
| The worked example, and 63 of 64                                            | file         | `stock` `vehicles/handling.cfg`, `vehicles/vehicles.ide`, and the stock vehicle files measured                                                                                                                                                                                                                                                                                                                          |
| Trains                                                                      | source       | `samp-r5` `closure_vehicle_constructor.cpp`, `closure_vehicle_preview_render.cpp`                                                                                                                                                                                                                                                                                                                                       |
| The game writes the place of a ped or a vehicle over the root's matrix      | source       | `gta-m` `Core/Entity.cpp` (`CEntity::CreateRwObject`), `Maths/Matrix.cpp`                                                                                                                                                                                                                                                                                                                                               |
| The client makes a player and steps its animation by 100                    | source       | `samp-r5` `closure_ped_preview_render.cpp`, `closure_preview_ped_animation.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                                                                                                                                                                                                                                               |
| A ped starts the idle animation of its group                                | source       | `gta-m` `Peds/Ped.cpp` (`CPed::SetModelIndex`), `Core/FileLoader_overlay.cpp` (`LoadPedObject`), `Animation/AnimManagerData.cpp`                                                                                                                                                                                                                                                                                        |
| The groups and their idle animations                                        | file         | `stock` `data/animgrp.dat`; `gta-m` `Animation/AnimManagerData.cpp` for the built in `player`                                                                                                                                                                                                                                                                                                                           |
| How a step moves a bone along its track                                     | source       | `gta-m` `Animation/AnimBlendUpdate.cpp` (`RpAnimBlendClumpUpdateAnimations`, `FrameUpdateCallBackSkinned`), `Animation/AnimBlendNode.cpp` (`Update`, `NextKeyFrame`, `FindKeyFrame`)                                                                                                                                                                                                                                    |
| A bone with no track gets no rotation                                       | source       | `gta-m` `Animation/AnimBlendUpdate.cpp` (`FrameUpdateCallBackSkinned`), `Maths/Quaternion.h` (`Normalise`): a sum of no rotations is made the one that turns nothing                                                                                                                                                                                                                                                    |
| The position of a bone comes from the skin                                  | source       | `gta-m` `Animation/RpAnimBlendClump.cpp` (`RpAnimBlendClumpInitSkinned`), `RwStuff/handy.cpp` (`SkinGetBonePositionsToTable`), `Animation/AnimBlendUpdate.cpp` (its two callbacks for a skin)                                                                                                                                                                                                                           |
| The two positions compared, and `fam4.dff`                                  | file         | The skins on disk, each posed both ways with the keys of `stock` `animations/ped.ifp`                                                                                                                                                                                                                                                                                                                                   |
| `t = 100 mod length`                                                        | derived      | From the row above                                                                                                                                                                                                                                                                                                                                                                                                      |
| The lengths                                                                 | file         | `stock` `animations/ped.ifp`, 1,433,248 bytes, 294 animations                                                                                                                                                                                                                                                                                                                                                           |
| The layout of the animation file                                            | source, file | `gta-m` `Animation/AnimManager.cpp` (`LoadAnimFile`), `Animation/AnimBlendKeyFrame.h`, `Collision/CompressedFloat.h`; `stock` `animations/ped.ifp`, read to its last byte                                                                                                                                                                                                                                               |
| The group list                                                              | source, file | `gta-m` `Core/Init_overlay.cpp` (`CAnimManager::ReadAnimAssociationDefinitions`); `stock` `data/animgrp.dat`                                                                                                                                                                                                                                                                                                            |
| The bones are updated from the pose before the draw                         | source       | `gta-m` `Peds/Ped.cpp` (`PreRenderAfterTest`), `Core/Entity.cpp` (`UpdateRpHAnim`)                                                                                                                                                                                                                                                                                                                                      |
| The steps give a standing figure                                            | file         | `male01` and two more stock skins posed with the keys of `stock` `animations/ped.ifp` by a script that follows this section                                                                                                                                                                                                                                                                                             |

## Where the model is put

### The camera as numbers

The camera of [Model previews](rendering/previews.md#the-camera) stands at (0, 0, 50) and looks along `-y`, with `+z` up. Its frame is the identity moved to (0, 0, 50) and then turned 90 degrees about `x`, which gives it these three axes:

| Axis    | Points to  | In the picture |
| ------- | ---------- | -------------- |
| `right` | (1, 0, 0)  | Left           |
| `up`    | (0, 0, 1)  | Up             |
| `at`    | (0, -1, 0) | Into the scene |

The engine's `right` is the viewer's left. That is not a mirror: the game's world is right handed, and a camera that looks south with the sky above has the east, `+x`, on its left.

A point (X, Y, Z) of the world is `depth = -Y` in front of the camera, and lands in the picture of 256 by 256 at:

```text
column = 128 - 256 * X / depth
row    = 128 - 256 * (Z - 50) / depth
```

with the column counted to the right and the row down. Direct3D 9 puts the center of the pixel (i, j) at exactly (i, j), [half a pixel off](rendering/sampling.md#half-a-pixel) where WebGL has it. What is drawn has a depth from 0.01 to 300; the depth buffer holds `(300 / 299.99) * (1 - 0.01 / depth)`.

### Rotation

The three rotation values are angles in degrees about `x`, `y` and `z`. Each is a turn by the right hand rule, counterclockwise for a viewer the axis points at. As matrices of three rows, in the engine's form where a point is a row and is multiplied from the left:

```text
Rx = ( 1      0       0     )    Ry = ( cos b  0  -sin b )    Rz = (  cos c  sin c  0 )
     ( 0      cos a   sin a )         ( 0      1   0     )         ( -sin c  cos c  0 )
     ( 0     -sin a   cos a )         ( sin b  0   cos b )         (  0      0      1 )
```

The client applies `x`, then `y`, then `z`, each in front of what it already has. A point `p` of the model therefore goes through `z` first:

```text
p' = p * Rz * Ry * Rx + place
```

The model turns about its own origin, and the place is not turned. An angle of 0 is skipped, which changes nothing.

What each angle does to a model that faces the camera, as models with no rotation do:

| Angle        | Turns                                          | In the picture                               |
| ------------ | ---------------------------------------------- | -------------------------------------------- |
| `z` positive | The front toward `-x`                          | The front swings to the right                |
| `x` positive | The front upward, the top away from the camera | The model leans back and shows its underside |
| `x` negative | The front downward, the top toward the camera  | The model shows its roof                     |
| `y` positive | The top toward `+x`                            | The model rolls counterclockwise             |

### Where a skin stands

```text
place = (0, -2.25 * zoom, 50.05)
```

and 50.15 for skin 162. The place is that of the ped's origin, which is near its hips. At zoom 1 the skin is 2.25 units from the camera and the picture is 2.25 units wide and high there, so a unit is 113.8 pixels. The origin is at row `128 - 256 * 0.05 / 2.25`, which is 122.3, a little above the middle. For the skin `male01` in its idle pose, the top of the head is 0.91 above the origin, at row 18.8, and the soles are 0.98 below it, at row 233.8.

### Where a vehicle stands

```text
place = (0, -(1 + 2 * r) * zoom, 50)
```

with `r` the radius of [the collision sphere of a vehicle](#the-collision-sphere-of-a-vehicle), after the game has grown it. For a boat the zoom is not used and the radius is the file's own:

```text
place = (0, -(5.5 + 2.5 * r), 50)
```

The place is that of the vehicle's origin. The center of the sphere plays no part.

For model 411 at zoom 1 with no rotation, `r` is 3.1989 and the vehicle's origin is at (0, -7.3978, 50). Its sides, 1.19 units from the origin, are at the columns `128 - 256 * 1.187 / 7.3978`, which is 86.9, and `128 + 256 * 1.1953 / 7.3978`, which is 169.4. Its roof, 0.6859 above the origin, is at row `128 - 256 * 0.6859 / 7.3978`, which is 104.3. The nose is 2.89 units nearer than the origin and so drawn larger. With the radius the file holds, 2.7614, the distance would be 6.5228 and everything 13% larger: the growth of the sphere is not a detail.

### Where an object stands

```text
place = (-cx, -(0.1 + 2.25 * r) * zoom, 50 - cz)
```

with `r` the radius and (cx, cy, cz) the center of the object's [collision sphere](#collision-bounds). The place is that of the object's origin. With no rotation it puts the center of the sphere on the camera's axis, at a depth of `(0.1 + 2.25 * r) * zoom - cy`: the `y` of the center is not taken out. The rotation turns the object about its origin and not about the center of the sphere, so a sphere that is off the origin swings out of the middle as the object turns.

- For an object whose sphere has the center (0.5, 0.2, 1.0) and the radius 2, at zoom 1: the place is (-0.5, -4.6, 49), and the center of the sphere is at (0, -4.4, 50). At its depth of 4.4 the picture is 4.4 units wide, and the sphere of 4 units across fills 91% of it.
- For a weapon, `r` is 0.25 and the center is the origin: the place is (0, -0.6625 * zoom, 50). At zoom 1 the picture is 0.66 units wide at the weapon, which holds a pistol and cuts a rifle off.
- For a `hier` clump, `r` is 2 and the place is (0, -4.6 * zoom, 50).
- A weapon, a `hier` clump and an `anim` clump are moved and turned by their root frame, which still holds the matrix of the file. The client puts its move and its turns in front of that matrix, so a point of such a clump goes through `(p * Rz * Ry * Rx + place) * M(root)`. The root is the identity in the 23 stock weapons measured, and for those the two forms are one.
- For an object with no collision data the place is (0, -0.1 * zoom, 50), ten times the near plane away.
- The placeholder is placed like any object and then turned 180 degrees about `z`. The rotation of the TextDraw is not used for it.

### Zoom

The zoom multiplies the distance and nothing else. The picture's width at the model is the distance, so the model's size in the picture is in proportion to `1 / zoom`. It does not multiply the two sideways terms of an object's place, and it does nothing for a boat.

### How this is known

| Rule                                                        | Known from | Where                                                                                                                                               |
| ----------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| The camera's frame: moved, then turned 90 degrees about `x` | source     | `samp-r5` `closure_preview_renderer_owner.cpp`; `samp-r3` `gui/Labels.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                |
| The client's turn is always put in front                    | source     | `samp-r5` `game/rwstuff.cpp` (`RwFrameRotate`), `closure_preview_matrix_rotate.cpp`; `samp-r3` `game/util/RwHelpers.cpp`                            |
| The matrix of a turn, and what in front means               | source     | `gta-m` `src/plcore/bamatrix.c` (`RwMatrixRotate`, `RwMatrixRotateOneMinusCosineSine`, `RwMatrixTranslate`)                                         |
| The three axes of the camera                                | derived    | From the two rows above                                                                                                                             |
| Where a point lands in the picture, and the depth           | source     | `gta-m` `driver/d3d9/d3d9device.c` (`_rwD3D9CameraBeginUpdate`): the view is the inverse of the frame with `x` negated                              |
| The half pixel                                              | derived    | As in [Sampling](rendering/sampling.md#half-a-pixel)                                                                                                |
| `p' = p * Rz * Ry * Rx + place`                             | derived    | From the order of the client's calls and the matrix of a turn                                                                                       |
| What each angle does in the picture                         | derived    | From the same. Not seen in game                                                                                                                     |
| The place of a skin and of a vehicle                        | source     | `samp-r5` `closure_ped_preview_render.cpp`, `closure_vehicle_preview_render.cpp`; `samp-r3` `gui/Snapshot.cpp`; `resamp`                            |
| The radius is read after the vehicle is made                | source     | `samp-r5` `closure_vehicle_preview_render.cpp`; `gta-m` `Vehicles/Automobile.cpp` (`SetupSuspensionLines`)                                          |
| The place of an object, and the placeholder's turn          | source     | `samp-r3` `gui/Snapshot.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                              |
| A clump drawn whole keeps its root's matrix behind the move | derived    | The client moves and turns the frame of the thing it made, which for a clump is its root. `gta-m` `ModelInfo/ClumpModelInfo.cpp` (`CreateInstance`) |
| The worked examples                                         | derived    | From the formulas, with the values of [The collision sphere of a vehicle](#the-collision-sphere-of-a-vehicle)                                       |

## How it is drawn

The target, its clear and the camera are in [Model previews](rendering/previews.md#the-target). This section is what happens to a triangle on its way into that picture.

### State

| State        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Depth test   | On. The client sets it                                                                                                                                          |
| Depth write  | On, for every triangle, transparent ones too. The client sets it                                                                                                |
| Shading      | Smooth: a color is worked out at each vertex and interpolated. The client sets it                                                                               |
| Fog          | Off. The client sets it, and for a vehicle it also keeps the game from turning it back on                                                                       |
| Culling      | A vehicle: none, the game sets that for every vehicle. An object and a skin: see below                                                                          |
| Blending     | The source's alpha over what is behind, where it is on at all: see [Alpha](#alpha). Nothing in the preview sets the two factors: they are the game's usual pair |
| Antialiasing | None. The target is a plain texture of 256 by 256                                                                                                               |

For an object the client writes two more states: the alpha test's threshold, 0, and the cull mode, also 0. The engine knows three cull modes, 1 for none, 2 for back faces and 3 for front faces, and hands the number to Direct3D through a table whose entry for 0 is 0, which is no cull mode of Direct3D either. No culling is what a value that names neither winding should give, and it is what one reconstruction of the client wrote in its place. It was not seen.

For a skin nothing sets the cull mode. The game's routine turns culling off only for a thing that is marked as having no back faces to cull, which a ped is not, so a skin is drawn with the mode that was left:

- The client makes its previews right after the game's own step of a frame, before the game draws that frame. What the game drew last is then the 2D pass that ended the frame before, and that pass sets the mode to none.
- After it has drawn a vehicle the game sets the mode to back faces. After an object the client's 0 stays.

So a skin whose preview is the first of its pass is most likely drawn without culling, one made after a vehicle's in the same pass with its back faces culled, and one made after an object's with the mode 0. It was not seen.

Where back faces are culled, a triangle is dropped when its three vertices run clockwise in the picture.

### Light

One light is the client's: an ambient light of (1, 1, 1). The client adds it to the game's world for the time of the draw. It is not the only light. The game's own two lights are in the same world, an ambient one and a directional one, the sun, and the engine lights a model with every light of the world that is switched on for models.

`A` is the sum of the ambient lights, channel by channel. It is not held to 1 at this point, so with the client's light it is 1 plus the game's ambient light. `D` and `l` are the color of a directional light and the direction to it, `n` the normal of a vertex, `c` the color of the material from 0 to 1, `ka` and `kd` its ambient and diffuse values, and `p` the color of the vertex. The color of a vertex is, with each channel held to 1 at the end:

| The geometry                                                     | Color of the vertex                                                           | Alpha                                                  |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------ |
| Has Light, and Modulate with a material that is not opaque white | `c * (ka * A + kd * sum(max(0, n . l) * D))`, plus `c * p` with vertex colors | The material's                                         |
| Has Light, otherwise                                             | `ka * A + kd * sum(max(0, n . l) * D)`, plus `p` with vertex colors           | 1                                                      |
| Has no Light, but vertex colors                                  | `p`, times `c` with Modulate                                                  | The vertex color's, times the material's with Modulate |
| Has no Light and no vertex colors                                | Black                                                                         | 1                                                      |

- A directional light counts only for a geometry that has normals.
- The pixel is the vertex color, interpolated, times the texel of the material's texture, alpha included. A material with no texture, or whose texture was not found, is the vertex color alone.
- The second row is why most previews look flat. With `ka` at 1, `ka * A` is already 1 or more, the vertex is white whatever the sun adds, and the pixel is the texel. All 3,166 materials of the 524 skins measured have a `ka` of 1, and 522 of the skins have no Modulate. 15,076 of the 15,089 materials of the custom objects have a `ka` of 1 too.
- The first row is not flat, and not on an object either. Its vertex is `c * ka * A`, and `A` is 1 plus the game's ambient light. So a material with a color of its own, on a geometry with Modulate, comes out brighter than that color by what the game's ambient light adds, up to white, and it changes with the game's time of day. 2,235 of the 15,089 materials of the custom objects measured are such, in 77 of the 2,187 files.
- Vertex colors add to a value that is already full, so on a lit object they do not show. They show on a geometry without Light: 152 of the 2,187 custom objects measured, all of them with vertex colors.
- Stock vehicles are the exception. Their materials have a `ka` of 0.5 in 4,732 of 6,554 cases, and of 1 in only 156, and their paint is Modulate. A painted panel is the paint color times `0.5 * A`, plus what the sun gives the faces turned to it, and most of the paint is lit by one light more: see [Highlights](#highlights). It changes with the game's time of day.

What the game's two lights hold while a preview is drawn depends on the kind:

- A skin and a vehicle are drawn by the game's own routine for one thing of the world. It first sets the two lights to the time cycle's colors for peds and vehicles, scaled by how lit the place of the thing is, switches the sun on, draws, and puts the ambient light back and the sun off.
- An object is drawn directly. The lights are as the game left them: the ambient light of the world, and the sun switched off, if the last thing the game drew was a ped or a vehicle.

Their numbers are under [How lit a place is](#how-lit-a-place-is).

### How lit a place is

The colors of the game's lights come from `data/timecyc.dat`, which has a line for each of 23 weathers at each of 8 hours: 0, 5, 6, 7, 12, 19, 20 and 22. Between two hours and between two weathers the game mixes the lines. The first six values of a line are two ambient colors, each from 0 to 255: `a1`, that of the world, and `a2`, that of peds and vehicles.

| Drawn                | The game's ambient light | The sun                    |
| -------------------- | ------------------------ | -------------------------- |
| A skin and a vehicle | `a2 / 255 * m`           | `255 / 256 * strength * m` |
| An object            | `a1 / 255`               | Off                        |

`m` is how lit the place is, by the ground the thing stood on last and by the light of the world:

```text
m = 0.05 + 0.95 * (ground + (r + g + b) / 3)        with (r, g, b) = a1 / 255
```

A thing that was just made for a preview has stood on nothing, so `ground` is what the game gives a new one:

| Drawn             | `ground`                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| A skin            | 1                                                                                                          |
| A boat            | 0.5                                                                                                        |
| Any other vehicle | `8 / 15 / 2` by day and `4 / 15 / 2` by night, mixed by the `b` of [Vertex colors](#vertex-colors) between |

- `m` is not held to 1, so a skin gets a little more than all of `a2`.
- The lamps of the game's world add to `m`, or take from it, when one is near the place of the preview, at (0, y, 50) of the map. They are left out here.
- The direction to the sun is (-0.5, -0.5, 0.7071), from the south-west and halfway up, at every hour. The game works it out once as it starts. What moves over the day is the sun one sees.
- The sun is white. The file has a color for it, the seventh to the ninth value of a line, which the game reads and does not use.
- `strength` is the 52nd value of a line, and no line of the PC file has more than 51, nor of the copy the client serves the game in its place. The game then takes what happens to be in the memory where the value would have gone, cuts it to a whole number, and so has a sun of some strength or none. In the one build it was looked up in, that is 0 at every hour and weather. [The pictures](#what-pictures-settled) show no sun either.

At 12:00 in the sunny weather of Los Santos `a1` is (12, 10, 0) and `a2` is (210, 194, 182). For model 411:

```text
m = 0.05 + 0.95 * (0.2667 + 0.0288)       = 0.3307
A = 1 + (210, 194, 182) / 255 * 0.3307    = (1.272, 1.252, 1.236)
```

At 0:00 `a1` is (0, 20, 20) and `a2` the same as before, which gives an `m` of 0.2263 and an `A` of (1.186, 1.172, 1.162). A vehicle is a little dimmer at night, and no more.

### Vertex colors

An object whose geometry has both vertex colors and night colors is drawn the game's way for buildings, and so is an atomic that asks for it by its chunk `0x0253F2F3`. For a preview that way is the engine's own with the rules of [Light](#light): what differs is which vertex colors the geometry holds.

The game mixes the two sets into the geometry's vertex colors by the clock:

```text
p = day * (1 - b) + night * b
```

`b` is 1 until 6:00, falls to 0 by 7:00, stays 0 until 20:00 and rises to 1 by 21:00. It does this when it makes or draws an object of that model in the world, not when the client draws a preview. A preview draws the geometry as that left it: with the file's own colors, the day's, for a model the game has not shown since it started, and otherwise with the mix of the last time it did. Either way the colors show only on a geometry without Light, 151 of the 936 custom objects with night colors measured.

### Highlights

The atomics of a vehicle are drawn the game's way for vehicles, which adds to the color above. The measure for all it adds is `g = 1.85 * m`, with the `m` of [How lit a place is](#how-lit-a-place-is).

The game's highlight chunk gives a material a `strength` and names a texture. When the strength is not 0 and a dictionary of the vehicle has that texture, the game switches one more light on for the material. The texture itself is never drawn. In the 98 stock vehicle files measured, 3,378 of the 6,554 materials have such a highlight, and 1,038 of the 1,428 that are paint. The strengths go from 0.05 to 0.4.

The light is a directional one, from where the sun is, with an ambient part of 0.75, a diffuse part of 0.25 and a specular part of 0.65, each the same in the three channels. Direct3D adds the ambient part of every light to the ambient light times what the material gives back of it, so the light does more than draw a highlight:

```text
color     = c * (ka * A * (1 + 0.75) + kd * (sun + 0.25 * max(0, n . l)))
highlight = 0.65 * min(1, 2 * g * strength) * max(0, n . h) ^ (100 * strength)      where n . l > 0
```

- That is for a geometry with Light. One without it has no highlight.
- `sun` is what the sun gives in [Light](#light), and `l` the direction to the sun. `h` is halfway between `l` and the direction to the viewer. The game has the viewer taken to be infinitely far away, so in a preview `h` is (-0.5, 0.5, 0.7071) everywhere.
- The highlight is added to the pixel after the texture, in all three channels, and does not take the color of the paint.
- On a geometry with vertex colors that its materials tint, the engine has the vertex color stand for the ambient color of the material. The 0.75 then multiplies the vertex color and not `ka * A`.
- So a painted panel with a highlight is `c * 0.5 * A * 1.75`. For the red of color 3, 132, on model 411 at midday that is 147, brighter than the paint itself. Without the light it would be 84.
- The light is left on at any distance when the game's effects are set to high or more, which is how the game comes. On a lower setting it is left out where the reflections are left out.

### Reflections

A material whose effect chunk names a picture to reflect has it laid over it. The game's reflection chunk says how: a scale and a slide for each of the two axes of the picture, and a shininess. All five are kept in a byte each, the first four with a sign and in steps of an eighth, so what lies between is cut off. A material with an effect but no such chunk counts as having 1 for all five. One with a shininess of 0 reflects nothing.

The name of the picture says which of two ways it is laid. The pictures are read bilinearly with no mip levels and repeat, whatever their entries in the dictionary say. 2,058 of the same 6,554 materials name `xvehicleenv128` and 298 name `vehicleenvmap128`.

A name that does not start with `x` is added:

```text
pixel = pixel + texel * min(255, trunc(254 * g * shininess)) / 255
u     = (N.x * scaleU) / N.z + slide(x, slideU)
v     = (N.y * scaleV) / N.z + slide(y, slideV)          slide(p, s) = trunc(p / (50 * s)) - p / (50 * s)
```

- `N` is the normal as the camera sees it: `N.x` to the right of the picture, `N.y` up and `N.z` away from the viewer. The division is done at each pixel, by Direct3D.
- `x` and `y` are the place of the vehicle on the map. In a preview `x` is 0, and `y` is how far away it stands. An axis whose slide is 0 does not slide.

A name that starts with `x` is blended, on a geometry with a second set of texture coordinates, which it is read by:

```text
pixel = pixel * (1 - w) + texel * w          w = trunc(24 * g) / 255
u     = u2 + across
v     = v2 + lean
```

- The shininess does not count, but for a 0.
- `across` goes by how far the vehicle has come since it was drawn last, which for one that was just made is all the way from (0, 0) of the map. The map is cut into stretches of `50 * slide` along each axis, over which the picture runs forth and back in turn: `fold(p)` is the share of the stretch that lies behind `p` in a stretch it runs back over, and what is left of it in one it runs forth over. `across` is `|fold(x) + fold(y) - fold(0) - fold(0)|`, less than 0 for a vehicle that faces the way it went, and above 0 for one that faces back to where it came from.
- `lean` is the sum of the `x` and the `y` of the vehicle's top, held from 0 to 0.1, and 1 less that for a vehicle that is upside down.
- The game works both out once a frame for each material of a geometry. The first atomic drawn with a geometry has `across`, and any other with the same geometry, such as a copy of the wheel, has 0.

Reflections are left out on every part but the wheels from 63.6 units on.

### Textures

The engine reads a texture with the filter and the addressing the texture itself carries, which are those of its entry in the dictionary, [offset 4 of the texture header](assets.md#the-texture-header). The game changes the filter of every texture as it loads a dictionary:

| Filter in the file            | Used                         |
| ----------------------------- | ---------------------------- |
| 1, nearest                    | 2, linear                    |
| 2, linear                     | 2                            |
| 3, nearest, nearest mip level | 4, linear, nearest mip level |
| 4, 5 and 6                    | As they are                  |

Mode 5 reads the nearest texel and blends two mip levels, and mode 6 blends both ways. A mode with mip levels uses the levels the dictionary holds. Addressing is 1 for wrap, 2 for mirror, 3 for clamp and 4 for a border color, along `u` and `v` apart.

- All 19 textures of `vehicle.txd` and all 11 of the player's body parts are stored as nearest, with one level: they are read bilinearly, with no mip levels.
- Of the 12,327 textures of the custom dictionaries measured, 4,877 are stored as mode 6, 3,700 as mode 1, 3,430 as mode 2, 276 as mode 3 and 43 as mode 5, and 4,138 hold more than one level.
- With the game's effects set to high, a texture that allows it is read with the most anisotropy the graphics card has. That setting is the player's.

A model in a preview is small, so its textures are shrunk a great deal. One read without mip levels skips texels and sparkles, and that is how the game shows it.

### Alpha

A mesh is blended over what is behind it when any of three things holds: its material's alpha is below 255, a vertex color has an alpha below 255, or its texture is flagged in its dictionary as having alpha. The second is asked of the mesh and not of the geometry: of every vertex from the lowest index the mesh uses to the highest, the ones between that it does not use included. Otherwise it is drawn solid, and its alpha is not looked at.

With blending comes the alpha test. A pixel is dropped when its alpha, 0 to 255, is not above a threshold:

| Kind                                              | Threshold                                                    |
| ------------------------------------------------- | ------------------------------------------------------------ |
| Object                                            | 0, which the client sets                                     |
| A car, what is built on one, a bike and a bicycle | 1, which the game sets for the time it draws the vehicle     |
| A helicopter, a plane, a boat and a train         | The one that was left: the game sets none for these          |
| Skin                                              | 1, which the game sets for a player for the time it draws it |

The game puts the threshold back to what it was as soon as it has drawn what a vehicle does not hold back. What the vehicle holds back, its glass, is drawn after that, with the threshold that was left. That one is 2 when the last thing to set it was the game's own drawing of a frame, and 0 once the client has made the preview of an object, which it does not put back.

A pixel that passes is blended by its alpha and writes its depth. Depth is written for a pixel that is nearly clear too, and whatever is drawn afterwards behind it is hidden. So the order of drawing shows:

- The meshes of a geometry are drawn in the order of [the mesh chunk](#the-split-into-meshes).
- The atomics of a clump are drawn in the order of its list: see [Atomics](#atomics). For a weapon or another clump, which the preview draws as a copy, that is the file's order.
- A vehicle is the exception. An atomic with a material whose alpha is below 255 is held back while the others are drawn, and the held ones are drawn afterwards. That is what makes glass work. An atomic on a frame whose name starts with `windscreen` is held back as well, whatever its materials, on every kind of vehicle but a plane, a train and a boat.
- A boat holds back less. Its hull `boat_hi` is never held. Of its other atomics with such a material, only those on `moving_prop`, `moving_prop2` and `windscreen_hi_ok`, and the extras, are, and they go to a list that only the game's own scene draws, so a preview has none of them. The rest are drawn in their turn.

The held atomics of a vehicle are not drawn by how far each of them is. Each has a key, and they are drawn from the greatest key to the least:

```text
key = d * d + n
```

- `d` is the distance of the vehicle's origin and `n` the number of [Far and near](#far-and-near), 0 for the chassis and for every part its table does not have. So a door that faces away comes before the chassis, and one that faces the camera after it.
- The atomics of `windscreen_dummy`, and an extra, have -0.0001 in the place of `n`, which puts them just after the chassis.
- Atomics with the same key are drawn in the order of the clump's list. For a vehicle that is its extras, then the atomics of the file in the file's order, then the copies of the wheel.
- The key is a 32-bit float. From a `d` of some 45 units on, the 0.0001 is less than the float can hold beside `d * d`, and the windscreen has the key of the chassis.

### How this is known

| Rule                                                            | Known from   | Where                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The four states the client sets, and the two more for an object | source       | `samp-r5` `closure_ped_preview_render.cpp`, `closure_vehicle_preview_render.cpp`; `samp-r3` `gui/Snapshot.cpp`; `gta-r` `rwplcore.h` (`RwRenderState`)                                                                                                                                                |
| A vehicle is drawn without culling                              | source       | `gta-m` `Vehicles/Vehicle.cpp` (`CVehicle::SetupRender`)                                                                                                                                                                                                                                              |
| The cull mode 0 and the engine's table                          | source       | `samp-r3` `gui/Snapshot.cpp`; `gta-m` `driver/d3d9/d3d9rendst.c` (`rwD3D9RenderStateCullMode`); `resamp` for the reading                                                                                                                                                                              |
| Nothing sets the cull mode for a skin                           | source       | `gta-m` `Core/Renderer.cpp` (`CRenderer::RenderOneNonRoad`)                                                                                                                                                                                                                                           |
| When the client makes its previews                              | source       | `samp-r4` `docs/re/subsystems/ui-rendering.md` section 14.3a: in its hook after the game's `CGame::Process`                                                                                                                                                                                           |
| The cull mode the game leaves                                   | source       | `gta-m` `Core/Main.cpp` (`Render2dStuff`), `RwStuff/handy.cpp` (`DefinedState2d`), `Vehicles/Vehicle.cpp` (`ResetAfterRender`)                                                                                                                                                                        |
| Which mode a skin is then drawn with                            | derived      | From the three rows above. Not seen in game                                                                                                                                                                                                                                                           |
| Which winding is a back face                                    | derived      | The engine's back face mode is Direct3D's cull of clockwise triangles. `gta-m` `driver/d3d9/d3d9rendst.c`                                                                                                                                                                                             |
| The client's light, added to the world for the draw             | source       | `samp-r5` `closure_preview_renderer_owner.cpp`, `closure_ped_preview_render.cpp`; `resamp`                                                                                                                                                                                                            |
| Every light of the world that is on lights a model              | source       | `gta-m` `driver/d3d9/nodeD3D9AtomicAllInOne.c` (`_rwD3D9AtomicDefaultLightingCallback`)                                                                                                                                                                                                               |
| The color of a vertex                                           | source       | `gta-m` `driver/d3d9/d3d9rendst.c` (`RwD3D9SetSurfaceProperties`), `driver/d3d9/D3D9pipe.c` (`_rxD3D9DefaultRenderCallback`)                                                                                                                                                                          |
| The four rows as formulas                                       | derived      | From the row above and Direct3D's lighting of a vertex                                                                                                                                                                                                                                                |
| The game's two lights for a ped and a vehicle                   | source       | `gta-m` `Core/Renderer.cpp` (`CPed::SetupLighting`, `CVehicle::SetupLighting`, `SetupVehiclePedLights`), `RwStuff/lights.cpp`                                                                                                                                                                         |
| The colors of the time cycle, and its hours                     | source, file | `gta-m` `Core/Init_overlay.cpp` (`CTimeCycle::Initialise`), `Core/TimeCycle.cpp`; `data/timecyc.dat` of the game                                                                                                                                                                                      |
| How lit a place is, and `ground`                                | source       | `gta-m` `Core/Renderer.cpp` (`SetupVehiclePedLights`), `Core/Physical.cpp` (`CPhysical::CPhysical`, `GetLightingFromCol`), `Vehicles/Vehicle.cpp` (`CVehicle::CVehicle`, `CalculateLightingFromCollision`), `Vehicles/boat.cpp` (`CBoat::PreRender`), `Collision/ColTriangle.h` (`CalculateLighting`) |
| The direction and the color of the sun                          | source       | `gta-m` `Core/Init_overlay.cpp` (`CTimeCycle::Initialise`), `Core/TimeCycle.h` (`GetDirectionalRed`); `gta-r` `TimeCycle.cpp` has the same direction                                                                                                                                                  |
| The strength of the sun                                         | source, file | `gta-m` `Core/Init_overlay.cpp` (`CTimeCycle::Initialise`), `docs/journal/2026-12-04-1600-sp4-timecycle-dirmult.md`; the lines of `data/timecyc.dat`, and of the client's own in `samp-dashr` `archive/files/timecyc.dat`                                                                             |
| The surface values measured                                     | file         | The model files on disk                                                                                                                                                                                                                                                                               |
| Night colors and the clock                                      | source       | `gta-m` `Pipes/CustomBuildingRenderer.cpp` (`IsCBPCPipelineAttached`, `UpdateDayNightBalanceParam`), `Pipes/MBR/CustomBuildingDNPipeline.cpp` (`nvc`, `UpdateAtomicPrelitColours`, `CustomPipeRenderCB`), `Core/Entity.cpp`                                                                           |
| The blend factors                                               | source       | `gta-m` `RwStuff/handy.cpp` (`DefinedState`): the game's own pair. No preview code sets them                                                                                                                                                                                                          |
| The light of a highlight, and its formula                       | source       | `gta-m` `Pipes/MBR/CustomCarEnvMapPipeline.cpp` (`CustomPipeRenderCB`, `CustomPipeInstanceCB` and what comes before them), `Pipes/MBR/CustomPipelinesCommon.cpp` (`SetSurfacePropertiesWithSpecular`); `gta-r` `CustomCarEnvMapPipeline.cpp`; Direct3D 9's lighting of a vertex                       |
| Reflections, and how each is laid                               | source       | `gta-m` `Pipes/MBR/CustomCarEnvMapPipeline.cpp` (`CustomPipeMaterialSetup`, `CustomPipeRenderCB`) and its header; `gta-r` `CustomCarEnvMapPipeline.cpp`                                                                                                                                               |
| How many stock materials have each                              | file         | The stock vehicle files measured, with `vehicle.txd`                                                                                                                                                                                                                                                  |
| A texture is read by its own filter and addressing              | source       | `gta-m` `driver/d3d9/d3d9rendst.c` (`RwD3D9SetTexture`)                                                                                                                                                                                                                                               |
| The game changes the filter as it loads a dictionary            | source       | `gta-m` `RwStuff/TxdLoad.cpp` (`RwTextureGtaStreamRead`)                                                                                                                                                                                                                                              |
| The filters and levels measured                                 | file         | `stock` `vehicles/vehicle.txd`, `player`; the custom dictionaries                                                                                                                                                                                                                                     |
| When a mesh is blended, and the alpha test with it              | source       | `gta-m` `driver/d3d9/D3D9pipe.c` (`_rxD3D9DefaultRenderCallback`), `driver/d3d9/d3d9rendst.c` (`_rwD3D9RenderStateVertexAlphaEnable`, `RwD3D9SetTexture`)                                                                                                                                             |
| Which vertex colors a mesh is asked about                       | source       | `gta-m` `driver/d3d9/nodeD3D9AtomicAllInOne.c`, where the colors are handed over mesh by mesh, and `driver/d3d9/D3D9pipe.c` for the run of vertices of a mesh                                                                                                                                         |
| The thresholds                                                  | source       | `samp-r3` `gui/Snapshot.cpp`; `gta-m` `Vehicles/Automobile.cpp` (`CAutomobile::Render`), `Bike.cpp` (`CBike::Render`), `Peds/Ped.cpp` (`CPed::Render`)                                                                                                                                                |
| The kinds that set none, and what is drawn afterwards           | source       | `gta-m` `Vehicles/Heli.cpp`, `Planes.cpp`, `boat.cpp`, `train.cpp` (`Render` of each), `Core/Renderer.cpp` (`RenderOneNonRoad`)                                                                                                                                                                       |
| The threshold that was left                                     | source       | `gta-m` `RwStuff/handy.cpp` (`DefinedState`, `DefinedState2d`); `samp-r3` `gui/Snapshot.cpp`, which sets 0 and puts nothing back                                                                                                                                                                      |
| A vehicle's glass is held back and sorted                       | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`SetAtomicRenderCallbacks` and the routine of each kind), `RwStuff/VisibilityPlugins.cpp` (`RenderVehicleHiDetailAlphaCB`, `RenderAlphaAtomics`)                                                                                                            |
| A boat's glass goes to a list of its own                        | source       | `gta-m` `RwStuff/VisibilityPlugins.cpp` (`RenderVehicleHiDetailAlphaCB_Boat`, `RenderBoatAlphaAtomics`, `RenderFadingEntities`), `ModelInfo/VehicleModelInfo.cpp` (`boatIds`), `Core/Renderer.cpp` (`RenderOneNonRoad`)                                                                               |
| The key of a held atomic, and the order of equal keys           | source       | `gta-m` `RwStuff/VisibilityPlugins.cpp` (`RenderVehicleHiDetailAlphaCB`, `InsertAtomicIntoSortedList`, `RenderOrderedList`), `Templates/LinkList.h` (`InsertSorted`)                                                                                                                                  |
| The order of a vehicle's list, and where the 0.0001 is lost     | derived      | From the order of a clump's atomics under [Atomics](#atomics), the wheels and extras the game adds, and the 24 bits of a float                                                                                                                                                                        |

## What is not known

Nearly everything above was read in code and in files. This section says first what pictures of the running game have settled, and then lists what one would still settle, in the shape of [Still unknown](rendering/unknowns.md), whose rules for a screenshot that counts apply here too, and then what was left out.

Each preview below is a TextDraw with font 5, a text size of (128, 128), a text color of `0xFFFFFFFF` and a background color of `0x00000000`, unless the row says otherwise.

### What pictures settled

`samp-r4` carries pictures of previews it took by a script, at 12:00 in weather 1: `docs/img/model-previews.jpg`, 960 by 540, and seven of 640 by 360 under `docs/img/gallery`. The client in them is not SA-MP's own but that project's, written anew and running in the original game. It asks the game for the same things in the same order, and the project's notes say that both clients then make the same Direct3D calls for these previews, line by line. The model, its frames and its lights in the pictures are the game's own.

Four of the previews were drawn again by the rules above, laid into the picture where its TextDraw is, and compared: skin 7 turned by (-10, 0, -20), model 411 turned by (-15, 0, -40), the same turned by (-15, 0, 140) at a zoom of 1.5, and the weapon 348 turned by (0, 0, 90) at a zoom of 0.6. Of the skin and the weapon only the outlines were compared, since their textures were not on disk, and those of the weapon by eye.

| Rule                                               | What the pictures show                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The place, the zoom and the sense of each rotation | The outlines fall together, to within a pixel of the preview. The first picture of model 411 is off by 2.2 levels of 255 as a whole. With one of the two turns the other way round, or mirrored, it would be off by 9 or more, and by 4.2 when it is mirrored and turned about `z` the other way, which a car all but hides |
| The distance of a vehicle                          | It is the one that goes by the grown sphere of [The collision sphere of a vehicle](#the-collision-sphere-of-a-vehicle)                                                                                                                                                                                                      |
| The pose of a skin                                 | Of the 1,584 pixels skin 7 covers in the picture, 1,569 are covered by the pose of [Which instant](#which-instant) as well                                                                                                                                                                                                  |
| The frames of a vehicle                            | The wheels of model 411 stand where the file has them, and the left ones show their inner face. The front wheel is off by 7.6 levels that way, and by 35.9 with the wheels where the game would move them                                                                                                                   |
| The glass of a vehicle                             | It is blended over the seats and leaves its own alpha in the preview, so what is behind the TextDraw shows through it a little, on an opaque background color too                                                                                                                                                           |
| How bright a vehicle is                            | The paint of model 411 in color 3 is (124, 19, 28) on average in the picture, and (122, 20, 29) in a preview by [How lit a place is](#how-lit-a-place-is) and [Highlights](#highlights). Without the light of the highlights it would be little more than half as bright                                                    |
| A vehicle is clean                                 | Where the stock dirt texture darkens model 411 by 20 levels of red or more, which is along its sills and under its bumper, the picture has 109 on average. A preview with the client's white texture has 112 there, and one with the stock texture 84                                                                       |
| The sun is off                                     | On the paint of model 411 a sun of full strength would add 6, 12 or 19 levels of red by how a face is turned. The picture has 3 or 4 more than a preview without it on all three, and 3 less on the faces turned away. What that is was not found                                                                           |

How far off a part is means the root of the mean square of the difference in brightness over its pixels. Where the preview has only its background, the two differ by 1.3, which is what the JPEG file loses.

### Where the model stands

| Open point             | What to script                                                                                                     | What the code predicts                                             | What to look at                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------- |
| A boat and the zoom    | Model 473 at zoom 1 and at zoom 3                                                                                  | The same picture twice                                             | Whether the two differ                        |
| Where an object is put | The row of [Still unknown](rendering/unknowns.md#sprites-and-previews) on an object whose sphere is off its origin | As given there                                                     | As given there                                |
| The placeholder        | Model 18631, and a number with no definition such as 12000, with a rotation of (0, 0, 45)                          | The same picture twice, turned 180 degrees about `z` and not by 45 | Whether the two are alike, and what they show |

### What is built

| Open point                                  | What to script                                                                                                                         | What the code predicts                                                                             | What to look at                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| The pose of a skin of another group         | Skin 9, shown twice a minute apart                                                                                                     | 4.0 seconds into `woman_idlestance`, the same both times                                           | The stance against the editor's, and whether it changes     |
| A custom skin whose frames are not its pose | On a server that hands out models, a custom skin whose frames lie where its skin does not put its bones, as 398 of the 468 measured do | A whole standing figure: the bones are placed by the skin, not by the frames                       | Whether the figure is whole                                 |
| The colors of a vehicle with none           | Model 411 with no colors set, hidden and shown five times                                                                              | The pairs of its line in `carcols.dat` one after the other, around and around                      | The two colors each time                                    |
| A color number above 126                    | Model 411 with colors 130 and 255                                                                                                      | Two colors of the client's own table                                                               | Whether the car is painted, and in what                     |
| Extras                                      | Model 535 with colors 1 and 1, hidden and shown five times                                                                             | The extras come and go, and the paint is clean each time                                           | Which parts the car has, and whether it ever has dirt on it |
| The parts the game moves                    | Model 520 with a rotation of (0, 0, 90)                                                                                                | The four nozzles lie along the jet, as the file has them, and do not point down                    | Which way the nozzles point                                 |
| Far-side parts at a high zoom               | Model 411 at zoom 4 with a rotation of (0, 0, 60)                                                                                      | At 29.6 units, the door that faces away is not drawn                                               | Whether the far door shows through the windows              |
| The low detail body                         | Model 411 at zoom 14                                                                                                                   | At 103.6 units the low detail body is drawn in the place of the parts, with the wheels still on it | Whether the car has windows, and whether it has wheels      |

### How the pixels come out

| Open point                       | What to script                                                                                                                                                                          | What the code predicts                                                                                  | What to look at                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| A vehicle and the time of day    | Model 411 with colors 3 and 3, at 12:00 and at 0:00 in weather 1                                                                                                                        | The red of a painted panel is 147 at noon and 137 at night, and no side is shaded                       | The red of the same panel in each                            |
| A skin and the time of day       | Skin 7 at 12:00 and at 0:00                                                                                                                                                             | The same picture twice, as bright as its textures                                                       | Whether the two differ                                       |
| A colored material on an object  | A custom object that has a material with a color of its own and Modulate, at 12:00 and at 0:00                                                                                          | Two different pictures: the color is brighter than the file has it in both, by the game's ambient light | The value of that color in each                              |
| Reflections                      | Model 411 with colors 0 and 0                                                                                                                                                           | The black paint is not black: a reflection lies on it                                                   | Whether the body is plain black                              |
| The cull mode of an object       | An object that is one flat face, with rotations of (0, 0, 0) and (0, 0, 180)                                                                                                            | Drawn both times                                                                                        | Whether one of the two is empty                              |
| The cull mode of a skin          | Skin 7 with a rotation of (0, 0, 180), where hair or clothes are single faces: once alone, and once shown at the same moment as a preview of model 411 that has a lower TextDraw number | Alone, such faces show from behind. After the vehicle they do not                                       | Whether such faces show from behind, each time               |
| The alpha threshold of an object | A fence or a tree with a cut out texture, on a background color of `0xFF0000FF`                                                                                                         | Its edges are soft: every texel above an alpha of 0 is blended in                                       | Whether the edges are hard or soft                           |
| An object without its texture    | A custom object whose dictionary lacks one of its textures                                                                                                                              | That part is white                                                                                      | The color of the part                                        |
| The cull mode 0                  | Any of the above for an object                                                                                                                                                          | The client hands Direct3D a cull mode it does not have                                                  | Whether the client draws at all on the graphics card at hand |

### What was left out

| Left out                            | Why                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The lamps of the game's world       | One near the place of the preview, at (0, y, 50) of the map, changes [how lit that place is](#how-lit-a-place-is). Whether any is was not looked up                                                                                                                                                                                                          |
| Skin 0                              | It has no model file. The game builds it from the body parts and clothes of `models/player.img`, each a file of three clumps. That code was not read                                                                                                                                                                                                         |
| Trains                              | The client makes a train on the game's rails for 537, 538 and 449. What the preview shows of it was not worked out                                                                                                                                                                                                                                           |
| Tuning parts and paint jobs         | A preview has no way to ask for either                                                                                                                                                                                                                                                                                                                       |
| Material effects on an object       | 8 of the 2,187 custom objects measured have an atomic that uses material effects, with an environment map on one to three of its materials. The engine then draws that atomic its own way for effects, a reflection laid over each such material, which was not read. No stock object measured asks for it. [Reflections](#reflections) covers vehicles only |
| The client's own archives           | `SAMP/SAMP.img`, `SAMP/SAMPCOL.img` and `SAMP/samp.ide` were not on disk. The way to them was run on archives made of other files                                                                                                                                                                                                                            |
| The collision files of the archives | None was on disk. Their header was run against the collision chunks of model files and against loose collision files                                                                                                                                                                                                                                         |
| A model archive                     | None was on disk. The layout was run against three small archives of other content, and the way from a folder to a picture against one of 900 MB made from the loose files on disk, with a directory as long as the stock one                                                                                                                                |
| Other animation files               | `anim/ped.ifp` was read, and six more of the game's animation files that are on disk loose. The animation of the group `skate` and those of `anim` clumps are in files inside the archives, which were not                                                                                                                                                   |
| Which pixels a triangle covers      | Direct3D 9's rule for the edges of a triangle, and how a graphics card picks a mip level, differ in detail from WebGL's. A port is exact in what it draws, not in the last pixel of an edge                                                                                                                                                                  |

### How this is known

Every row of the three tables of open points is a rule of a section above and has the mark it has there.

| Rule                             | Known from | Where                                                                                                                                                                        |
| -------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What the pictures show, and when | source     | `samp-r4` `tools/diff/visual-scenario.sh` (`visual_previews`)                                                                                                                |
| Both clients make the same calls | source     | `samp-r4` `docs/phase3/m8a-notes.md`, "Model previews (M8A-PREVIEW)", and `docs/ROADMAP.md`, the row of 2026-11-07 on model 411                                              |
| What was compared                | game       | The pictures against previews drawn from the stock files of `male01`, `infernus` and `desert_eagle` by the rules of this document, scaled and compressed as the pictures are |

## Sources

The files were read from clones and copies made on 24 and 25 December 2026. The game's files were read where they lay and are not in this repository. The scripts that measured them are not part of it either.

The game and RenderWare:

- `gta-m`: [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, the decompilation of the game that [the rendering reference](rendering/sources.md) describes. It holds the game's code under `src/Game` and RenderWare's own under `src/RenderWare`. The paths in the tables are relative to those two folders: `Core`, `ModelInfo`, `Vehicles`, `Peds`, `Animation`, `Collision`, `Pipes`, `Renderer`, `Clothes` and `RwStuff` are the game's, and `src`, `world`, `driver` and `plugin` are RenderWare's.
- `gta-r`: [gta-reversed/gta-reversed](https://github.com/gta-reversed/gta-reversed/tree/7beed6d04dc4a113dcce06e096c1d432882896de) at `7beed6d`, read for the names of RenderWare's constants and for its inline routines in `source/game_sa/RenderWare/rw`: `rwplcore.h`, `rpworld.h`, `rphanim.h`, `rtquat.h`. Its headers are those of RenderWare 3.7.0.2, a later version than the game's.
- `gta-android`: [Almamu/gtasa-android-matching](https://github.com/Almamu/gtasa-android-matching/tree/3522df1564fa94741cebb7b71bcb704e87d20e52) at `3522df1`, the same work as `gta-m` for the Android build. Read for one thing, the two version limits of the game's RenderWare.
- `sa-engine`: [ghosty2004/sa-engine](https://github.com/ghosty2004/sa-engine/tree/da48049642e56ae5506b025003ed3b5b4b1182f4) at `da48049`, the notes of a reader of every file of an install, `docs/re/formats.md`. Used for counts over files that were not on disk here, and always named as another reader's.

The SA-MP client:

- `samp-r3`, `samp-r4`, `samp-r5` and `resamp` are the keys of [the rendering reference](rendering/sources.md), at the commits given there. Paths are relative to `samp-re/src` in `samp-r3`, to the repository in `samp-r4`, to `client/saco` in `samp-r5` and to `source` in `resamp`.
- `samp-dashr`: [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf) at `44395b4`. Besides its code, under `saco`, it carries under `archive/files` the data files the client serves the game from `samp.saa`.
- `libsamp` is a key of the same reference.
- `sa-encyclopedia`: [TsyVM/SAEncyclopedia](https://github.com/TsyVM/SAEncyclopedia/tree/b873c48bdb372e87030ba708ac68fdabe13b9716) at `b873c48`, what a tool found in the files SA-MP installs. Used for counts over files that were not on disk here.
- `preview-studio`: [devbluen/samp-preview-studio](https://github.com/devbluen/samp-preview-studio/tree/f78b94b936e448e6d736a90233200a29dd4b89b4) at `f78b94b`, another tool that reads a player's game folder for previews. Used as a cross-check only.
- `omp-docs`: [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4) at `842c4de`, the documentation under `frontend/docs/scripting`.

The game's files:

- `stock`: the PC files collected by [Sir-Teo/web-gta](https://github.com/Sir-Teo/web-gta/tree/7126fbc3be5bb60af16704810d30bc09d1b9071d) at `7126fbc`, under `public/play/world/files`, as in [The game files the editor reads](assets.md#sources): `gta.dat`, 58 definition files, `vehicles/vehicle.txd`, `vehicles/carcols.dat`, `vehicles/handling.cfg`, `data/animgrp.dat`, `animations/ped.ifp`, the ten body parts of the player's model under `player`, and two archives.

The model files and dictionaries measured:

- 143 stock model files, 97 of them vehicles and the rest skins and weapons, that [Fiki-io/textdraw-samp-mobile](https://github.com/Fiki-io/textdraw-samp-mobile/tree/a61a90a343bef6200db5ca5f92c4aa39a0588a7e) carries at `a61a90a` under `app/src/main/assets/models_3d`.
- 27 more that come with tools: the ten body parts under `player` in `stock`, and the test files of [DepsCian/RWKit](https://github.com/DepsCian/RWKit/tree/778942f882d407a7e79d207b7dc13cb59db1ae12) at `778942f` and of the repository `stock` is part of.
- The custom models and dictionaries of three gamemodes: [DignitySAMP/gta-chronicles](https://github.com/DignitySAMP/gta-chronicles/tree/73ab10c17fd6def214af0377076f4cfd2906ddd1) at `73ab10c`, [DignitySAMP/SP-RP](https://github.com/DignitySAMP/SP-RP/tree/b4dea02d73ad4660c7a02536b2d11be7c2a42ded) at `b4dea02` and [DignitySAMP/Wild-West-Roleplay](https://github.com/DignitySAMP/Wild-West-Roleplay/tree/97717002a9a6e06472a8069936f1726fdcb5129e) at `9771700`: 2,656 model files and 1,152 dictionaries that differ in content.
- 292 loose collision files that differ in content: 280 of Wild-West-Roleplay and 9 of SP-RP, at the commits above, and 3 test files of the repository `stock` is part of.
