# The Only Shopkeeper (3D pixel remake)

It opens on the **loading screen**: a witch leans on her counter, cheek in her hand.
Shelves of potions stand on both sides and her brewing station bubbles behind her. A
feathered luck charm and a coin bag sit on the desk. Everything is real 3D, drawn at a
low resolution with outlines and dithering, so it reads as pixel art.

Press **START GAME** and you **play as the witch**, for ten days in **Hollowmere**, a mining
town in the middle of nowhere whose only shop is yours. A blast in the old silver mine has let
out the Gloam, a violet sleeping mist, and under Hollow Hill the Moth Queen is waking up.

Each day:

- **The morning paper.** The *Hollowmere Crier*: last night's news, today's trouble, who needs
  today's special dose, and a rumour.
- **The cauldron.** First the day's **one special dose** (Wakeroot Tonic, Truthwater, Ward
  Salve, Lionheart, Bloodfire...). Every brew is a timing test: drop each ingredient in on a
  meter, then stir; a strong brew works better. Then open the recipe book and fill the shelves
  for the shop.
- **The shop.** Up to six visitors. Some just shop (buy a potion by name, sell you uncanny
  ingredients, or both; you name the price: FAIR, PRICEY or STEEP, and each takes it their own
  way). Some come for the story: they ask for today's dose, each for their own reason, and you
  **give it or say no**. Only one of them can have it, or nobody: a kept dose goes in your
  cupboard (+1 at a crisis). Sometimes they ask you to chip in gold (spikes for the gate, lamp
  oil for the vigil).
- **Night.** The dose plays out. The **night report** says what happened, what changed (souls,
  sleepers, morale, the gate, everyone's trust in you, who is hurt or lost) and why.

The core cast are the seven who come to the counter: Hilde the knight-captain, Pip her squire,
Sylvan the ranger, Mira the stranger in black, Grom the healer, Rosalind the runaway princess and
Borin the rambling miner. Thirteen more townsfolk live in the paper and the gossip.

**Day 5** ends with the Hollow Hound at the gate and **day 10** with the Moth Queen. Neither is
a battle menu: everything you did adds up on a tally, line by line (the gate, who has the
dose, how well you brewed it, the town's morale, potions you kept...), against her strength.
Then one of **four endings**: *Morning in Hollowmere*, *The Empty Chair*, *The Last Lantern* or
*The Witch of Hollowmere*. The story saves itself at the end of each day.

**Music** is three songs by the game's author, in `src/audio/music` (`src/audio/music.ts` lists
them): *davina triumph* plays on the loading screen, the morning paper, the night report and the
ending; *tengen toppa* while you work (the cauldron and the open shop); *our monkeys are
carnivors* on the two crisis nights (its intro plays once, then the 8-bar drive loops). Tracks
crossfade, loop without a seam (`tools/music/mkloop.py` folds each song's last note onto its loop
start), and sit under the sound effects. The note button at the bottom right, or **M**, switches
music between on, quiet and off (it remembers). The sound effects are mixed from real,
human-made CC0 recordings (Versilian Community Sample Library, Kenney, Cybernetic Orchestra). No AI was
used. See `CREDITS-SOUNDS.md` for the source of every sound.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173 (reloads as you edit)
npm run build        # web build in dist/ (upload the folder's zip to itch.io)
npm run build:single # everything in one file: dist-single/index.html
```

On the loading screen:
- **Click START GAME, Enter or Space** once it has loaded.
- **O**: fly around the shop with the mouse (drag to turn, scroll to zoom). Press O again to return.

In the game:
- **Click** (or Space/Enter) to skip a line. Choices are buttons on the right: click them or press **1-3**.
- In the recipe book, click a recipe, then **BREW IT** (or Enter). The button at the top right opens the shop.
- On a timing meter, **click or press Space** when the marker is on the gold.
- Hover the icons in the bar at the bottom to see what's on your shelf and in your satchel.

Testing helpers (add to the address):

| | |
| --- | --- |
| `?autoplay` | the game plays itself (`&speed=3` runs everything faster) |
| `?day=5` | start the story on day 5 (the days before are played with random choices) |
| `?serve=mira` | one customer at the counter (`?serve=` with no name: the empty shop) |
| `?mode=brew` | the cauldron view |
| `?hold=frogHeart` | an ingredient held over the cauldron |
| `?place=frogHeart,croakTonic&n=2` | goods on the counter (theirs, yours) |
| `?serveLook=-0.1,1.28,1` | try a camera position or target (`servePos`, `brewPos`, `brewLook`, `pos`, `look`, and `serveFov`, `brewFov`, `fov`) |

## Where things are

| File | What it does |
| --- | --- |
| `src/main.ts` | Boots the page, sizes the canvas, runs the loading steps, handles input. |
| `src/render/pixelRenderer.ts` | The pixel look: internal resolution, outlines, colour steps, dithering, vignette (`PIXEL_SETTINGS`). |
| `src/palette.ts` | Every colour in one place. Change a colour here and it changes everywhere. |
| `src/scenes/loadingScene.ts` | `LAYOUT` (where each model stands, its turn and size), `CAMERA`, lights, dust, embers and sparkles. |
| `src/scenes/modelViewer.ts` | Shows one model on its own (see below). |
| `src/models/registry.ts` | The list of models by name, and `MODEL_FILES` for swapping in real models. |
| `src/models/kit.ts` | Shape helpers (box, cylinder, lathe, limb, strand...), toon materials, `bakeStatic`/`dyn`. |
| `src/models/witch.ts` | The shopkeeper: pose, face, hair, hat, outfit, blinking, winking, breathing. |
| `src/models/desk.ts` | The counter, with panels, runes, a moon emblem and a cloth runner. |
| `src/models/luckCharm.ts` | The round feathered luck charm. |
| `src/models/coinBag.ts` | The coin purse with spilled coins and a glint. |
| `src/models/shelf.ts`, `products.ts` | Shelves with a cloth under the products; potions, jars of eyes, spider legs, crystals, skulls, books... |
| `src/models/brewingStation.ts` | Cauldron on a stone hearth: fire, bubbles, steam, a ladle that stirs itself. |
| `src/models/props.ts` | Candles, ledger, quill and ink, bell, the potion for sale, crystals. |
| `src/models/room.ts` | Walls, round moonlit window, lantern, drying herbs, horned skull. |
| `src/models/cat.ts` | The witch's black cat on the window sill (blinks, twitches an ear, swishes its tail). |
| `src/models/shopFront.ts` | The front of the shop you see while serving: the door (it swings open), the window with the moon, the street outside, coat rack, notice board, painted rug. |
| `src/models/shopSide.ts` | Everything else on the shop floor: shelves by the door and along the wall, the apothecary cabinet, the mounted chimera head, the stuffed crocodile, the lantern and the caged wisp, crates, the mandrake pot. |
| `src/models/brewNook.ts` | Beside the cauldron: the recipe book on its lectern (its pages turn), firewood, the brewing chart. |
| `src/models/anime.ts` | The character kit, built from the witch: anime faces (eyes, lashes, brows, mouths for each mood), hair helpers, a body rig with breathing and swaying locks, sleeves, hands. |
| `src/models/customers.ts` | The seven customers: Mira the emo witch, Borin the dwarf, Dame Hilde, Pip the squire, Sylvan the elf, Grom the orc, Lady Rosalind. `?model=lineup` shows them all. |
| `src/models/items.ts` | All 28 ingredients and potions as little 3D models (each a different shape, each a bit wrong). They're also drawn as the game's icons. |
| `src/game/items.ts` | **Items and recipes**: names, values, which ingredients go in which potion, the day each recipe unlocks. |
| `src/game/data.ts` | **Customer text and rules**: what each customer says, what they buy and sell, how they haggle and react to each price. Edit freely. |
| `src/game/story.ts` | **The story**: the town's state, the ten days (each day's paper, special dose, visits, pleas and what each choice does), the two crisis tallies, the four endings, saving. All text, edit freely. |
| `src/game/shopGame.ts` | The day loop and its on-screen UI (the paper, speech bubbles, cards, choices, the shelf bar, the day summary, the night report, the crisis tally, the ending). |
| `src/game/book.ts`, `brewing.ts` | The recipe book, and the timing meters for dropping and stirring. |
| `src/scenes/shopFx.ts` | Goods on the counter, coins flying, ingredients dropping into the cauldron, a fresh potion rising. |
| `src/audio/` | Sound effects (`sfx.ts` lists them). Replace a file to change a sound. |
| `src/ui/loadingOverlay.ts` | Logo, tips and the START GAME button. |
| `src/ui/pixelFont.ts`, `titleFont.ts` | The two pixel fonts (3x5 for text, 5x7 for titles). |

Units are metres. Y is up, and every model faces +Z (towards the camera). The counter top
is at y = 1.0.

## Swapping a placeholder for a real model

Every model here is a placeholder built from simple shapes. To use a model made in
Blender (or anything else that exports glTF):

1. Export it as `.glb`. Use metres, Y up, facing +Z. Put the origin on the floor under the
   model, or on the surface it stands on for desk props.
2. Put it in `public/models/`, for example `public/models/witch.glb`.
3. In `src/models/registry.ts`, add a line to `MODEL_FILES`: `witch: 'models/witch.glb',`

Its materials are switched to the same banded toon shading automatically. Textures keep
their crisp pixels. If the file has animations, the first one loops. Model names:
`witch, desk, luckCharm, coinBag, shelfLeft, shelfRight, brewingStation, candles,
ledger, quill, bell, salePotion, crystals, room, cat, shopFront, mira, borin, hilde,
sylvan, grom, rosalind`.

## Customers as PNGs

Customers are 3D like everything else, but any of them can be replaced by a flat picture:
draw the customer as a PNG with a transparent background (feet at the bottom edge), put it in
`public/customers/`, and add it to `CUSTOMER_PNG` in `src/game/data.ts`, e.g.
`mira: { url: 'customers/mira.png', height: 1.62 }` (height in metres). A `.glb` model works
too, through `MODEL_FILES` like any other model. Customers are only built from the hips up,
because the counter hides the rest.

## Looking at one model

Open `http://localhost:5173/?model=witch` (or any name above). Drag to turn it and
scroll to zoom. Extra options: `&zoom=3&focusY=1.3&spin=0&yaw=0.6`.

## Trying a different pixel look

Any value in `PIXEL_SETTINGS` can be tried from the address bar without editing code:

```
?width=320&height=180     chunkier pixels (keep 16:9)
?dither=0              flat colour bands, no dithering
?levels=24             more colour steps per channel
?outline=1             black outlines (0 = none)
```

The witch is drawn at about 64 pixels for her head and body at the default 384x216.

## Adding real loading work

`bootLoading()` in `src/main.ts` walks through a list of steps: building the shop,
drawing the item icons and warming up the shaders. The START GAME button appears when
they're done. Loading more of the game's own assets slots in there.

## Performance notes

When the scene loads, static parts are merged into one mesh per material (`bakeStatic`).
This keeps the frame at about 800 to 900 draw calls. Anything that moves in an `update()`
must be wrapped in `dyn(...)` so it is left alone, and a model that animates its own
insides (like the item models on display) goes in `live(...)`, which is never merged. If
a part stops moving after a change, that's the first thing to check.

## Older version

The previous 2D PixiJS version (cave shop, mob drops, timing mini-game) is kept in
`only-shopkeeper-dark-source.zip` in the project files.
