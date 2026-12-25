# The models a preview draws

This is the reference for the code that turns a model number into the picture of a model preview: the reader of the game's archives, the reader of its model files, the tables that say which files a number means, and the renderer that draws one model the way the client's preview camera sees it. It gives each format in enough detail to write a parser from, and each step the client and the game take between the number and the picture.

Where the picture goes once it exists is a separate subject, covered in [Model previews](rendering/previews.md): the rectangle, the tint and the moment of rendering are not repeated here. Texture dictionaries, which hold a model's textures, are in [The game files the editor reads](assets.md).

Every statement was read in the source named in the table that ends its section, and every layout was run against real files. The keys in those tables are listed in [Sources](#sources), and the marks are those of the [rendering reference](rendering.md#how-each-rule-is-marked): source, file, game and derived. Almost nothing here was seen in the running game, and the points that only a screenshot can settle are listed in What is not known.

## Contents

- [From a number to a picture](#from-a-number-to-a-picture)
- [The archive](#the-archive)
- [The model file](#the-model-file)
- [Which files a number means](#which-files-a-number-means)
- [Collision bounds](#collision-bounds)
- [Sources](#sources)

## From a number to a picture

A preview holds a model number. The client turns it into a picture in five steps, and each step reads something else.

| Step                                           | Reads                                                                         | Section                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| Decide what the number is                      | The definition files: a skin, a vehicle, an object, or nothing                | [Which files a number means](#which-files-a-number-means) |
| Find the model file and its texture dictionary | The definition files for the two names, the archives for the bytes            | [The archive](#the-archive)                               |
| Read the model                                 | A DFF file                                                                    | [The model file](#the-model-file)                         |
| Build what is drawn                            | The game's own rules for an object, a vehicle and a skin                      | What the client builds                                    |
| Put it in front of the camera and draw it      | The model's collision bounds, the rotation, the zoom, the light and the state | Where the model is put, How it is drawn                   |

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

A model that a server hands its players is not in any archive: the client downloads it as two loose files. See [Custom models](#custom-models).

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

## The model file

A model file, with the extension `.dff`, is a RenderWare stream like a texture dictionary: a tree of chunks, each with the 12-byte header that [The game files the editor reads](assets.md#chunks) describes. The game finds a chunk by its type and skips the chunks of any other type on the way, and it refuses a chunk written by a RenderWare older than 3.4.0.0 or newer than its own 3.6.0.3.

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
| `0x00000020` | Light     | It is lit. Without this bit the engine turns lighting off for it: see Light                                             |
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

- A morph target is one shape of the geometry. Every geometry measured has exactly one. A reader takes the first and skips any other by its size.
- A vertex index is 16 bits, and the engine refuses a geometry of 65,536 vertices or more.
- A geometry written by a RenderWare older than 3.4.0.1 has 12 more bytes after the first 16: three float32 that give its materials their surface values. The game refuses such a file for its version, so a reader need not read them.
- The sphere is not what the preview camera goes by. That is the collision sphere: see Where the model is put.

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

The order of the last three is ambient, specular, diffuse. What each does to a pixel is under Light.

A Texture chunk names a texture and does not hold one:

| Part            | Holds                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Struct, 4 bytes | A uint32: bits 0 to 7 a filter mode, bits 8 to 11 the addressing along `u`, bits 12 to 15 along `v`, bit 16 set when mip levels come with the texture |
| String          | The texture's name, ended by a zero byte and filled with zeros to a multiple of 4 bytes                                                               |
| String          | The name of a mask. The game does not use it                                                                                                          |
| Extension       | Nothing a preview needs                                                                                                                               |

A string may also be of type `0x13`, a string of 16-bit characters. None was measured.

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

The chunk's content is the name itself, as many bytes as the chunk's size, with no zero byte at its end. The game copies it into 24 bytes and writes the zero byte itself, so a name has 23 bytes at most; a longer one would overwrite what follows it in the game's memory. No name measured is longer than 23 bytes. Of the 23,595 frames measured, 508 have no name, and the game reads those as an empty name.

Names are how the game tells the parts of a vehicle apart and how it tells a damaged version from a whole one. It compares them as they are, with regard to case.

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

`local[i]` is the matrix of the frame whose bone number the entry names, or the matrix of that bone in a pose. A vertex `v` then lands at:

```text
sum over its four bones b of:  weight[b] * (v * skin[b] * world[b])
```

with `skin[b]` the matrix of the skin chunk. A normal is turned the same way, without the positions. In the pose the file itself holds, `skin[b] * world[b]` is the identity for every bone and the vertices stay where they are.

In the 524 skins measured the list is on frame 1, the first below the root, or once on frame 2. The stock skins have 32 bones, or 37 or 61 where the model has fingers or a face that move.

#### Night colors

A uint32 that is 0 when nothing follows. Otherwise a color of 4 bytes for each vertex follows it: the vertex colors for the night. The vertex colors of the geometry itself are then those for the day. What the game makes of the two is under Vertex colors.

#### Material effects

In the extension of a material, a uint32 of flags, 2 for an environment map, and then two entries. Each starts with a uint32 that is its kind, and a kind of 0 holds nothing more. An environment map, kind 2, holds:

| Size | Type    | Field                                    |
| ---- | ------- | ---------------------------------------- |
| 4    | float32 | How strong the reflection is             |
| 4    | uint32  | Not 0 to use the alpha of what is behind |
| 4    | uint32  | Not 0 when a Texture chunk follows       |

and then that Texture chunk, which names the picture to reflect. In the stock vehicles measured the first entry is an environment map and the second is empty, and the texture is `xvehicleenv128` or `vehicleenvmap128`.

In the extension of an atomic the same type is one uint32, not 0 when the atomic uses effects.

The game adds two chunks of its own to a material:

| Type         | Size | Holds                                                                                                                           |
| ------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------- |
| `0x0253F2FC` | 24   | Five float32, the scale of the map along `u` and `v`, how fast it slides along each, and its shininess, then 4 bytes that are 0 |
| `0x0253F2F6` | 28   | A float32, the strength of a highlight, and the name of a texture in 24 bytes                                                   |

What a vehicle's materials do with them is under Reflections.

#### The way an atomic is drawn

The chunk `0x0253F2F3` of an atomic is one uint32. The game knows three values: `0x53F20098` and `0x53F2009C` for the two ways it draws buildings, and `0x53F2009A` for the way it draws vehicles. An atomic without the chunk is drawn the engine's own way, unless its geometry has both vertex colors and night colors, which also makes it a building. See Vertex colors.

#### Collision in a model file

The chunk `0x0253F2FA` in the extension of a clump holds a collision model, the same bytes as an entry of a collision file: see [Collision bounds](#collision-bounds). The game reads it for vehicles, whose collision is nowhere else. All 98 stock vehicle files measured have it, as a `COL3`, and in the 97 looked at closer it is named after the model with `_col` added.

The chunk `0x0253F2FF` is SA-MP's. 1,300 of the 2,187 custom objects measured carry it in the extension of their clump: a collision model named `samp`. The game does not know the type and skips it; the client reads it for the models a server hands out. See [Custom models](#custom-models).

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

Every `.dff` on disk was read with a parser written from this section: 7,378 files, of which 2,826 differ in content, 244,837,271 bytes together. All of them parse to the last byte of their clump. 170 are the game's own or come with tools: 98 vehicles, 35 skins and body parts, and 37 weapons and objects. 2,656 are the custom models of three gamemodes: 469 skins and 2,187 objects.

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
| Vehicle files               | 2 to 26 atomics and 6 to 66 frames                                                                 |

Four geometries, all in the animal models of one gamemode, name a material their list does not have. The parser reports them, and the game would read past the list.

Another reader parsed the 15,347 model files of a whole install and found the same picture: no native geometry, no geometry inside an atomic, 2,203 lights and no camera, and the versions 3.6.0.3, 3.5.0.0 in 1,122 chunks and 3.4.0.3 in 6.

### How this is known

| Rule                                                          | Known from   | Where                                                                                                                                                                              |
| ------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The first clump of the file is read                           | source       | `gta-m` `Core/FileLoader.cpp` (`LoadAtomicFile`, `LoadClumpFile`)                                                                                                                  |
| The player's body parts are read whole                        | source, file | `gta-m` `Core/FileLoader.cpp` (`LoadClumpFile`), `Clothes/ClothesBuilder.cpp` (`RequestGeometry`), `Renderer/streaming.cpp` (`RequestPlayerSection`); `stock` `player`             |
| A dictionary of texture animations in front of the clump      | source, file | `gta-m` `Renderer/streaming.cpp` (`ConvertBufferToObject`); `sa-engine` `docs/re/formats.md` for the count                                                                         |
| The clump: its struct and the order of what follows           | source       | `gta-m` `world/baclump.c` (`RpClumpStreamRead`)                                                                                                                                    |
| Versions refused                                              | source       | The same, and every reader below: each compares the version of its struct with the two limits                                                                                      |
| The frame list and the extension of each frame                | source       | `gta-m` `src/babinfrm.c` (`_rwFrameListStreamRead`)                                                                                                                                |
| A matrix is four rows and a point is multiplied from the left | source       | `gta-m` `src/plcore/bamatrix.c` (`RwMatrixMultiply`, `RwMatrixRotate`), `src/baframe.c`                                                                                            |
| The geometry: format, colors, coordinates, triangles, shapes  | source       | `gta-m` `world/bageomet.c` (`RpGeometryStreamRead`, `RpGeometryCreate`); `gta-r` `rpworld.h` for the names of the bits                                                             |
| The order of a triangle's four values                         | source       | `gta-m` `world/bageomet.c` (`RpGeometryStreamRead`): two 32-bit words, the vertices 0 and 1, then vertex 2 and the material                                                        |
| 65,536 vertices are refused                                   | source       | `gta-m` `world/bageomet.c` (`RpGeometryCreate`)                                                                                                                                    |
| A texture coordinate is used as it is                         | derived      | The engine hands the coordinates to Direct3D unchanged, and [a texture's rows are stored from the top](assets.md#dxt-blocks). `gta-m` `driver/d3d9/D3D9pipe.c` (`_rxD3D9Instance`) |
| The material list and its shared entries                      | source       | `gta-m` `world/bamatlst.c` (`_rpMaterialListStreamRead`)                                                                                                                           |
| The material's 28 bytes                                       | source       | `gta-m` `world/bamateri.c` (`RpMaterialStreamRead`); `gta-r` `rpworld.h` (`RpMaterialChunkInfo`), `rwplcore.h` (`RwSurfaceProperties`)                                             |
| The texture's struct, its two strings and its lookup          | source       | `gta-m` `src/babintex.c` (`RwTextureStreamRead`), `src/plcore/rwstring.c`, `src/batextur.c` (`RwTextureRead`)                                                                      |
| A texture found keeps its own filter and addressing           | source       | `gta-m` `src/babintex.c` (`RwTextureStreamRead`)                                                                                                                                   |
| The atomic's 16 bytes, and a geometry inside an atomic        | source       | `gta-m` `world/baclump.c` (`ClumpAtomicStreamRead`)                                                                                                                                |
| Only atomics with `0x04` are drawn                            | source       | `gta-m` `world/baclump.c` (`RpClumpRender`)                                                                                                                                        |
| The order of a clump's atomics, read and copied               | source       | `gta-m` `world/baclump.c` (`RpClumpAddAtomic`, `RpClumpClone`); `gta-r` `rwplcore.h` (`rwLinkListAddLLLink`)                                                                       |
| How an extension is read                                      | source       | `gta-m` `src/plcore/batkbin.c` (`_rwPluginRegistryReadDataChunks`)                                                                                                                 |
| The name of a frame                                           | source       | `gta-m` `RwStuff/NodeNamePlugin.cpp`                                                                                                                                               |
| The meshes                                                    | source       | `gta-m` `world/bamesh.c` (`_rpMeshRead`), `world/bageomet.c` (`RpGeometryUnlock`)                                                                                                  |
| How a strip is read                                           | derived      | From Direct3D's triangle strip, which is what the engine draws a strip mesh as. `gta-m` `driver/d3d9/D3D9pipe.c`                                                                   |
| The skin                                                      | source       | `gta-m` `plugin/skin2/rpskin.c` (`SkinGeometryRead`, `SkinAtomicRead`), `plugin/skin2/bsplit.c`                                                                                    |
| The weights are scaled to add up to 1                         | source       | `gta-m` `ModelInfo/ClumpModelInfo.cpp` (`CClumpModelInfo::SetClump`)                                                                                                               |
| The bones, and how the list is walked                         | source       | `gta-m` `plugin/hanim/rphanim.c` (`HAnimRead`, `RpHAnimHierarchyUpdateMatrices`)                                                                                                   |
| Where a skinned vertex lands                                  | source       | `gta-m` `plugin/skin2/d3d9/x86matbl.c` (`_rpSkinPrepareAtomicMatrix`)                                                                                                              |
| Night colors                                                  | source       | `gta-m` `Pipes/MBR/CustomBuildingDNPipeline.cpp` (`pluginExtraVertColourStreamReadCB`)                                                                                             |
| Material effects                                              | source       | `gta-m` `plugin/matfx/rpmatfx.c` (`MatFXMaterialStreamRead`, `MatFXAtomicStreamRead`)                                                                                              |
| The game's two chunks on a material                           | source       | `gta-m` `Pipes/MBR/CustomCarEnvMapPipeline.cpp` (`pluginEnvMatStreamReadCB`, `pluginSpecMatStreamReadCB`), its header                                                              |
| The chunk that says how an atomic is drawn                    | source       | `gta-m` `RwStuff/PipelinePlugin.cpp`, `Pipes/CustomBuildingRenderer.cpp`, `Pipes/CarFXRenderer.cpp`                                                                                |
| Collision in a vehicle's file                                 | source       | `gta-m` `Collision/CollisionPlugin.cpp` (`ClumpCollisionStreamRead`), `Core/FileLoader.cpp` (`LoadClumpFile`)                                                                      |
| The chunk `0x0253F2FF`                                        | source, file | `samp-r3` `game/FontMenuPad.cpp` (`ReadCustomCollision`); the custom models measured                                                                                               |
| Everything under Measured                                     | file         | The model files on disk: see [Sources](#sources)                                                                                                                                   |
| The counts over a whole install                               | file         | `sa-engine` `docs/re/formats.md`, another reader's                                                                                                                                 |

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

Paths are relative to the game's folder and written with backslashes. The stock `gta.dat` examined has 54 `IDE` lines, and `default.dat` adds `DATA\DEFAULT.IDE`, `DATA\VEHICLES.IDE` and `DATA\PEDS.IDE`.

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

The flags of an object that bear on a picture:

| Bit        | Meaning                                 |
| ---------- | --------------------------------------- |
| `0x4`      | Drawn after the other things of a scene |
| `0x8`      | Drawn additively, and after the others  |
| `0x40`     | Does not write depth                    |
| `0x1000`   | Has a damaged version in its model file |
| `0x200000` | Drawn without culling of back faces     |

A preview draws one object alone and directly, so of these only `0x1000` changes it: see An object.

### What the stock files declare

Measured on the 57 definition files of the stock copy examined. One file that `gta.dat` names, `DATA\TXDCUT.IDE`, is not in that copy.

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

`vehicle.txd` is 1,360,296 bytes in the stock copy and holds 19 textures, all of them stored uncompressed. The materials of the 98 stock vehicles measured name `vehiclegeneric256` 2,346 times, `vehiclegrunge256` 807 times and `vehiclelights128` 560 times, and their reflection chunks name `xvehicleenv128`, `vehicleenvmap128` and `vehiclespecdot64`. The client serves the game its own `vehicle.txd` from `samp.saa`, of the same size and with the same 19 names.

### What SA-MP adds

The client changes the game's lists before the game reads them: it serves its own `gta.dat`, `default.dat`, `default.ide`, `peds.ide` and `vehicles.ide`, among other files, and its `gta.dat` names two more definition files, `SAMP\samp.IDE` and `SAMP\custom.IDE`, after the stock ones.

| What               | Change                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skins              | Its `peds.ide` declares 299 skins where the stock file has 276. The 23 more are 1 to 6, 8, 42, 65, 86, 119, 149, 208, 265 to 273 and 289         |
| Numbers 300 to 319 | The stock `default.ide` declares 20 clumps there. The client's does not                                                                          |
| Vehicles           | Its `vehicles.ide` declares the same 212 vehicles                                                                                                |
| Objects            | `SAMP\samp.IDE` declares the client's own objects. The file was not on disk. Another tool lists 1,435 of them: 11682 to 11753 and 18631 to 19999 |
| Room               | The game's table of objects is enlarged from 14,000 to 20,000 entries, and its table of skins to 319                                             |

The client's `peds.ide` declares no skin for 74 and none above 299. The documentation lists skins up to 311 and says that 300 to 311 came with 0.3.7; where those are declared was not seen. Skin 0 is declared with the model name `null` and the dictionary `generic`: it has no model file of its own, and the game puts it together from body parts and clothes kept in `models/player.img`. That case is not covered here: see What is not known.

### The placeholder

Model 18631 is the first of the client's own objects. The client shows it in the place of an object it cannot show: a number with no definition, a custom object that has not arrived, and four stock objects it never previews. Another tool lists it under the name `NoModelFile`. Its files are in `SAMP/SAMP.img`, which was not on disk, so its shape was not measured.

### Custom models

A server can hand its players models of its own, on a client that downloads them (0.3.DL and open.mp).

| Kind   | Numbers         | Declared by the script with                      |
| ------ | --------------- | ------------------------------------------------ |
| Skin   | 20001 to 30000  | `AddCharModel(baseid, newid, dff, txd)`          |
| Object | -1000 to -30000 | `AddSimpleModel(world, baseid, newid, dff, txd)` |

- Each is a loose `.dff` and a loose `.txd`. The client keeps what it downloads in `Documents\GTA San Andreas User Files\SAMP\cache`, in a folder for each server and under names made from checksums, so a file cannot be found there by its number. The editor asks the user for the two files and the number.
- The base number is the stock model the client falls back to when the download fails.
- A custom model's file may start with one dictionary of texture animations, which the client skips, and must then hold a clump.
- A custom object's collision is in its model file, in the chunk `0x0253F2FF` of the clump's extension. The client takes it only when it is a `COL3` of at most 262,144 bytes. 887 of the 2,187 custom objects measured have no such chunk.
- The dictionaries of custom models are where formats outside the game's own turn up. The 1,152 measured hold 12,327 textures: 10,892 DXT1, 1,181 DXT3, 164 and 64 of the two uncompressed kinds, 24 DXT5, and 2 that name DXT3 without the flag that [the game goes by](assets.md#direct3d-format), which it refuses. 4,138 of them hold more than one mip level.

### How this is known

| Rule                                                        | Known from   | Where                                                                                                                                                                                           |
| ----------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default.dat` first, then `gta.dat`                         | source       | `gta-m` `Core/Game.cpp` (`CGame::Initialise`)                                                                                                                                                   |
| The first words of a list's lines                           | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`CFileLoader::LoadLevel`)                                                                                                                                |
| Sections, their names and how a line is split               | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObjectTypes`), `Core/FileLoader.cpp` (`LoadLine`)                                                                                                   |
| The values of each section's line                           | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObject`, `LoadTimeObject`, `LoadWeaponObject`, `LoadClumpObject`, `LoadAnimatedClumpObject`, `LoadVehicleObject`, `LoadPedObject`, `LoadTXDParent`) |
| The older form of an object's line                          | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadObject`)                                                                                                                                            |
| The flags of an object                                      | source       | `gta-m` `Core/FileLoader.h`, `Core/FileLoader_overlay.cpp` (`SetBaseModelInfoFlags`)                                                                                                            |
| A model's dictionary is found or made by name               | source       | `gta-m` `ModelInfo/BaseModelInfo.cpp` (`SetTexDictionary`), `RwStuff/TxdStore.cpp`                                                                                                              |
| The current dictionary, then its parents                    | source       | `gta-m` `Renderer/streaming.cpp` (`ConvertBufferToObject`), `RwStuff/TxdStore.cpp` (`TxdStoreFindCB`)                                                                                           |
| A texture that is not found leaves the material without one | source       | `gta-m` `RwStuff/TxdStore.cpp` (`TxdStoreLoadCB`), `world/bamateri.c` (`RpMaterialStreamRead`)                                                                                                  |
| Every vehicle's dictionary has `vehicle` as its parent      | source       | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadVehicleObject`, `CVehicleModelInfo::SetupCommonData`)                                                                                               |
| How a vehicle's textures are looked for, and `remap`        | source       | `gta-m` `ModelInfo/VehicleModelInfo.cpp` (`FindTextureCB`, `UseCommonVehicleTexDicationary`), `Core/FileLoader.cpp` (`LoadClumpFile`)                                                           |
| What the stock files declare                                | file         | `stock` `gta.dat`, `data`, `ide`, `vehicles`: 57 definition files                                                                                                                               |
| `vehicle.txd`                                               | file         | `stock` `vehicles/vehicle.txd`; `samp-dashr` `archive/files/vehicle.txd`; the stock vehicle files for the names used                                                                            |
| The client's lists and its three definition files           | file         | `samp-dashr` `archive/files`: `gta.dat`, `default.dat`, `default.ide`, `peds.ide`, `vehicles.ide`                                                                                               |
| The client serves them to the game                          | game         | `samp-r4` `docs/phase3/trace-notes.md`, from what the original client was seen to read                                                                                                          |
| The enlarged tables                                         | source       | `samp-r4` `docs/phase3/saa2-notes.md`, `docs/re/subsystems/gta-patches.md`                                                                                                                      |
| The client's own objects                                    | source       | `preview-studio` `data/samp-objects.json`, another tool's list                                                                                                                                  |
| Skin 0 is built from parts                                  | source, file | `samp-dashr` `archive/files/peds.ide`; `gta-m` `Clothes/ClothesBuilder.cpp`                                                                                                                     |
| Skins 300 to 311 in the documentation                       | source       | `omp-docs` `resources/skins.md`                                                                                                                                                                 |
| When the placeholder is shown                               | source       | `samp-r3` `game/CTextDraw.cpp` (`CreatePreview`), `gui/Snapshot.cpp`; `resamp` `GUI/TextDraw/ModelPreview.cpp`                                                                                  |
| The numbers of custom models and where they are kept        | source       | `omp-docs` `functions/AddCharModel.md`, `functions/AddSimpleModel.md`                                                                                                                           |
| What the client accepts as a custom model's file            | source       | `samp-r5` `closure_rw_clump_file.cpp`                                                                                                                                                           |
| The chunk `0x0253F2FF` and its limits                       | source       | `samp-r3` `game/FontMenuPad.cpp` (`ReadCustomCollision`, `RegisterCollisionChunk`)                                                                                                              |
| What the custom dictionaries hold                           | file         | The dictionaries of three gamemodes: see [Sources](#sources)                                                                                                                                    |

## Collision bounds

The preview camera does not look at a model's vertices to decide how far away to stand. It reads two values of the model's collision data: the radius of its bounding sphere, and for an object the center of that sphere. Where those come from depends on the kind of model.

| Kind                             | The bounds come from                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| Object, `objs`, `tobj` or `anim` | A collision file in an archive                                                       |
| Weapon, `weap`                   | One collision model all weapons share: radius 0.25, center (0, 0, 0)                 |
| Clump, `hier`                    | One all of them share: radius 2, center (0, 0, 0)                                    |
| Vehicle                          | The chunk `0x0253F2FA` of its model file, which the game then changes: see A vehicle |
| Custom object                    | The chunk `0x0253F2FF` of its model file                                             |
| Skin                             | Not read: a skin stands at a fixed distance                                          |
| A model with no collision data   | Radius 0 and center (0, 0, 0)                                                        |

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

The game gives a collision model to the model with the number at offset 30 when that model has the name at offset 8, and otherwise to the model of that name. A reader goes by the name, without regard to case.

The collision files are entries of the archives like any other. Another reader counts 251 of them in an install, with 10,161 collision models: 9,270 `COL3`, 885 `COL2` and 6 `COLL`. The game reads the bounds of all of them when it starts, so the sphere of an object is known before the object is. None of these files was on disk, and the layout above was run only against the collision chunks of model files: 98 of vehicles and 1,300 of custom objects, all `COL3`, each as long as its length field says.

### How this is known

| Rule                                           | Known from | Where                                                                                                                                 |
| ---------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| The client reads the radius and the center     | source     | `samp-r5` `closure_model_preview_utilities.cpp`; `samp-r3` `game/util/GameUtils.cpp` (`GetModelColRadius`)                            |
| Radius 0 with no collision data                | source     | The same                                                                                                                              |
| Weapons and clumps share a collision model     | source     | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadWeaponObject`, `LoadClumpObject`), `Core/Init_overlay.cpp` (`CTempColModels::Initialise`) |
| A collision file does not replace a shared one | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`): only a model that owns its collision model is given one                          |
| The header and the two orders of the bounds    | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`, `LoadBoundingBox`, `LoadCollisionModelVer2`), `Collision/ColModel.h`              |
| By number if the name agrees, else by name     | source     | `gta-m` `Core/FileLoader.cpp` (`LoadCollisionFile`)                                                                                   |
| The bounds of all are read at the start        | source     | `gta-m` `Core/FileLoader_overlay.cpp` (`LoadLevel`: `CColStore::LoadAllBoundingBoxes`)                                                |
| The counts over a whole install                | file       | `sa-engine` `docs/re/formats.md`, another reader's                                                                                    |
| The chunks measured                            | file       | The model files on disk                                                                                                               |

## Sources

The files were read from clones and copies made on 24 and 25 December 2026. The game's files were read where they lay and are not in this repository. The scripts that measured them are not part of it either.

The game and RenderWare:

- `gta-m`: [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, the decompilation of the game that [the rendering reference](rendering/sources.md) describes. It holds the game's code under `src/Game` and RenderWare's own under `src/RenderWare`. The paths in the tables are relative to those two folders: `Core`, `ModelInfo`, `Vehicles`, `Peds`, `Animation`, `Collision`, `Pipes`, `Renderer`, `Clothes` and `RwStuff` are the game's, and `src`, `world`, `driver` and `plugin` are RenderWare's.
- `gta-r`: [gta-reversed/gta-reversed](https://github.com/gta-reversed/gta-reversed/tree/7beed6d04dc4a113dcce06e096c1d432882896de) at `7beed6d`, read for the names of RenderWare's constants in `source/game_sa/RenderWare/rw`: `rwplcore.h`, `rpworld.h`, `rphanim.h`.
- `sa-engine`: [ghosty2004/sa-engine](https://github.com/ghosty2004/sa-engine/tree/da48049642e56ae5506b025003ed3b5b4b1182f4) at `da48049`, the notes of a reader of every file of an install, `docs/re/formats.md`. Used for counts over files that were not on disk here, and always named as another reader's.

The SA-MP client:

- `samp-r3`, `samp-r4`, `samp-r5` and `resamp` are the keys of [the rendering reference](rendering/sources.md), at the commits given there. Paths are relative to `samp-re/src` in `samp-r3`, to the repository in `samp-r4`, to `client/saco` in `samp-r5` and to `source` in `resamp`.
- `samp-dashr`: [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf) at `44395b4`. Besides its code, under `saco`, it carries under `archive/files` the data files the client serves the game from `samp.saa`.
- `preview-studio`: [devbluen/samp-preview-studio](https://github.com/devbluen/samp-preview-studio/tree/f78b94b936e448e6d736a90233200a29dd4b89b4) at `f78b94b`, another tool that reads a player's game folder for previews. Used as a cross-check only.
- `omp-docs`: [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4) at `842c4de`, the documentation under `frontend/docs/scripting`.

The game's files:

- `stock`: the PC files collected by [Sir-Teo/web-gta](https://github.com/Sir-Teo/web-gta/tree/7126fbc3be5bb60af16704810d30bc09d1b9071d) at `7126fbc`, under `public/play/world/files`, as in [The game files the editor reads](assets.md#sources): the two lists, 57 definition files, `vehicles/vehicle.txd`, `vehicles/carcols.dat`, `vehicles/handling.cfg`, `data/animgrp.dat`, `animations/ped.ifp`, the ten body parts of the player's model under `player`, and two archives.

The model files and dictionaries measured:

- 143 stock model files, 97 of them vehicles and the rest skins and weapons, that [Fiki-io/textdraw-samp-mobile](https://github.com/Fiki-io/textdraw-samp-mobile/tree/a61a90a343bef6200db5ca5f92c4aa39a0588a7e) carries at `a61a90a` under `app/src/main/assets/models_3d`.
- 27 more that come with tools: the ten body parts under `player` in `stock`, and the test files of [DepsCian/RWKit](https://github.com/DepsCian/RWKit/tree/778942f882d407a7e79d207b7dc13cb59db1ae12) at `778942f` and of the repository `stock` is part of.
- The custom models and dictionaries of three gamemodes: [DignitySAMP/gta-chronicles](https://github.com/DignitySAMP/gta-chronicles/tree/73ab10c17fd6def214af0377076f4cfd2906ddd1) at `73ab10c`, [DignitySAMP/SP-RP](https://github.com/DignitySAMP/SP-RP/tree/b4dea02d73ad4660c7a02536b2d11be7c2a42ded) at `b4dea02` and [DignitySAMP/Wild-West-Roleplay](https://github.com/DignitySAMP/Wild-West-Roleplay/tree/97717002a9a6e06472a8069936f1726fdcb5129e) at `9771700`: 2,656 model files and 1,152 dictionaries that differ in content.
