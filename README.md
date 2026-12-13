# makefun-fishing-20261213-v2

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Zikri167/makefun-fishing-20261213-v2/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Zikri167/makefun-fishing-20261213-v2/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Moonharrow Bay — Leviathan Night Market

One stormy night. One quota. Two legendary bosses under the moon-eaten moon.

You captain the lantern skiff *Moonharrow* across three fishing grounds — the ember-storm reef, the lantern harbor and the aurora ice — while the night market waits ashore with live prices. Charge a cast against the wind, watch the accuracy ring close, sink your glow lure through four sonar depth zones, strike the bite fast for a perfect-hook combo, then fight what you hooked through three phases: hold the tension needle in the green safe band, dodge the surge warnings with the arrow keys, and never let the line snap or go slack. Vesskar the Moon-Eater and Aurorath the Frost Crown are down there, and they remember every boat.

Fourteen original species live in the zones, from the Cinder Sprat in the Lantern Shallows to the Glass Eel over the treasure wreck and the Starfall Tuna in the Moonless Abyss. Every catch is weighed, priced by a market that drifts with the weather, stamped into the catch log and released into your collection aquarium. Craft stronger bait, take harbor quest contracts, upgrade rod, line, lure, sonar and skiff, and smash the night quota before the lanterns dim.

## How to play

- **Hold SPACE or mouse** to charge the cast, release in the gold band; the shrinking ring and the wind decide where the lure lands. Further casts reach deeper, rarer water.
- **W/S or ↑/↓** raise and sink the lure through the depth zones. **V** opens the sonar cross-section and spot map; **A/D** sails between Storm Reef, Lantern Harbor and Aurora Ice.
- Strike with **SPACE/click** the instant the **!** appears — fast strikes build the perfect-hook combo multiplier.
- In the fight, **hold** to reel and **release** when tension climbs toward SNAP. Dodge surges with **←/→** when the warning flashes.
- **B** opens the night market: catch log and day worth, live prices, tackle shop (**1–5** or click), quest contracts, bait crafting (**C**, then **6–9**) and the collection aquarium.
- **P** pauses, **M** mutes. Five weathers roll through the night, waking different zones and moving prices.

All art is drawn with canvas paths at render time — layered storm seas, aurora curtains, bioluminescent fish with scale arcs and crown fins, a lantern-lit market — and every sound, from cast whoosh and sonar ping to surge alarm, reel clicks and market coins, is synthesized live with WebAudio. No image files, no audio files, no network requests: the game plays fully offline from its own folder, with a seeded deterministic bay.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

To produce the hand-in output (game, screenshots and dossier) instead:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
