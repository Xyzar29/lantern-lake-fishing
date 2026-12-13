# Lantern Lake

![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Xyzar29/lantern-lake-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Xyzar29/lantern-lake-fishing/reward.svg)

A dusk fishing game for the make.fun bounty
[Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200).

One wooden dock, one lantern, twelve kinds of fish. Cast into the reed
shallows, the open water or the deep drop-off; pick your bait; mind the
hour. Trout rise at dawn, catfish prowl at dusk, and the moonfish only
comes out under lantern light. When something takes the hook, the fight
is about reading the fish — its shadow turns before it runs — not about
mashing. Reel in the lulls, ease off on the surges, and keep the needle
out of the red or the line snaps.

Earn **900 coins before the lantern burns out** (18 casts a day) to beat
the day. Spend your coins on a better rod, stronger line and a brighter
lantern, fill the collection log, and chase six quests — including the
Golden Koi at first light.

## How to play

| Input | Action |
|---|---|
| Hold **SPACE** / mouse, release | Charge and throw your cast |
| **SPACE** when the bobber dives | Set the hook (fast = PERFECT bonus) |
| Hold **SPACE** during the fight | Reel — but release when the fish surges |
| **A / D** or arrow keys | Move spot: Lantern Cove, Pine Point, The Drop |
| **1–4** | Bait: worm, spinner, glow jig, bread crust |
| **L** | Collection log |
| **S** | Tackle shop (1/2/3 buys rod, line, lantern) |
| **H** | Help |

Depth, bait, spot and time of day all change which fish can bite, so
where and when you cast matters as much as how you fight. Every species
fights differently: perch dart, trout leap, catfish make long heavy
runs, carp sulk on the bottom, pike zigzag.

## Running it

Open `game/index.html` in any browser — it is fully static and offline,
no build step, no assets: the lake, the fish and every sound are drawn
and synthesized in code. Add `?seed=N` to replay the same lake, or
`?demo=1` to watch the angler fish by himself.

## Structure

- `game/js/species.js` — species, spots, baits, gear, quests and the bite-odds math
- `game/js/scene.js` — sky by the hour, mountains, water, dock, angler, lantern
- `game/js/fishart.js` — every species drawn as a vector portrait
- `game/js/game.js` — state machine, cast/bite/fight physics, input, particles
- `game/js/hud.js` — status bar, bait chips, prompt, tension meter
- `game/js/panels.js` — title, help, collection log, shop, catch card, day summary
- `game/js/audio.js` — WebAudio-synthesized plips, splashes and coin chimes
- `game/js/rng.js` — seeded random stream
- `main.ts` — make.fun program/v1 entry: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`

MIT licensed; see `LICENSE`.
