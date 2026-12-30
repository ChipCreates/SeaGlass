<div align="center">

# Sea Glass

<img src="docs/hero.png" alt="Sea Glass — Desktop and Mobile Gameplay Showcase" width="100%" />

<p>
  <a href="https://github.com/ChipCreates/SeaGlass/actions/workflows/ci.yml"><img src="https://github.com/ChipCreates/SeaGlass/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://chipcreates.github.io/SeaGlass/"><img src="https://img.shields.io/badge/Play_Online-Web%20%2F%20PWA-00513D?logo=googlechrome&logoColor=white" alt="Play Online" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-D99B26" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Rust-WASM-176B53?logo=rust&logoColor=white" alt="Rust + WASM" />
  <img src="https://img.shields.io/badge/Tauri_2-SQLite3-2474D6?logo=tauri&logoColor=white" alt="Tauri 2 + SQLite3" />
</p>

**A sunlit coastal match-3 puzzle adventure built with tumbled frosted sea glass, illustrated harbor worlds, and zero ads.**

[**How to Play**](#-how-to-play) · [**Meet the Crew**](#-meet-the-crew) · [**Install & Build**](INSTALL.md) · [**License**](LICENSE)

</div>

---

## Welcome to the Cove

Down where the morning tide slips back over warm driftwood and salt-washed stone, the beach leaves little treasures behind—smooth coral starfish, translucent sapphire drops, honey-amber scallops, and iridescent moon shards tumbled by years of surf.

**Sea Glass** is a calm, tactile match-3 puzzle game crafted for players who love thoughtful boards, musical cascades, and worlds that feel hand-drawn. No energy traps, no pop-up ads, and no noisy casino flashes—just crisp coastal puzzles, a harbor full of quirky regulars who cheer you on as you clear the glass, and three handcrafted island chapters to explore across **desktop, mobile, and the web**.

Whether you're taking five quiet minutes on your phone or settling in on a widescreen desktop monitor with its dedicated 3-column stage, every board is designed to feel smooth, legible, and rewarding.

---

## Highlights

- **15 Unique Frosted Sea-Glass Pieces** — Three complete 5-color chapter sets (*Core Tidepool*, *Reef & Shore*, and *Deep Cove & Treasure*), each with distinct silhouettes for effortless colorblind readability and `1x` / `2x` / `3x` transparent sprite sheets.
- **3 Illustrated Coastal Chapters (12 Handcrafted Levels)** — Journey from sunlit **Tidepool Cove** to **Lighthouse Lagoon** and twilight **Lantern Dusk Cove**, each with bespoke portrait *and* widescreen landscape maps and road-matched level trails.
- **Daily Tide (Seeded Worldwide Board)** — One deterministic puzzle every day—the exact same board for every player with zero server needed. Tracks **total tides played** (no punishing consecutive streaks) and includes a one-click **Copy Result** card to share with friends.
- **Rising Tide Mechanic** — In **Lighthouse Lagoon** and every **Daily Tide**, a luminous animated waterline creeps up the board every few moves—match at or below the foam crest to push the sea back down!
- **Tactile Audio & Feel** — Procedural pentatonic Web Audio chimes that climb in pitch with every cascade, brief **combo hitstop** on big blasts and `3×+` chains, crisp squash-and-stretch animations, and `prefers-reduced-motion` support.
- **True Free Play** — No hearts, no energy timers, no pay-to-continue pressure, and free retries anytime.
- **Responsive by Design** — Full 3-column widescreen stage on desktop/landscape with live score, objectives, tide countdown, boosters, and quick tools right at your fingertips—and a clean portrait layout locked comfortably for phones.
- **Cross-Platform & Offline-First** — Native **Tauri 2** desktop & mobile shells (Windows, Linux, macOS Universal, Android) alongside an installable **Web/PWA** with network-first updates and **Rust + WASM + SQLite3** architecture under the hood.
- **Deterministic Undo & Cozy Controls** — Undo stack restores the exact board *and* RNG seed (no luck rerolls), paired with smart hints, keyboard shortcuts, and an optional **Unlimited Moves** relaxed mode in Settings.

---

## How to Play

Swap any two adjacent pieces (drag or click/tap-to-select) to line up **3 or more matching treasures**—or build a **2×2 square**—to clear the board objectives before your moves run out.

### Special Pieces & Power-Ups

| Match Shape | Special Created | Effect |
| --- | --- | --- |
| **4 in a line** | **Wave Dart** *(Row / Col)* | Sweeps an entire horizontal row or vertical column |
| **2×2 square** | **Otter Scout** | Pops adjacent tiles, then flies straight to a goal or crate |
| **L or T shape** | **Pearl Bomb** | Blasts a full 3×3 cluster of sea glass and driftwood crates |
| **5 in a line** | **Tide Whirl** | Wipes every piece of the swapped color off the board |

### Favorite Combos
Swap **any two adjacent special pieces** together to trigger big harbor combos:
- **Scout + Bomb** — Delivers a 3×3 blast straight to a high-priority target
- **Scout + Scout** — Launches a trio of homing Scouts at once
- **Bomb + Wave** — Sweeps 3 full rows and 3 full columns in a mega cross
- **Whirl + Whirl** — Clears the entire board in one grand tidal wave

### Board Objectives, Tide & Boosters
- **Frosted Sea Glass Plates:** Match gems directly over the bright, iridescent frosted tiles to polish them clean.
- **Wooden Crates (1–2 HP):** Match beside crates or hit them with power-ups to splinter them open (sturdy 2-HP crates wear an iron band and gold `2` badge).
- **Rising Tide:** On **Lighthouse Lagoon** and **Daily Tide** boards, clear a match at or below the animated waterline to push the incoming sea back down a row.
- **Rescue Keepsakes:** Guide **Harbor Lanterns** and **Sunken Treasure Chests** down to the emerald exit dock at the bottom of the board.
- **Ocean Boosters:** Tap **Driftwood Oar** (single tile), **Wave Dart** (row sweep), **Pearl Bomb** (3×3 burst), or **Tide Whirl** (fresh shuffle) to fire without spending a move.

### Keyboard Shortcuts (Desktop)
| Key | Action |
| --- | --- |
| `Z` | Undo last move |
| `H` | Highlight best available hint |
| `R` | Reset current board |
| `Esc` | Cancel armed booster or close modal |

---

## Chapters & Daily Tide

1. **Ch. 1 · Tidepool Cove** *(Levels 1–4)* — Sunlit tidepools, driftwood piers, and the *Core Tidepool* sea-glass set.
2. **Ch. 2 · Lighthouse Lagoon** *(Levels 5–8)* — Fishing docks, timber bridges, the **Rising Tide** mechanic, and the *Reef & Shore* set (Seahorse, Conch, Turtle, Urchin, Manta Ray).
3. **Ch. 3 · Lantern Dusk Cove** *(Levels 9–12)* — Moored brigantine, glowing sea caves, and the *Deep Cove & Treasure* set (Cowrie, Anchor, Sea Leaf, Nautilus, Opal Crescent).
4. **Daily Tide** — Tap the **Daily #** button on the map for today's shared seeded board (same for everyone, zero streaks lost if you miss a day) and paste your result card to friends!

---

## Meet the Crew

Six original harbor locals—illustrated in bold hand-inked coastal comic style—cheer you on during cascades and offer tips from the Crew Gallery:

- **Hollis Greer** — *Retired Tugboat Skipper*
- **Noodle** — *Harbor Otter & Thief of Shiny Things*
- **Soraia** — *Glassblower & Beachcomber*
- **Maren Solberg** — *Lighthouse Keeper*
- **Toby Okafor** — *Marine Biologist*
- **Gina Kowalski** — *Harbor Baker*

---

## Install & Build

All installation, download, and developer build instructions for **Windows, Linux, macOS (Universal), Android, and Web/PWA** live in [**INSTALL.md**](INSTALL.md).

---

## Tech Stack

- **Game Engine & Economy:** Rust (`crates/seaglass-core`)
- **WebAssembly:** `wasm-bindgen` / `wasm-pack` (`crates/seaglass-wasm`)
- **Desktop & Mobile Shell:** Tauri 2 (`src-tauri`)
- **Database:** SQLite3 via bundled `rusqlite` (`crates/seaglass-db`) + `sql.js` / IndexedDB architecture for Web/PWA
- **Frontend & Rendering:** React 19, TypeScript, Vite 8, Tailwind CSS v4, HTML5 Canvas, procedural Web Audio

---

## License

Released under the [MIT License](LICENSE). © 2026 ChipCreates.
